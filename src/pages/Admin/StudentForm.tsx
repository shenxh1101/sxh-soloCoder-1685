import { useState, useEffect } from 'react';
import { X, Save, User, Phone, Calendar, BookOpen } from 'lucide-react';
import { useDataStore } from '@/store/dataStore';
import { getCurrentDate } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Student, Enrollment, Course, Class } from '@/mock/types';

interface StudentFormProps {
  student?: Student | null;
  enrollment?: Enrollment | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  name: string;
  gender: '男' | '女';
  birthDate: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  courseId: string;
  classId: string;
  totalHours: number;
}

interface FormErrors {
  name?: string;
  gender?: string;
  birthDate?: string;
  phone?: string;
  parentName?: string;
  parentPhone?: string;
  courseId?: string;
  classId?: string;
  totalHours?: string;
}

const defaultFormData: FormData = {
  name: '',
  gender: '男',
  birthDate: '',
  phone: '',
  parentName: '',
  parentPhone: '',
  courseId: '',
  classId: '',
  totalHours: 0,
};

export default function StudentForm({ student, enrollment, onClose, onSuccess }: StudentFormProps) {
  const { courses, classes, addStudent, updateStudent, addEnrollment, updateEnrollment } = useDataStore();
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const isEdit = !!student;

  useEffect(() => {
    if (student) {
      setFormData({
        name: student.name,
        gender: student.gender,
        birthDate: student.birthDate,
        phone: student.phone,
        parentName: student.parentName,
        parentPhone: student.parentPhone,
        courseId: enrollment ? classes.find((c) => c.id === enrollment.classId)?.courseId || '' : '',
        classId: enrollment?.classId || '',
        totalHours: enrollment?.totalHours || 0,
      });
    } else {
      setFormData(defaultFormData);
    }
  }, [student, enrollment, classes]);

  const selectedCourse = courses.find((c) => c.id === formData.courseId);
  const availableClasses = classes.filter((c) => c.courseId === formData.courseId);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = '请输入学员姓名';
    }

    if (!formData.birthDate) {
      newErrors.birthDate = '请选择出生日期';
    }

    if (!formData.phone.trim()) {
      newErrors.phone = '请输入手机号';
    } else if (!/^1[3-9]\d{9}$/.test(formData.phone)) {
      newErrors.phone = '请输入正确的手机号格式';
    }

    if (!formData.parentName.trim()) {
      newErrors.parentName = '请输入家长姓名';
    }

    if (!formData.parentPhone.trim()) {
      newErrors.parentPhone = '请输入家长手机号';
    } else if (!/^1[3-9]\d{9}$/.test(formData.parentPhone)) {
      newErrors.parentPhone = '请输入正确的手机号格式';
    }

    if (!isEdit || formData.courseId) {
      if (!formData.courseId) {
        newErrors.courseId = '请选择课程';
      }

      if (!formData.classId) {
        newErrors.classId = '请选择班级';
      }

      if (!formData.totalHours || formData.totalHours <= 0) {
        newErrors.totalHours = '请输入有效的总课时数';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    await new Promise((resolve) => setTimeout(resolve, 800));

    const avatar = formData.gender === '男' ? '👦' : '👧';

    if (isEdit && student) {
      updateStudent(student.id, {
        name: formData.name.trim(),
        gender: formData.gender,
        birthDate: formData.birthDate,
        phone: formData.phone.trim(),
        parentName: formData.parentName.trim(),
        parentPhone: formData.parentPhone.trim(),
        avatar,
      });

      if (formData.courseId && formData.classId && formData.totalHours > 0) {
        if (enrollment) {
          updateEnrollment(enrollment.id, {
            classId: formData.classId,
            totalHours: formData.totalHours,
            remainingHours: formData.totalHours - enrollment.usedHours,
          });
        } else {
          addEnrollment({
            studentId: student.id,
            classId: formData.classId,
            totalHours: formData.totalHours,
            usedHours: 0,
            remainingHours: formData.totalHours,
            enrollDate: getCurrentDate(),
            status: 'active',
          });
        }
      }
    } else {
      let newStudentId = '';

      addStudent({
        name: formData.name.trim(),
        gender: formData.gender,
        birthDate: formData.birthDate,
        phone: formData.phone.trim(),
        parentName: formData.parentName.trim(),
        parentPhone: formData.parentPhone.trim(),
        avatar,
      });

      const state = useDataStore.getState();
      const students = state.students;
      const lastStudent = students[students.length - 1];
      if (lastStudent) {
        newStudentId = lastStudent.id;
      }

      if (newStudentId && formData.classId && formData.totalHours > 0) {
        addEnrollment({
          studentId: newStudentId,
          classId: formData.classId,
          totalHours: formData.totalHours,
          usedHours: 0,
          remainingHours: formData.totalHours,
          enrollDate: getCurrentDate(),
          status: 'active',
        });
      }
    }

    setIsSubmitting(false);
    setShowSuccess(true);

    setTimeout(() => {
      setShowSuccess(false);
      onSuccess();
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden animate-fade-in">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">
            {isEdit ? '编辑学员' : '新增学员'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {showSuccess && (
          <div className="mx-6 mt-4 bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-success-100 flex items-center justify-center">
              <Save className="w-5 h-5 text-success-600" />
            </div>
            <div>
              <p className="font-medium text-success-800">
                {isEdit ? '学员信息更新成功！' : '学员创建成功！'}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-primary-500" />
                基本信息
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">学员姓名 <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="请输入学员姓名"
                    className={cn('input', errors.name && 'border-danger-500')}
                  />
                  {errors.name && <p className="text-danger-500 text-sm mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="label">性别 <span className="text-danger-500">*</span></label>
                  <div className="flex gap-4 mt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="gender"
                        value="男"
                        checked={formData.gender === '男'}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value as '男' | '女' })}
                        className="w-4 h-4 text-primary-500"
                      />
                      <span className="text-gray-700">男</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="gender"
                        value="女"
                        checked={formData.gender === '女'}
                        onChange={(e) => setFormData({ ...formData, gender: e.target.value as '男' | '女' })}
                        className="w-4 h-4 text-primary-500"
                      />
                      <span className="text-gray-700">女</span>
                    </label>
                  </div>
                </div>

                <div>
                  <label className="label">出生日期 <span className="text-danger-500">*</span></label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="date"
                      value={formData.birthDate}
                      onChange={(e) => setFormData({ ...formData, birthDate: e.target.value })}
                      className={cn('input pl-12', errors.birthDate && 'border-danger-500')}
                    />
                  </div>
                  {errors.birthDate && <p className="text-danger-500 text-sm mt-1">{errors.birthDate}</p>}
                </div>

                <div>
                  <label className="label">学员手机号 <span className="text-danger-500">*</span></label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="请输入学员手机号"
                      className={cn('input pl-12', errors.phone && 'border-danger-500')}
                    />
                  </div>
                  {errors.phone && <p className="text-danger-500 text-sm mt-1">{errors.phone}</p>}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-accent-500" />
                家长信息
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">家长姓名 <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    value={formData.parentName}
                    onChange={(e) => setFormData({ ...formData, parentName: e.target.value })}
                    placeholder="请输入家长姓名"
                    className={cn('input', errors.parentName && 'border-danger-500')}
                  />
                  {errors.parentName && <p className="text-danger-500 text-sm mt-1">{errors.parentName}</p>}
                </div>

                <div>
                  <label className="label">家长手机号 <span className="text-danger-500">*</span></label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="tel"
                      value={formData.parentPhone}
                      onChange={(e) => setFormData({ ...formData, parentPhone: e.target.value })}
                      placeholder="请输入家长手机号"
                      className={cn('input pl-12', errors.parentPhone && 'border-danger-500')}
                    />
                  </div>
                  {errors.parentPhone && <p className="text-danger-500 text-sm mt-1">{errors.parentPhone}</p>}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-success-500" />
                报读课程
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="label">选择课程 {!isEdit && <span className="text-danger-500">*</span>}</label>
                  <select
                    value={formData.courseId}
                    onChange={(e) => setFormData({ ...formData, courseId: e.target.value, classId: '' })}
                    className={cn('input', errors.courseId && 'border-danger-500')}
                  >
                    <option value="">请选择课程</option>
                    {courses.map((course: Course) => (
                      <option key={course.id} value={course.id}>
                        {course.name} ({course.totalHours}课时)
                      </option>
                    ))}
                  </select>
                  {errors.courseId && <p className="text-danger-500 text-sm mt-1">{errors.courseId}</p>}
                </div>

                <div>
                  <label className="label">选择班级 {!isEdit && <span className="text-danger-500">*</span>}</label>
                  <select
                    value={formData.classId}
                    onChange={(e) => setFormData({ ...formData, classId: e.target.value })}
                    disabled={!formData.courseId}
                    className={cn('input', errors.classId && 'border-danger-500')}
                  >
                    <option value="">请选择班级</option>
                    {availableClasses.map((cls: Class) => (
                      <option key={cls.id} value={cls.id}>
                        {cls.name}
                      </option>
                    ))}
                  </select>
                  {errors.classId && <p className="text-danger-500 text-sm mt-1">{errors.classId}</p>}
                </div>

                <div>
                  <label className="label">总课时数 {!isEdit && <span className="text-danger-500">*</span>}</label>
                  <input
                    type="number"
                    value={formData.totalHours || ''}
                    onChange={(e) => setFormData({ ...formData, totalHours: parseInt(e.target.value) || 0 })}
                    placeholder="请输入总课时"
                    min="1"
                    className={cn('input', errors.totalHours && 'border-danger-500')}
                  />
                  {selectedCourse && (
                    <p className="text-xs text-gray-500 mt-1">
                      建议课时：{selectedCourse.totalHours}课时
                    </p>
                  )}
                  {errors.totalHours && <p className="text-danger-500 text-sm mt-1">{errors.totalHours}</p>}
                </div>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
            <button
              type="button"
              onClick={onClose}
              className="btn-outline"
              disabled={isSubmitting}
            >
              取消
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={cn('btn-primary', isSubmitting && 'opacity-70 cursor-not-allowed')}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  保存中...
                </>
              ) : (
                <>
                  <Save className="w-5 h-5" />
                  {isEdit ? '保存修改' : '创建学员'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
