import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Filter, Plus, Edit, Trash2, Eye, User, Phone, X, AlertTriangle, CheckCircle } from 'lucide-react';
import { useDataStore } from '@/store/dataStore';
import { cn } from '@/lib/utils';
import StudentForm from './StudentForm';
import type { Student, Enrollment, Course, Class } from '@/mock/types';

interface StudentWithDetails extends Student {
  age: number;
  enrollments: (Enrollment & { course: Course; class: Class })[];
  totalHours: number;
  remainingHours: number;
  courseNames: string;
}

interface DeleteDialogProps {
  student: Student | null;
  onClose: () => void;
  onConfirm: () => void;
}

function DeleteDialog({ student, onClose, onConfirm }: DeleteDialogProps) {
  if (!student) return null;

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
          您确定要删除学员 <span className="font-semibold text-gray-800">{student.name}</span> 吗？
          删除后该学员的所有相关数据（包括报读记录、出勤记录等）将被清除。
        </p>
        <div className="flex justify-end gap-3">
          <button onClick={onClose} className="btn-outline">
            取消
          </button>
          <button onClick={onConfirm} className="btn-danger">
            <Trash2 className="w-4 h-4" />
            确认删除
          </button>
        </div>
      </div>
    </div>
  );
}

const calculateAge = (birthDate: string): number => {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

export default function StudentManagement() {
  const navigate = useNavigate();
  const { students, enrollments, courses, classes, deleteStudent } = useDataStore();

  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [showFilter, setShowFilter] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [showForm, setShowForm] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [editingEnrollment, setEditingEnrollment] = useState<Enrollment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [showSuccess, setShowSuccess] = useState('');

  const studentsWithDetails = useMemo((): StudentWithDetails[] => {
    return students.map((student) => {
      const studentEnrollments = enrollments
        .filter((e) => e.studentId === student.id)
        .map((e) => {
          const classData = classes.find((c) => c.id === e.classId)!;
          const course = courses.find((c) => c.id === classData.courseId)!;
          return { ...e, course, class: classData };
        });

      const totalHours = studentEnrollments.reduce((sum, e) => sum + e.totalHours, 0);
      const remainingHours = studentEnrollments.reduce((sum, e) => sum + e.remainingHours, 0);
      const courseNames = studentEnrollments.map((e) => e.course.name).join('、') || '暂无课程';

      return {
        ...student,
        age: calculateAge(student.birthDate),
        enrollments: studentEnrollments,
        totalHours,
        remainingHours,
        courseNames,
      };
    });
  }, [students, enrollments, courses, classes]);

  const filteredStudents = useMemo(() => {
    return studentsWithDetails.filter((student) => {
      const matchSearch = !searchKeyword ||
        student.name.includes(searchKeyword) ||
        student.parentName.includes(searchKeyword) ||
        student.phone.includes(searchKeyword) ||
        student.parentPhone.includes(searchKeyword);

      const matchCourse = !selectedCourseId ||
        student.enrollments.some((e) => e.course.id === selectedCourseId);

      return matchSearch && matchCourse;
    });
  }, [studentsWithDetails, searchKeyword, selectedCourseId]);

  const paginatedStudents = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredStudents.slice(start, start + pageSize);
  }, [filteredStudents, currentPage]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));

  const handleAdd = () => {
    setEditingStudent(null);
    setEditingEnrollment(null);
    setShowForm(true);
  };

  const handleEdit = (student: Student) => {
    setEditingStudent(student);
    const enrollment = enrollments.find((e) => e.studentId === student.id);
    setEditingEnrollment(enrollment || null);
    setShowForm(true);
  };

  const handleDelete = (student: Student) => {
    setDeleteTarget(student);
  };

  const confirmDelete = () => {
    if (deleteTarget) {
      deleteStudent(deleteTarget.id);
      setDeleteTarget(null);
      setShowSuccess('学员删除成功！');
      setTimeout(() => setShowSuccess(''), 3000);
    }
  };

  const handleFormSuccess = () => {
    setShowSuccess(editingStudent ? '学员信息更新成功！' : '学员创建成功！');
    setTimeout(() => setShowSuccess(''), 3000);
  };

  const handleViewDetail = (id: string) => {
    navigate(`/admin/students/${id}`);
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">学员管理</h1>
          <p className="text-gray-500">管理所有学员信息、报读课程和课时情况</p>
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
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchKeyword}
                onChange={(e) => {
                  setSearchKeyword(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="搜索学员姓名、家长姓名、手机号..."
                className="input pl-12"
              />
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowFilter(!showFilter)}
                className={cn(
                  'btn-outline',
                  showFilter && 'border-primary-500 text-primary-600 bg-primary-50'
                )}
              >
                <Filter className="w-4 h-4" />
                筛选
              </button>
              <button onClick={handleAdd} className="btn-primary">
                <Plus className="w-4 h-4" />
                新增学员
              </button>
            </div>
          </div>

          {showFilter && (
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <label className="text-sm font-medium text-gray-700">按课程筛选：</label>
                  <select
                    value={selectedCourseId}
                    onChange={(e) => {
                      setSelectedCourseId(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="input w-64"
                  >
                    <option value="">全部课程</option>
                    {courses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.name}
                      </option>
                    ))}
                  </select>
                </div>
                {(selectedCourseId || searchKeyword) && (
                  <button
                    onClick={() => {
                      setSelectedCourseId('');
                      setSearchKeyword('');
                      setCurrentPage(1);
                    }}
                    className="btn-ghost text-sm"
                  >
                    <X className="w-4 h-4" />
                    清除筛选
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="card overflow-hidden animate-slide-up">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-500">学员信息</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-500">年龄</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-500">家长信息</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-500">报读课程</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-500">总课时</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-500">剩余课时</th>
                  <th className="text-left py-4 px-4 text-sm font-medium text-gray-500">操作</th>
                </tr>
              </thead>
              <tbody>
                {paginatedStudents.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-gray-500">
                      <User className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p className="text-lg font-medium text-gray-600 mb-1">
                        {searchKeyword || selectedCourseId ? '没有找到匹配的学员' : '暂无学员数据'}
                      </p>
                      <p className="text-sm">
                        {searchKeyword || selectedCourseId ? '请尝试其他搜索条件' : '点击"新增学员"按钮添加第一个学员'}
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedStudents.map((student, index) => (
                    <tr
                      key={student.id}
                      className="border-b border-gray-50 hover:bg-gray-50 transition-colors"
                      style={{ animationDelay: `${index * 0.05}s` }}
                    >
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center text-xl">
                            {student.avatar}
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{student.name}</p>
                            <p className="text-sm text-gray-500">
                              <span className={cn(
                                'inline-block w-1 h-1 rounded-full mr-1.5',
                                student.gender === '男' ? 'bg-primary-500' : 'bg-accent-500'
                              )} />
                              {student.gender}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-gray-600">{student.age} 岁</td>
                      <td className="py-4 px-4">
                        <div>
                          <p className="font-medium text-gray-800">{student.parentName}</p>
                          <p className="text-sm text-gray-500 flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {student.parentPhone}
                          </p>
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <p className="text-gray-700 max-w-xs truncate" title={student.courseNames}>
                          {student.courseNames}
                        </p>
                      </td>
                      <td className="py-4 px-4">
                        <span className="font-medium text-gray-800">{student.totalHours}</span>
                      </td>
                      <td className="py-4 px-4">
                        <span className={cn(
                          'font-medium',
                          student.remainingHours <= 5 ? 'text-danger-600' :
                          student.remainingHours <= 10 ? 'text-amber-600' : 'text-success-600'
                        )}>
                          {student.remainingHours}
                        </span>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => handleViewDetail(student.id)}
                            className="p-2 text-gray-500 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="查看详情"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleEdit(student)}
                            className="p-2 text-gray-500 hover:text-accent-600 hover:bg-accent-50 rounded-lg transition-colors"
                            title="编辑"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(student)}
                            className="p-2 text-gray-500 hover:text-danger-600 hover:bg-danger-50 rounded-lg transition-colors"
                            title="删除"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {filteredStudents.length > 0 && (
            <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
              <p className="text-sm text-gray-500">
                共 <span className="font-medium text-gray-700">{filteredStudents.length}</span> 条记录，
                第 <span className="font-medium text-gray-700">{currentPage}</span> / {totalPages} 页
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                  disabled={currentPage === 1}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                    currentPage === 1
                      ? 'text-gray-300 cursor-not-allowed'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  上一页
                </button>
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={cn(
                        'w-8 h-8 rounded-lg text-sm font-medium transition-colors',
                        currentPage === page
                          ? 'bg-primary-500 text-white'
                          : 'text-gray-600 hover:bg-gray-100'
                      )}
                    >
                      {page}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                  disabled={currentPage === totalPages}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                    currentPage === totalPages
                      ? 'text-gray-300 cursor-not-allowed'
                      : 'text-gray-600 hover:bg-gray-100'
                  )}
                >
                  下一页
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <StudentForm
          student={editingStudent}
          enrollment={editingEnrollment}
          onClose={() => setShowForm(false)}
          onSuccess={handleFormSuccess}
        />
      )}

      <DeleteDialog
        student={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
