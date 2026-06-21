import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle, XCircle, AlertCircle, ArrowLeft, Search, Filter } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDataStore } from '@/store/dataStore';
import { formatDate } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Student, Attendance } from '@/mock/types';

interface AttendanceWithDetails extends Attendance {
  courseName: string;
  className: string;
  studentName: string;
  studentAvatar: string;
}

const attendanceStatusConfig = {
  present: { label: '出勤', className: 'badge-success', icon: CheckCircle },
  absent: { label: '缺勤', className: 'badge-danger', icon: XCircle },
  leave: { label: '请假', className: 'badge-warning', icon: AlertCircle },
};

type StatusFilter = 'all' | 'present' | 'absent' | 'leave';

export default function AttendanceRecords() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.currentUser);
  const { students, enrollments, classes, courses, attendances } = useDataStore();

  const [myStudents, setMyStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'parent') return;

    const foundStudents = students.filter((s) => s.parentPhone === currentUser.phone);
    setMyStudents(foundStudents);
  }, [currentUser, students]);

  const myAttendances = useMemo((): AttendanceWithDetails[] => {
    if (!currentUser || myStudents.length === 0) return [];

    const studentIds = selectedStudentId === 'all'
      ? myStudents.map((s) => s.id)
      : [selectedStudentId];

    return attendances
      .filter((a) => studentIds.includes(a.studentId))
      .filter((a) => {
        if (statusFilter === 'all') return true;
        return a.status === statusFilter;
      })
      .filter((a) => {
        if (!searchKeyword.trim()) return true;
        const keyword = searchKeyword.toLowerCase();
        const classData = classes.find((c) => c.id === a.classId);
        const course = classData ? courses.find((c) => c.id === classData.courseId) : undefined;
        const student = students.find((s) => s.id === a.studentId);
        return (
          course?.name.toLowerCase().includes(keyword) ||
          classData?.name.toLowerCase().includes(keyword) ||
          student?.name.toLowerCase().includes(keyword) ||
          a.date.includes(keyword)
        );
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map((a) => {
        const classData = classes.find((c) => c.id === a.classId);
        const course = classData ? courses.find((c) => c.id === classData.courseId) : undefined;
        const student = students.find((s) => s.id === a.studentId);
        return {
          ...a,
          courseName: course?.name || '',
          className: classData?.name || '',
          studentName: student?.name || '',
          studentAvatar: student?.avatar || '👤',
        };
      });
  }, [currentUser, selectedStudentId, statusFilter, searchKeyword, myStudents, students, attendances, classes, courses]);

  const stats = useMemo(() => {
    const present = myAttendances.filter((a) => a.status === 'present').length;
    const absent = myAttendances.filter((a) => a.status === 'absent').length;
    const leave = myAttendances.filter((a) => a.status === 'leave').length;
    const total = myAttendances.length;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    return { present, absent, leave, total, rate };
  }, [myAttendances]);

  if (!currentUser || currentUser.role !== 'parent') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">请先以家长身份登录</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50/30 to-accent-50/30">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div
          className={cn(
            'transition-all duration-700 ease-out',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          )}
        >
          <button
            onClick={() => navigate('/parent/dashboard')}
            className="flex items-center gap-2 text-gray-600 hover:text-primary-600 transition-colors mb-6 group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span>返回家长中心</span>
          </button>

          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold gradient-text mb-2">
              出勤记录
            </h1>
            <p className="text-gray-600">
              查看孩子的所有出勤记录
            </p>
          </div>

          {myStudents.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <button
                onClick={() => setSelectedStudentId('all')}
                className={cn(
                  'px-4 py-2 rounded-full text-sm font-medium transition-all duration-200',
                  selectedStudentId === 'all'
                    ? 'bg-primary-500 text-white shadow-md shadow-primary-500/30'
                    : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                )}
              >
                全部孩子
              </button>
              {myStudents.map((student) => (
                <button
                  key={student.id}
                  onClick={() => setSelectedStudentId(student.id)}
                  className={cn(
                    'px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 flex items-center gap-2',
                    selectedStudentId === student.id
                      ? 'bg-primary-500 text-white shadow-md shadow-primary-500/30'
                      : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'
                  )}
                >
                  <span className="text-lg">{student.avatar}</span>
                  {student.name}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.15s' }}>
              <div className="text-2xl font-bold text-gray-800">{stats.total}</div>
              <div className="text-sm text-gray-500">总记录数</div>
            </div>
            <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <div className="text-2xl font-bold text-success-600">{stats.present}</div>
              <div className="text-sm text-gray-500">出勤</div>
            </div>
            <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.25s' }}>
              <div className="text-2xl font-bold text-danger-600">{stats.absent}</div>
              <div className="text-sm text-gray-500">缺勤</div>
            </div>
            <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.3s' }}>
              <div className="text-2xl font-bold text-primary-600">{stats.rate}%</div>
              <div className="text-sm text-gray-500">出勤率</div>
            </div>
          </div>

          <div className="card p-4 mb-6 animate-slide-up" style={{ animationDelay: '0.35s' }}>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索课程、班级..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="input pl-10 w-full"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <div className="flex gap-1">
                  {(['all', 'present', 'absent', 'leave'] as StatusFilter[]).map((status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
                        statusFilter === status
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      )}
                    >
                      {status === 'all' ? '全部' : attendanceStatusConfig[status].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card overflow-hidden animate-slide-up" style={{ animationDelay: '0.4s' }}>
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary-500" />
                出勤记录明细
              </h2>
            </div>
            <div className="divide-y divide-gray-100">
              {myAttendances.length > 0 ? (
                myAttendances.map((attendance, index) => {
                  const statusConfig = attendanceStatusConfig[attendance.status];
                  const StatusIcon = statusConfig.icon;
                  return (
                    <div
                      key={attendance.id}
                      className="p-4 hover:bg-gray-50 transition-colors"
                      style={{ animation: `slideIn 0.3s ease-out ${index * 0.03}s both` }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                            attendance.status === 'present' && 'bg-success-100',
                            attendance.status === 'absent' && 'bg-danger-100',
                            attendance.status === 'leave' && 'bg-amber-100'
                          )}>
                            <StatusIcon className={cn(
                              'w-5 h-5',
                              attendance.status === 'present' && 'text-success-600',
                              attendance.status === 'absent' && 'text-danger-600',
                              attendance.status === 'leave' && 'text-amber-600'
                            )} />
                          </div>
                          <div>
                            <p className="font-medium text-gray-800">{attendance.courseName}</p>
                            <p className="text-sm text-gray-500">
                              {myStudents.length > 1 && `${attendance.studentName} · `}
                              {attendance.className}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600 flex items-center gap-1 justify-end">
                            <Calendar className="w-4 h-4" />
                            {formatDate(attendance.date)}
                          </p>
                          <span className={cn('badge mt-1', statusConfig.className)}>
                            {statusConfig.label}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">暂无出勤记录</h3>
                  <p className="text-gray-500">还没有找到符合条件的出勤记录</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
