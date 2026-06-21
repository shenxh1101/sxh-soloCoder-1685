import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Users, Clock, Plus, Edit, Trash2, Eye, PlusCircle, AlertTriangle, CheckCircle } from 'lucide-react';
import { useDataStore } from '@/store/dataStore';
import { cn } from '@/lib/utils';
import CourseForm from './CourseForm';
import type { Course, Class } from '@/mock/types';

interface CourseWithDetails extends Course {
  classCount: number;
  classes: Class[];
  totalStudents: number;
}

interface DeleteDialogProps {
  course: Course | null;
  onClose: () => void;
  onConfirm: () => void;
}

interface CourseTypeConfig {
  label: string;
  colors: {
    bg: string;
    text: string;
    border: string;
  };
  icon: string;
}

const courseTypeConfig: Record<'art' | 'music' | 'coding', CourseTypeConfig> = {
  art: { label: '美术', colors: { bg: 'bg-rose-100', text: 'text-rose-600', border: 'border-rose-200' }, icon: '🎨' },
  music: { label: '音乐', colors: { bg: 'bg-violet-100', text: 'text-violet-600', border: 'border-violet-200' }, icon: '🎵' },
  coding: { label: '编程', colors: { bg: 'bg-sky-100', text: 'text-sky-600', border: 'border-sky-200' }, icon: '💻' },
};

function DeleteDialog({ course, onClose, onConfirm }: DeleteDialogProps) {
  if (!course) return null;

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
          您确定要删除课程 <span className="font-semibold text-gray-800">{course.name}</span> 吗？
          删除后该课程的所有班级、学员报读记录和出勤记录都将被清除。
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="btn-outline">取消</button>
          <button onClick={onConfirm} className="btn-danger">
            <Trash2 className="w-4 h-4" />
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

export default function CourseManagement() {
  const navigate = useNavigate();
  const { courses, classes, enrollments, deleteCourse } = useDataStore();
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedType, setSelectedType] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);
  const [showSuccess, setShowSuccess] = useState('');

  const coursesWithDetails = useMemo((): CourseWithDetails[] => {
    return courses.map((course) => {
      const courseClasses = classes.filter((c) => c.courseId === course.id);
      const courseClassIds = courseClasses.map((c) => c.id);
      const courseEnrollments = enrollments.filter((e) => courseClassIds.includes(e.classId));
      const uniqueStudents = new Set(courseEnrollments.map((e) => e.studentId));

      return {
        ...course,
        classCount: courseClasses.length,
        classes: courseClasses,
        totalStudents: uniqueStudents.size,
      };
    });
  }, [courses, classes, enrollments]);

  const filteredCourses = useMemo(() => {
    return coursesWithDetails.filter((course) => {
      const matchSearch = !searchKeyword ||
        course.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        course.description.toLowerCase().includes(searchKeyword.toLowerCase());

      const matchType = !selectedType || course.type === selectedType;

      return matchSearch && matchType;
    });
  }, [coursesWithDetails, searchKeyword, selectedType]);

  const handleAdd = () => {
    setEditingCourse(null);
    setShowForm(true);
  };

  const handleEdit = (course: Course) => {
    setEditingCourse(course);
    setShowForm(true);
  };

  const handleDelete = (course: Course) => {
    setDeleteTarget(course);
  };

  const confirmDelete = () => {
    if (deleteTarget) {
      deleteCourse(deleteTarget.id);
      setDeleteTarget(null);
      setShowSuccess('课程删除成功！');
      setTimeout(() => setShowSuccess(''), 3000);
    }
  };

  const handleViewClasses = (courseId: string) => {
    navigate(`/admin/courses/${courseId}`);
  };

  const handleFormSuccess = () => {
    setShowSuccess(editingCourse ? '课程信息更新成功！' : '课程创建成功！');
    setTimeout(() => setShowSuccess(''), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">课程管理</h1>
          <p className="text-gray-500">管理所有课程信息、班级设置和学员分配</p>
        </div>

        {showSuccess && (
          <div className="bg-success-50 border border-success-200 rounded-xl p-4 flex items-center gap-3 animate-slide-in">
            <div className="w-10 h-10 rounded-full bg-success-100 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-success-600" />
            </div>
            <p className="font-medium text-success-800">{showSuccess}</p>
          </div>
        )}

        <div className="card p-4 animate-slide-up">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                placeholder="搜索课程名称、描述..."
                className="input pl-12"
              />
            </div>
            <div className="flex gap-3">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="input w-40"
              >
                <option value="">全部类型</option>
                {Object.entries(courseTypeConfig).map(([value, config]) => (
                  <option key={value} value={value}>{config.label}</option>
                ))}
              </select>
              <button onClick={handleAdd} className="btn-primary">
                <Plus className="w-4 h-4" />
                新增课程
              </button>
            </div>
          </div>
        </div>

        {filteredCourses.length === 0 ? (
          <div className="card p-12 text-center animate-slide-up">
            <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-lg font-medium text-gray-600 mb-1">
              {searchKeyword || selectedType ? '没有找到匹配的课程' : '暂无课程数据'}
            </p>
            <p className="text-gray-500 mb-6">
              {searchKeyword || selectedType ? '请尝试其他搜索条件' : '点击"新增课程"按钮添加第一个课程'}
            </p>
            {!searchKeyword && !selectedType && (
              <button onClick={handleAdd} className="btn-primary">
                <PlusCircle className="w-5 h-5" />
                新增课程
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course, index) => {
              const typeConfig = courseTypeConfig[course.type];
              return (
                <div
                  key={course.id}
                  className={cn(
                    'card card-hover animate-slide-up overflow-hidden',
                    typeConfig.colors.border,
                    'border-l-4'
                  )}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className={cn('w-14 h-14 rounded-2xl flex items-center justify-center text-3xl', typeConfig.colors.bg)}>
                        {typeConfig.icon}
                      </div>
                      <span className={cn('badge', typeConfig.colors.bg, typeConfig.colors.text)}>
                        {typeConfig.label}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold text-gray-800 mb-2 line-clamp-1">{course.name}</h3>
                    <p className="text-gray-500 text-sm mb-4 line-clamp-2 h-10">{course.description}</p>

                    <div className="space-y-3 mb-6">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 flex items-center gap-2">
                          <Clock className="w-4 h-4" />
                          总课时
                        </span>
                        <span className="font-medium text-gray-800">{course.totalHours} 课时</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 flex items-center gap-2">
                          <BookOpen className="w-4 h-4" />
                          学费
                        </span>
                        <span className="font-medium text-primary-600">¥{course.price.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 flex items-center gap-2">
                          <Users className="w-4 h-4" />
                          开班数量
                        </span>
                        <span className="font-medium text-gray-800">{course.classCount} 个班</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-gray-100">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleViewClasses(course.id)}
                          className="flex-1 btn-outline text-sm"
                          title="查看班级"
                        >
                          <Eye className="w-4 h-4" />
                          查看班级
                        </button>
                        <button
                          onClick={() => handleEdit(course)}
                          className="p-2.5 text-gray-500 hover:text-accent-600 hover:bg-accent-50 rounded-lg transition-colors"
                          title="编辑"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(course)}
                          className="p-2.5 text-gray-500 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                          title="删除"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {course.totalStudents > 0 && (
                    <div className={cn('px-6 py-3 flex items-center justify-between', typeConfig.colors.bg)}>
                      <span className={cn('text-sm font-medium', typeConfig.colors.text)}>在读学员</span>
                      <span className={cn('text-lg font-bold', typeConfig.colors.text)}>{course.totalStudents} 人</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showForm && (
        <CourseForm
          course={editingCourse}
          onClose={() => setShowForm(false)}
          onSuccess={handleFormSuccess}
        />
      )}

      <DeleteDialog
        course={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
