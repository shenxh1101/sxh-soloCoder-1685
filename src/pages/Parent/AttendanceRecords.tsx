import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle,
  XCircle,
  AlertCircle,
  ArrowLeft,
  Search,
  Filter,
  Clock,
  BookOpen,
  User,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDataStore } from '@/store/dataStore';
import { formatDate } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Student, Attendance, Leave, Enrollment } from '@/mock/types';

interface AttendanceWithDetails extends Attendance {
  courseName: string;
  className: string;
  studentName: string;
  studentAvatar: string;
}

interface LeaveWithDetails extends Leave {
  courseName: string;
  className: string;
  studentName: string;
  studentAvatar: string;
}

interface EnrollmentWithDetails extends Enrollment {
  courseName: string;
  className: string;
  studentName: string;
  studentAvatar: string;
}

type RecordType = 'attendance' | 'leave' | 'enrollment';

interface UnifiedRecord {
  id: string;
  type: RecordType;
  date: string;
  studentName: string;
  studentAvatar: string;
  courseName: string;
  className: string;
  status?: 'present' | 'absent' | 'leave';
  leaveStatus?: 'pending' | 'approved' | 'rejected';
  leaveReason?: string;
  hoursUsed?: number;
  hoursRemaining?: number;
  hoursTotal?: number;
}

const attendanceStatusConfig = {
  present: { label: '出勤', className: 'badge-success', icon: CheckCircle },
  absent: { label: '缺勤', className: 'badge-danger', icon: XCircle },
  leave: { label: '请假', className: 'badge-warning', icon: AlertCircle },
};

const leaveStatusConfig = {
  pending: { label: '待审批', className: 'badge-warning' },
  approved: { label: '已批准', className: 'badge-success' },
  rejected: { label: '已拒绝', className: 'badge-danger' },
};

type TypeFilter = 'all' | 'attendance' | 'leave' | 'enrollment';
type StatusFilter = 'all' | 'present' | 'absent' | 'leave';

export default function AttendanceRecords() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.currentUser);
  const { students, enrollments, classes, courses, attendances, leaves } = useDataStore();

  const [myStudents, setMyStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('all');
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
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

  const myCourseOptions = useMemo(() => {
    if (!currentUser || myStudents.length === 0) return [];

    const studentIds =
      selectedStudentId === 'all' ? myStudents.map((s) => s.id) : [selectedStudentId];

    const courseSet = new Set<string>();
    const result: { id: string; name: string }[] = [];

    enrollments
      .filter((e) => studentIds.includes(e.studentId))
      .forEach((e) => {
        const classData = classes.find((c) => c.id === e.classId);
        const course = classData ? courses.find((c) => c.id === classData.courseId) : undefined;
        if (course && !courseSet.has(course.id)) {
          courseSet.add(course.id);
          result.push({ id: course.id, name: course.name });
        }
      });

    return result;
  }, [currentUser, selectedStudentId, myStudents, enrollments, classes, courses]);

  const myAttendances = useMemo((): AttendanceWithDetails[] => {
    if (!currentUser || myStudents.length === 0) return [];

    const studentIds =
      selectedStudentId === 'all' ? myStudents.map((s) => s.id) : [selectedStudentId];

    return attendances
      .filter((a) => studentIds.includes(a.studentId))
      .filter((a) => {
        if (selectedCourseId === 'all') return true;
        const classData = classes.find((c) => c.id === a.classId);
        return classData?.courseId === selectedCourseId;
      })
      .filter((a) => {
        if (statusFilter === 'all' || typeFilter !== 'attendance') return true;
        return a.status === statusFilter;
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
  }, [
    currentUser,
    selectedStudentId,
    selectedCourseId,
    statusFilter,
    typeFilter,
    myStudents,
    students,
    attendances,
    classes,
    courses,
  ]);

  const myLeaves = useMemo((): LeaveWithDetails[] => {
    if (!currentUser || myStudents.length === 0) return [];

    const studentIds =
      selectedStudentId === 'all' ? myStudents.map((s) => s.id) : [selectedStudentId];

    return leaves
      .filter((l) => studentIds.includes(l.studentId))
      .filter((l) => {
        if (selectedCourseId === 'all') return true;
        const classData = classes.find((c) => c.id === l.classId);
        return classData?.courseId === selectedCourseId;
      })
      .sort((a, b) => new Date(b.leaveDate).getTime() - new Date(a.leaveDate).getTime())
      .map((l) => {
        const classData = classes.find((c) => c.id === l.classId);
        const course = classData ? courses.find((c) => c.id === classData.courseId) : undefined;
        const student = students.find((s) => s.id === l.studentId);
        return {
          ...l,
          courseName: course?.name || '',
          className: classData?.name || '',
          studentName: student?.name || '',
          studentAvatar: student?.avatar || '👤',
        };
      });
  }, [
    currentUser,
    selectedStudentId,
    selectedCourseId,
    myStudents,
    students,
    leaves,
    classes,
    courses,
  ]);

  const myEnrollments = useMemo((): EnrollmentWithDetails[] => {
    if (!currentUser || myStudents.length === 0) return [];

    const studentIds =
      selectedStudentId === 'all' ? myStudents.map((s) => s.id) : [selectedStudentId];

    return enrollments
      .filter((e) => studentIds.includes(e.studentId))
      .filter((e) => {
        if (selectedCourseId === 'all') return true;
        const classData = classes.find((c) => c.id === e.classId);
        return classData?.courseId === selectedCourseId;
      })
      .sort((a, b) => new Date(b.enrollDate).getTime() - new Date(a.enrollDate).getTime())
      .map((e) => {
        const classData = classes.find((c) => c.id === e.classId);
        const course = classData ? courses.find((c) => c.id === classData.courseId) : undefined;
        const student = students.find((s) => s.id === e.studentId);
        return {
          ...e,
          courseName: course?.name || '',
          className: classData?.name || '',
          studentName: student?.name || '',
          studentAvatar: student?.avatar || '👤',
        };
      });
  }, [
    currentUser,
    selectedStudentId,
    selectedCourseId,
    myStudents,
    students,
    enrollments,
    classes,
    courses,
  ]);

  const unifiedRecords = useMemo((): UnifiedRecord[] => {
    const records: UnifiedRecord[] = [];

    if (typeFilter === 'all' || typeFilter === 'attendance') {
      myAttendances.forEach((a) => {
        if (!searchKeyword.trim() || matchKeyword(a, searchKeyword)) {
          records.push({
            id: `a-${a.id}`,
            type: 'attendance',
            date: a.date,
            studentName: a.studentName,
            studentAvatar: a.studentAvatar,
            courseName: a.courseName,
            className: a.className,
            status: a.status,
          });
        }
      });
    }

    if (typeFilter === 'all' || typeFilter === 'leave') {
      myLeaves.forEach((l) => {
        if (!searchKeyword.trim() || matchKeyword(l, searchKeyword)) {
          records.push({
            id: `l-${l.id}`,
            type: 'leave',
            date: l.leaveDate,
            studentName: l.studentName,
            studentAvatar: l.studentAvatar,
            courseName: l.courseName,
            className: l.className,
            leaveStatus: l.status,
            leaveReason: l.reason,
          });
        }
      });
    }

    if (typeFilter === 'all' || typeFilter === 'enrollment') {
      myEnrollments.forEach((e) => {
        if (!searchKeyword.trim() || matchKeyword(e, searchKeyword)) {
          records.push({
            id: `e-${e.id}`,
            type: 'enrollment',
            date: e.enrollDate,
            studentName: e.studentName,
            studentAvatar: e.studentAvatar,
            courseName: e.courseName,
            className: e.className,
            hoursUsed: e.usedHours,
            hoursRemaining: e.remainingHours,
            hoursTotal: e.totalHours,
          });
        }
      });
    }

    return records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [myAttendances, myLeaves, myEnrollments, typeFilter, searchKeyword]);

  const summaryStats = useMemo(() => {
    const totalHours = myEnrollments.reduce((sum, e) => sum + e.totalHours, 0);
    const usedHours = myEnrollments.reduce((sum, e) => sum + e.usedHours, 0);
    const remainingHours = myEnrollments.reduce((sum, e) => sum + e.remainingHours, 0);
    const present = myAttendances.filter((a) => a.status === 'present').length;
    const absent = myAttendances.filter((a) => a.status === 'absent').length;
    const leaveCount = myAttendances.filter((a) => a.status === 'leave').length;
    const pendingLeaves = myLeaves.filter((l) => l.status === 'pending').length;
    const approvedLeaves = myLeaves.filter((l) => l.status === 'approved').length;

    return {
      totalHours,
      usedHours,
      remainingHours,
      present,
      absent,
      leaveCount,
      pendingLeaves,
      approvedLeaves,
    };
  }, [myEnrollments, myAttendances, myLeaves]);

  if (!currentUser || currentUser.role !== 'parent') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">请先以家长身份登录</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50/30 to-accent-50/30">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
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
            <h1 className="text-3xl font-display font-bold gradient-text mb-2">完整记录</h1>
            <p className="text-gray-600">查看孩子的课时、出勤和请假所有记录</p>
          </div>

          {myStudents.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-4 animate-slide-up" style={{ animationDelay: '0.1s' }}>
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
                  onClick={() => {
                    setSelectedStudentId(student.id);
                    setSelectedCourseId('all');
                  }}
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

          <div className="card p-4 mb-4 animate-slide-up" style={{ animationDelay: '0.12s' }}>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-gray-400" />
                <span className="text-sm text-gray-600 font-medium">课程筛选：</span>
              </div>
              <div className="flex flex-wrap gap-1">
                <button
                  onClick={() => setSelectedCourseId('all')}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
                    selectedCourseId === 'all'
                      ? 'bg-accent-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  )}
                >
                  全部课程
                </button>
                {myCourseOptions.map((course) => (
                  <button
                    key={course.id}
                    onClick={() => setSelectedCourseId(course.id)}
                    className={cn(
                      'px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
                      selectedCourseId === course.id
                        ? 'bg-accent-500 text-white'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    )}
                  >
                    {course.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
            <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.15s' }}>
              <div className="flex items-center gap-2 mb-1">
                <Clock className="w-4 h-4 text-primary-500" />
                <span className="text-sm text-gray-500">总课时</span>
              </div>
              <div className="text-2xl font-bold text-gray-800">{summaryStats.totalHours}</div>
            </div>
            <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.18s' }}>
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle className="w-4 h-4 text-success-500" />
                <span className="text-sm text-gray-500">已消耗</span>
              </div>
              <div className="text-2xl font-bold text-success-600">{summaryStats.usedHours}</div>
            </div>
            <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.21s' }}>
              <div className="flex items-center gap-2 mb-1">
                <BookOpen className="w-4 h-4 text-accent-500" />
                <span className="text-sm text-gray-500">剩余</span>
              </div>
              <div className="text-2xl font-bold text-accent-600">{summaryStats.remainingHours}</div>
            </div>
            <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.24s' }}>
              <div className="flex items-center gap-2 mb-1">
                <Calendar className="w-4 h-4 text-primary-500" />
                <span className="text-sm text-gray-500">出勤/请假</span>
              </div>
              <div className="text-2xl font-bold text-gray-800">
                <span className="text-success-600">{summaryStats.present}</span>
                <span className="text-gray-400 mx-1">/</span>
                <span className="text-amber-600">{summaryStats.leaveCount + summaryStats.approvedLeaves}</span>
              </div>
            </div>
          </div>

          <div className="card p-4 mb-4 animate-slide-up" style={{ animationDelay: '0.27s' }}>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="搜索课程、班级、孩子姓名、日期..."
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  className="input pl-10 w-full"
                />
              </div>
              <div className="flex items-center gap-2">
                <Filter className="w-5 h-5 text-gray-400" />
                <div className="flex gap-1 flex-wrap">
                  {(
                    [
                      { key: 'all' as TypeFilter, label: '全部' },
                      { key: 'attendance' as TypeFilter, label: '出勤' },
                      { key: 'leave' as TypeFilter, label: '请假' },
                      { key: 'enrollment' as TypeFilter, label: '课时' },
                    ]
                  ).map((t) => (
                    <button
                      key={t.key}
                      onClick={() => {
                        setTypeFilter(t.key);
                        if (t.key !== 'attendance') setStatusFilter('all');
                      }}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200',
                        typeFilter === t.key
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {typeFilter === 'attendance' && (
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
                <span className="text-sm text-gray-500">状态：</span>
                <div className="flex gap-1">
                  {(['all', 'present', 'absent', 'leave'] as StatusFilter[]).map((status) => (
                    <button
                      key={status}
                      onClick={() => setStatusFilter(status)}
                      className={cn(
                        'px-3 py-1 rounded-md text-xs font-medium transition-all duration-200',
                        statusFilter === status
                          ? 'bg-primary-100 text-primary-700'
                          : 'bg-gray-50 text-gray-600 hover:bg-gray-100'
                      )}
                    >
                      {status === 'all' ? '全部' : attendanceStatusConfig[status].label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="card overflow-hidden animate-slide-up" style={{ animationDelay: '0.3s' }}>
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary-500" />
                记录明细
              </h2>
            </div>
            <div className="divide-y divide-gray-100">
              {unifiedRecords.length > 0 ? (
                unifiedRecords.map((record, index) => (
                  <div
                    key={record.id}
                    className="p-4 hover:bg-gray-50 transition-colors"
                    style={{ animation: `slideIn 0.3s ease-out ${index * 0.03}s both` }}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div
                          className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0',
                            record.type === 'attendance' && record.status === 'present' && 'bg-success-100',
                            record.type === 'attendance' && record.status === 'absent' && 'bg-danger-100',
                            record.type === 'attendance' && record.status === 'leave' && 'bg-amber-100',
                            record.type === 'leave' && 'bg-primary-100',
                            record.type === 'enrollment' && 'bg-accent-100'
                          )}
                        >
                          {record.type === 'attendance' && record.status && (
                            (() => {
                              const Icon = attendanceStatusConfig[record.status].icon;
                              return (
                                <Icon
                                  className={cn(
                                    'w-5 h-5',
                                    record.status === 'present' && 'text-success-600',
                                    record.status === 'absent' && 'text-danger-600',
                                    record.status === 'leave' && 'text-amber-600'
                                  )}
                                />
                              );
                            })()
                          )}
                          {record.type === 'leave' && <AlertCircle className="w-5 h-5 text-primary-600" />}
                          {record.type === 'enrollment' && <BookOpen className="w-5 h-5 text-accent-600" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-gray-800 truncate">{record.courseName}</p>
                            {record.type === 'attendance' && record.status && (
                              <span className={cn('badge text-xs', attendanceStatusConfig[record.status].className)}>
                                {attendanceStatusConfig[record.status].label}
                              </span>
                            )}
                            {record.type === 'leave' && record.leaveStatus && (
                              <span className={cn('badge text-xs', leaveStatusConfig[record.leaveStatus].className)}>
                                请假·{leaveStatusConfig[record.leaveStatus].label}
                              </span>
                            )}
                            {record.type === 'enrollment' && (
                              <span className="badge badge-accent text-xs">报读课程</span>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 truncate">
                            {myStudents.length > 1 && (
                              <span className="inline-flex items-center gap-1 mr-2">
                                <User className="w-3 h-3" />
                                {record.studentName}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="w-3 h-3" />
                              {record.className}
                            </span>
                          </p>
                          {record.type === 'leave' && record.leaveReason && (
                            <p className="text-xs text-gray-400 mt-1">原因：{record.leaveReason}</p>
                          )}
                          {record.type === 'enrollment' && (
                            <p className="text-xs text-gray-500 mt-1">
                              总 {record.hoursTotal} 课时 · 已用 {record.hoursUsed} · 剩余 {record.hoursRemaining}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="text-sm text-gray-600 flex items-center gap-1 justify-end">
                          <Calendar className="w-4 h-4" />
                          {formatDate(record.date)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Calendar className="w-8 h-8 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-700 mb-2">暂无记录</h3>
                  <p className="text-gray-500">还没有找到符合筛选条件的记录</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function matchKeyword(item: { courseName?: string; className?: string; studentName?: string; date?: string; leaveDate?: string; enrollDate?: string; reason?: string }, keyword: string): boolean {
  const k = keyword.toLowerCase();
  const dateStr = item.date || item.leaveDate || item.enrollDate || '';
  return (
    (item.courseName || '').toLowerCase().includes(k) ||
    (item.className || '').toLowerCase().includes(k) ||
    (item.studentName || '').toLowerCase().includes(k) ||
    (item.reason || '').toLowerCase().includes(k) ||
    dateStr.includes(k)
  );
}
