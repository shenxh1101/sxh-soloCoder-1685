import { useState, useEffect } from 'react';
import { X, Save, BookOpen } from 'lucide-react';
import { useDataStore } from '@/store/dataStore';
import { cn } from '@/lib/utils';
import type { Course } from '@/mock/types';

interface CourseFormProps {
  course?: Course | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData {
  name: string;
  type: 'art' | 'music' | 'coding';
  description: string;
  totalHours: number;
  price: number;
}

interface FormErrors {
  name?: string;
  type?: string;
  description?: string;
  totalHours?: string;
  price?: string;
}

const defaultFormData: FormData = {
  name: '',
  type: 'art',
  description: '',
  totalHours: 0,
  price: 0,
};

const courseTypeOptions = [
  { value: 'art', label: '美术', color: 'bg-rose-100 text-rose-600' },
  { value: 'music', label: '音乐', color: 'bg-violet-100 text-violet-600' },
  { value: 'coding', label: '编程', color: 'bg-sky-100 text-sky-600' },
];

export default function CourseForm({ course, onClose, onSuccess }: CourseFormProps) {
  const { addCourse, updateCourse } = useDataStore();
  const [formData, setFormData] = useState<FormData>(defaultFormData);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const isEdit = !!course;

  useEffect(() => {
    if (course) {
      setFormData({
        name: course.name,
        type: course.type,
        description: course.description,
        totalHours: course.totalHours,
        price: course.price,
      });
    } else {
      setFormData(defaultFormData);
    }
  }, [course]);

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = '请输入课程名称';
    }

    if (!formData.type) {
      newErrors.type = '请选择课程类型';
    }

    if (!formData.description.trim()) {
      newErrors.description = '请输入课程描述';
    }

    if (!formData.totalHours || formData.totalHours <= 0) {
      newErrors.totalHours = '请输入有效的总课时数';
    }

    if (!formData.price || formData.price <= 0) {
      newErrors.price = '请输入有效的学费金额';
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

    if (isEdit && course) {
      updateCourse(course.id, {
        name: formData.name.trim(),
        type: formData.type,
        description: formData.description.trim(),
        totalHours: formData.totalHours,
        price: formData.price,
      });
    } else {
      addCourse({
        name: formData.name.trim(),
        type: formData.type,
        description: formData.description.trim(),
        totalHours: formData.totalHours,
        price: formData.price,
      });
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
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-hidden animate-fade-in">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">
            {isEdit ? '编辑课程' : '新增课程'}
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
                {isEdit ? '课程信息更新成功！' : '课程创建成功！'}
              </p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
          <div className="space-y-5">
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary-500" />
                课程信息
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="label">课程名称 <span className="text-danger-500">*</span></label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="请输入课程名称"
                    className={cn('input', errors.name && 'border-danger-500')}
                  />
                  {errors.name && <p className="text-danger-500 text-sm mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label className="label">课程类型 <span className="text-danger-500">*</span></label>
                  <div className="grid grid-cols-3 gap-3">
                    {courseTypeOptions.map((option) => (
                      <button
                        key={option.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, type: option.value as 'art' | 'music' | 'coding' })}
                        className={cn(
                          'py-3 px-4 rounded-xl border-2 transition-all font-medium',
                          formData.type === option.value
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-gray-300'
                        )}
                      >
                        <span className={cn('inline-block w-3 h-3 rounded-full mr-2', option.color.split(' ')[0])} />
                        {option.label}
                      </button>
                    ))}
                  </div>
                  {errors.type && <p className="text-danger-500 text-sm mt-1">{errors.type}</p>}
                </div>

                <div>
                  <label className="label">课程描述 <span className="text-danger-500">*</span></label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="请输入课程描述"
                    rows={3}
                    className={cn('input resize-none', errors.description && 'border-danger-500')}
                  />
                  {errors.description && <p className="text-danger-500 text-sm mt-1">{errors.description}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">总课时 <span className="text-danger-500">*</span></label>
                    <input
                      type="number"
                      value={formData.totalHours || ''}
                      onChange={(e) => setFormData({ ...formData, totalHours: parseInt(e.target.value) || 0 })}
                      placeholder="请输入总课时"
                      min="1"
                      className={cn('input', errors.totalHours && 'border-danger-500')}
                    />
                    {errors.totalHours && <p className="text-danger-500 text-sm mt-1">{errors.totalHours}</p>}
                  </div>

                  <div>
                    <label className="label">学费 (元) <span className="text-danger-500">*</span></label>
                    <input
                      type="number"
                      value={formData.price || ''}
                      onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                      placeholder="请输入学费"
                      min="0"
                      step="0.01"
                      className={cn('input', errors.price && 'border-danger-500')}
                    />
                    {errors.price && <p className="text-danger-500 text-sm mt-1">{errors.price}</p>}
                  </div>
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
                  {isEdit ? '保存修改' : '创建课程'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
