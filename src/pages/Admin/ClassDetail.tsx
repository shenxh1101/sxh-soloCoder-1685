import { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Users, Clock, Plus, PlusCircle, User as UserIcon, CheckCircle, AlertTriangle, X, BookOpen } from 'lucide-react';
import { useDataStore } from '@/store/dataStore';
import { getCurrentDate } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Class, Course, User, Student, Enrollment } from '@/mock/types';

interface ClassWithDetails extends Class {
  course: Course;
  teacher: User;
  enrollments: (Enrollment & { student: Student })[];
  studentCount: number;
  progress: number;
}

interface AddStudentDialogProps {
  classData: ClassWithDetails | null;
  onClose: () => void;
  onConfirm: (studentId: string, totalHours: number) => void;
}

interface AddClassDialogProps {
  courseId: string;
  onClose: () => void;
  onConfirm: (classData: Omit<Class, 'id' | 'completedSessions'>) => void;
}

interface DeleteDialogProps {
  type: 'class' | 'student';
  name: string;
  onClose: () => void;
  onConfirm: () => void;
}

const weekdayOptions = [
  { value: 0, label: '周日' },
  { value: 1, label: '周一' },
  { value: 2, label: '周二' },
  { value: 3, label: '周三' },
  { value: 4, label: '周四' },
  { value: 5, label: '周五' },
  { value: 6, label: '周六' },
];

const courseTypeColors = {
  art: { bg: 'bg-rose-100', text: 'text-rose-600', border: 'border-rose-200' },
  music: { bg: 'bg-violet-100', text: 'text-violet-600', border: 'border-violet-200' },
  coding: { bg: 'bg-sky-100', text: 'text-sky-600', border: 'border-sky-200' },
};

const courseTypeLabels = {
  art: '美术',
  music: '音乐',
  coding: '编程',
};

function AddStudentDialog({ classData, onClose, onConfirm }: AddStudentDialogProps) {
  const { students, enrollments, courses } = useDataStore();
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [totalHours, setTotalHours] = useState(0);
  const [errors, setErrors] = useState<{ studentId?: string; totalHours?: string }>({});

  const enrolledStudentIds = useMemo(() => {
    if (!classData) return new Set<string>();
    return new Set(
      enrollments
        .filter((e) => e.classId === classData.id)
        .map((e) => e.studentId)
    );
  }, [enrollments, classData]);

  const availableStudents = useMemo(() => {
    return students.filter((s) => !enrolledStudentIds.has(s.id));
  }, [students, enrolledStudentIds]);

  const selectedStudent = students.find((s) => s.id === selectedStudentId);
  const course = classData ? courses.find((c) => c.id === classData.courseId) : null;

  const handleSubmit = () => {
    const newErrors: { studentId?: string; totalHours?: string } = {};

    if (!selectedStudentId) {
      newErrors.studentId = '请选择学员';
    }

    if (!totalHours || totalHours <= 0) {
      newErrors.totalHours = '请输入有效的总课时数';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      onConfirm(selectedStudentId, totalHours);
    }
  };

  if (!classData) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md animate-fade-in">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-800">添加学员</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="label">选择学员 <span className="text-danger-500">*</span></label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className={cn('input', errors.studentId && 'border-danger-500')}
            >
              <option value="">请选择学员</option>
              {availableStudents.length === 0 ? (
                <option value="" disabled>暂无可添加学员</option>
              ) : (
                availableStudents.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.avatar} {student.name}
                  </option>
                ))
              )}
            </select>
            {errors.studentId && <p className="text-danger-500 text-sm mt-1">{errors.studentId}</p>}
          </div>

          {selectedStudent && (
            <div className="bg-gray-50 rounded-xl p-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center text-2xl">
                  {selectedStudent.avatar}
                </div>
                <div>
                  <p className="font-medium text-gray-800">{selectedStudent.name}</p>
                  <p className="text-sm text-gray-500">{selectedStudent.parentName} · {selectedStudent.parentPhone}</p>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="label">总课时 <span className="text-danger-500">*</span></label>
            <input
              type="number"
              value={totalHours || ''}
              onChange={(e) => setTotalHours(parseInt(e.target.value) || 0)}
              placeholder="请输入总课时"
              min="1"
              className={cn('input', errors.totalHours && 'border-danger-500')}
            />
            {course && (
              <p className="text-xs text-gray-500 mt-1">建议课时：{course.totalHours}课时</p>
            )}
            {errors.totalHours && <p className="text-danger-500 text-sm mt-1">{errors.totalHours}</p>}
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t border-gray-100">
          <button onClick={onClose} className="btn-outline">取消</button>
          <button onClick={handleSubmit} className="btn-primary">
            <Plus className="w-4 h-4" />
            添加
          </button>
        </div>
      </div>
    </div>
  );
}

function AddClassDialog({ courseId, onClose, onConfirm }: AddClassDialogProps) {
  const { users, courses } = useDataStore();
  const [formData, setFormData] = useState({
    name: '',
    teacherId: '',
    weekday: 6,
    startTime: '10:00',
    endTime: '11:30',
    totalSessions: 0,
  });
  const [errors, setErrors] = useState<{ name?: string; teacherId?: string; totalSessions?: string }>({});

  const teachers = users.filter((u) => u.role === 'teacher');
  const course = courses.find((c) => c.id === courseId);

  const handleSubmit = () => {
    const newErrors: { name?: string; teacherId?: string; totalSessions?: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = '请输入班级名称';
    }

    if (!formData.teacherId) {
      newErrors.teacherId = '请选择授课教师';
    }

    if (!formData.totalSessions || formData.totalSessions <= 0) {
      newErrors.totalSessions = '请输入有效的总课时数';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      const weekdayLabel = weekdayOptions.find((w) => w.value === formData.weekday)?.label || '';
      onConfirm({
        courseId,
        teacherId: formData.teacherId,
        name: formData.name.trim(),
        schedule: `每${weekdayLabel}${formData.startTime}-${formData.endTime}`,
        totalSessions: formData.totalSessions,
        weekday: formData.weekday,
        startTime: formData.startTime,
        endTime: formData.endTime,
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md animate-fade-in">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h3 className="text-lg font-bold text-gray-800">新增班级</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="label">班级名称 <span className="text-danger-500">*</span></label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="请输入班级名称"
              className={cn('input', errors.name && 'border-danger-500')}
            />
            {errors.name && <p className="text-danger-500 text-sm mt-1">{errors.name}</p>}
          </div>

          <div>
            <label className="label">授课教师 <span className="text-danger-500">*</span></label>
            <select
              value={formData.teacherId}
              onChange={(e) => setFormData({ ...formData, teacherId: e.target.value })}
              className={cn('input', errors.teacherId && 'border-danger-500')}
            >
              <option value="">请选择教师</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.name}
                </option>
              ))}
            </select>
            {errors.teacherId && <p className="text-danger-500 text-sm mt-1">{errors.teacherId}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">上课时间</label>
              <select
                value={formData.weekday}
                onChange={(e) => setFormData({ ...formData, weekday: parseInt(e.target.value) })}
                className="input"
              >
                {weekdayOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label">总课时 <span className="text-danger-500">*</span></label>
              <input
                type="number"
                value={formData.totalSessions || ''}
                onChange={(e) => setFormData({ ...formData, totalSessions: parseInt(e.target.value) || 0 })}
                placeholder="请输入总课时"
                min="1"
                className={cn('input', errors.totalSessions && 'border-danger-500')}
              />
              {course && (
                <p className="text-xs text-gray-500 mt-1">建议：{course.totalHours}课时</p>
              )}
              {errors.totalSessions && <p className="text-danger-500 text-sm mt-1">{errors.totalSessions}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">开始时间</label>
              <input
                type="time"
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="input"
              />
            </div>

            <div>
              <label className="label">结束时间</label>
              <input
                type="time"
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="input"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 p-6 border-t border-gray-100">
          <button onClick={onClose} className="btn-outline">取消</button>
          <button onClick={handleSubmit} className="btn-primary">
            <PlusCircle className="w-4 h-4" />
            创建班级
          </button>
        </div>
      </div>
    </div>
  );
}

function DeleteDialog({ type, name, onClose, onConfirm }: DeleteDialogProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 animate-fade-in">
        <div className="flex items-center gap-4 mb-4">
          <div className="w-12 h-12 bg-danger-100 rounded-full flex items-center justify-center">
            <AlertTriangle className="w-6 h-6 text-danger-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-800">确认删除</h3>
            <p className="text-gray-500">此操作不可撤销</p>
          </div>
        </div>
        <p className="text-gray-600 mb-6">
          您确定要删除{type === 'class' ? '班级' : '学员'} <span className="font-semibold text-gray-800">{name}</span> 吗？
          删除后相关数据将被清除。
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="btn-outline">取消</button>
          <button onClick={onConfirm} className="btn-danger">
            <X className="w-4 h-4" />
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ClassDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const courseId = id || '';
  
  const {
    courses,
    classes,
    users,
    students,
    enrollments,
    addEnrollment,
    addClass,
    deleteClass,
  } = useDataStore();

  const [showAddStudent, setShowAddStudent] = useState(false);
  const [showAddClass, setShowAddClass] = useState(false);
  const [selectedClass, setSelectedClass] = useState<ClassWithDetails | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'class' | 'student'; id: string; name: string } | null>(null);
  const [showSuccess, setShowSuccess] = useState('');

  const course = courses.find((c) => c.id === courseId);
  const typeColors = course ? courseTypeColors[course.type] : courseTypeColors.art;

  const classesWithDetails = useMemo((): ClassWithDetails[] => {
    return classes
      .filter((c) => c.courseId === courseId)
      .map((cls) => {
        const courseData = courses.find((c) => c.id === cls.courseId)!;
        const teacher = users.find((u) => u.id === cls.teacherId)!;
        const classEnrollments = enrollments
          .filter((e) => e.classId === cls.id)
          .map((e) => ({
            ...e,
            student: students.find((s) => s.id === e.studentId)!,
          }));
        return {
          ...cls,
          course: courseData,
          teacher,
          enrollments: classEnrollments,
          studentCount: classEnrollments.length,
          progress: cls.totalSessions > 0 ? (cls.completedSessions / cls.totalSessions) * 100 : 0,
        };
      });
  }, [classes, courseId, courses, users, enrollments, students]);

  const handleAddStudent = (studentId: string, totalHours: number) => {
    if (!selectedClass) return;

    addEnrollment({
      studentId,
      classId: selectedClass.id,
      totalHours,
      usedHours: 0,
      remainingHours: totalHours,
      enrollDate: getCurrentDate(),
      status: 'active',
    });

    setShowAddStudent(false);
    setSelectedClass(null);
    setShowSuccess('学员添加成功！');
    setTimeout(() => setShowSuccess(''), 3000);
  };

  const handleAddClass = (classData: Omit<Class, 'id' | 'completedSessions'>) => {
    addClass(classData);
    setShowAddClass(false);
    setShowSuccess('班级创建成功！');
    setTimeout(() => setShowSuccess(''), 3000);
  };

  const handleDeleteClass = () => {
    if (!deleteTarget) return;
    deleteClass(deleteTarget.id);
    setDeleteTarget(null);
    setShowSuccess('班级删除成功！');
    setTimeout(() => setShowSuccess(''), 3000);
  };

  const handleDeleteStudent = () => {
    if (!deleteTarget) return;
    const { updateEnrollment } = useDataStore.getState();
    updateEnrollment(deleteTarget.id, { status: 'suspended' });
    setDeleteTarget(null);
    setShowSuccess('学员已从班级移除！');
    setTimeout(() => setShowSuccess(''), 3000);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === 'class') {
      handleDeleteClass();
    } else {
      handleDeleteStudent();
    }
  };

  if (!course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-500 text-lg">课程不存在</p>
          <button onClick={() => navigate('/admin/courses')} className="mt-4 btn-primary">返回课程列表</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <button
          onClick={() => navigate('/admin/courses')}
          className="flex items-center gap-2 text-gray-600 hover:text-primary-600 transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span>返回课程列表</span>
        </button>

        <div className={cn('card p-6 animate-fade-in border-l-4', typeColors.border)}>
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className={cn('w-16 h-16 rounded-2xl flex items-center justify-center', typeColors.bg)}>
                <BookOpen className={cn('w-8 h-8', typeColors.text)} />
              </div>
              <div>
                <div className="flex items-center gap-3 mb-1">
                  <h1 className="text-2xl font-bold text-gray-800">{course.name}</h1>
                  <span className={cn('badge', typeColors.bg, typeColors.text)}>
                    {courseTypeLabels[course.type]}
                  </span>
                </div>
                <p className="text-gray-500 mb-2">{course.description}</p>
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    总课时：{course.totalHours}课时
                  </span>
                  <span>学费：¥{course.price.toLocaleString()}</span>
                  <span className="flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    {classesWithDetails.length} 个班级
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowAddClass(true)}
              className="btn-primary"
            >
              <PlusCircle className="w-5 h-5" />
              新增班级
            </button>
          </div>
        </div>

        {showSuccess && (
          <div className="bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-3 animate-slide-in">
            <div className="w-10 h-10 rounded-full bg-success-100 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-success-600" />
            </div>
            <p className="font-medium text-success-800">{showSuccess}</p>
          </div>
        )}

        {classesWithDetails.length === 0 ? (
          <div className="card p-12 text-center animate-slide-up">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-lg font-medium text-gray-600 mb-1">暂无班级</p>
            <p className="text-gray-500 mb-6">点击"新增班级"按钮为该课程创建第一个班级</p>
            <button onClick={() => setShowAddClass(true)} className="btn-primary">
              <PlusCircle className="w-5 h-5" />
              新增班级
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {classesWithDetails.map((cls, index) => (
              <div key={cls.id} className="card animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="p-6">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                      <h3 className="text-lg font-bold text-gray-800 mb-1">{cls.name}</h3>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <UserIcon className="w-4 h-4" />
                          授课教师：{cls.teacher.name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {cls.schedule}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="badge bg-primary-100 text-primary-600">
                        <Users className="w-3 h-3 mr-1" />
                        {cls.studentCount} 名学员
                      </span>
                      <button
                        onClick={() => setDeleteTarget({ type: 'class', id: cls.id, name: cls.name })}
                        className="p-2 text-gray-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>

                  <div className="mb-6">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700">课时进度</span>
                      <span className="text-sm text-gray-500">
                        {cls.completedSessions} / {cls.totalSessions} 课时
                      </span>
                    </div>
                    <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={cn('h-full rounded-full transition-all duration-500', typeColors.bg.replace('100', '500'))}
                        style={{ width: `${Math.min(cls.progress, 100)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-500">已完成</span>
                      <span className="text-xs font-medium text-gray-700">{Math.round(cls.progress)}%</span>
                      <span className="text-xs text-gray-500">剩余 {cls.totalSessions - cls.completedSessions} 课时</span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        学员列表
                      </h4>
                      <button
                        onClick={() => {
                          setSelectedClass(cls);
                          setShowAddStudent(true);
                        }}
                        className="btn-ghost text-sm"
                      >
                        <Plus className="w-4 h-4" />
                        添加学员
                      </button>
                    </div>

                    {cls.enrollments.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        <UserIcon className="w-10 h-10 mx-auto mb-2 text-gray-300" />
                        <p>暂无学员</p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">学员</th>
                              <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">总课时</th>
                              <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">已消耗</th>
                              <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">剩余课时</th>
                              <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">进度</th>
                              <th className="text-right py-3 px-4 text-sm font-medium text-gray-500">操作</th>
                            </tr>
                          </thead>
                          <tbody>
                            {cls.enrollments.map((enrollment) => {
                              const progress = (enrollment.usedHours / enrollment.totalHours) * 100;
                              return (
                                <tr key={enrollment.id} className="border-b border-gray-50 hover:bg-gray-50">
                                  <td className="py-4 px-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center text-xl">
                                        {enrollment.student.avatar}
                                      </div>
                                      <div>
                                        <p className="font-medium text-gray-800">{enrollment.student.name}</p>
                                        <p className="text-sm text-gray-500">{enrollment.student.parentName}</p>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-4 px-4 text-gray-600">{enrollment.totalHours}</td>
                                  <td className="py-4 px-4 text-accent-600 font-medium">{enrollment.usedHours}</td>
                                  <td className="py-4 px-4">
                                    <span className={cn(
                                      'font-medium',
                                      enrollment.remainingHours <= 5 ? 'text-danger-600' :
                                      enrollment.remainingHours <= 10 ? 'text-amber-600' : 'text-success-600'
                                    )}>
                                      {enrollment.remainingHours}
                                    </span>
                                  </td>
                                  <td className="py-4 px-4 w-40">
                                    <div className="flex items-center gap-2">
                                      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                        <div
                                          className={cn('h-full rounded-full', typeColors.bg.replace('100', '500'))}
                                          style={{ width: `${Math.min(progress, 100)}%` }}
                                        />
                                      </div>
                                      <span className="text-xs text-gray-500 w-10 text-right">
                                        {Math.round(progress)}%
                                      </span>
                                    </div>
                                  </td>
                                  <td className="py-4 px-4 text-right">
                                    <button
                                      onClick={() => setDeleteTarget({
                                        type: 'student',
                                        id: enrollment.id,
                                        name: enrollment.student.name,
                                      })}
                                      className="p-2 text-gray-400 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showAddStudent && (
        <AddStudentDialog
          classData={selectedClass}
          onClose={() => {
            setShowAddStudent(false);
            setSelectedClass(null);
          }}
          onConfirm={handleAddStudent}
        />
      )}

      {showAddClass && (
        <AddClassDialog
          courseId={courseId}
          onClose={() => setShowAddClass(false)}
          onConfirm={handleAddClass}
        />
      )}

      {deleteTarget && (
        <DeleteDialog
          type={deleteTarget.type}
          name={deleteTarget.name}
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
