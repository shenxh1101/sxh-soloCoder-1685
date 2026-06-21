import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, CheckCircle, XCircle, AlertCircle, Send } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDataStore } from '@/store/dataStore';
import { formatDate } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Student, Enrollment, Attendance, Leave, Class } from '@/mock/types';

interface EnrollmentWithDetails extends Enrollment {
  courseName: string;
  className: string;
  nextClassTime: string;
  studentName: string;
}

interface AttendanceWithDetails extends Attendance {
  courseName: string;
  className: string;
  studentName: string;
}

interface LeaveWithDetails extends Leave {
  courseName: string;
  className: string;
  studentName: string;
}

interface CircularProgressProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
}

function CircularProgress({ percentage, size = 120, strokeWidth = 8 }: CircularProgressProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#E5E7EB"
        strokeWidth={strokeWidth}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="url(#gradient)"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        className="transition-all duration-1000 ease-out"
      />
      <defs>
        <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>
    </svg>
  );
}

function getNextClassTime(classData: Class): string {
  const now = new Date();
  const currentWeekday = now.getDay();
  const daysUntilNext = (classData.weekday - currentWeekday + 7) % 7;
  const nextDate = new Date(now);
  nextDate.setDate(now.getDate() + (daysUntilNext === 0 ? 7 : daysUntilNext));
  const dateStr = nextDate.toISOString().split('T')[0];
  return `${dateStr} ${classData.startTime}`;
}

const attendanceStatusConfig = {
  present: { label: '出勤', className: 'badge-success', icon: CheckCircle },
  absent: { label: '缺勤', className: 'badge-danger', icon: XCircle },
  leave: { label: '请假', className: 'badge-warning', icon: AlertCircle },
};

const leaveStatusConfig = {
  pending: { label: '待审批', className: 'badge-warning' },
  approved: { label: '已通过', className: 'badge-success' },
  rejected: { label: '已拒绝', className: 'badge-danger' },
};

export default function ParentDashboard() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.currentUser);
  const { students, enrollments, classes, courses, attendances, leaves } = useDataStore();

  const [myStudents, setMyStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('all');
  const [myEnrollments, setMyEnrollments] = useState<EnrollmentWithDetails[]>([]);
  const [myAttendances, setMyAttendances] = useState<AttendanceWithDetails[]>([]);
  const [myLeaves, setMyLeaves] = useState<LeaveWithDetails[]>([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'parent') return;

    const foundStudents = students.filter((s) => s.parentPhone === currentUser.phone);
    setMyStudents(foundStudents);

    if (foundStudents.length > 0 && selectedStudentId === 'all' && myStudents.length === 0) {
      setSelectedStudentId(foundStudents[0].id);
    }
  }, [currentUser, students]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'parent' || myStudents.length === 0) return;

    const studentIds = selectedStudentId === 'all'
      ? myStudents.map((s) => s.id)
      : [selectedStudentId];

    const studentEnrollments = enrollments
      .filter((e) => studentIds.includes(e.studentId) && e.status === 'active')
      .map((e) => {
        const classData = classes.find((c) => c.id === e.classId);
        const course = courses.find((c) => c.id === classData?.courseId);
        const student = students.find((s) => s.id === e.studentId);
        return {
          ...e,
          courseName: course?.name || '',
          className: classData?.name || '',
          nextClassTime: classData ? getNextClassTime(classData) : '',
          studentName: student?.name || '',
        };
      });
    setMyEnrollments(studentEnrollments);

    const studentAttendances = attendances
      .filter((a) => studentIds.includes(a.studentId))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 5)
      .map((a) => {
        const classData = classes.find((c) => c.id === a.classId);
        const course = courses.find((c) => c.id === classData?.courseId);
        const student = students.find((s) => s.id === a.studentId);
        return {
          ...a,
          courseName: course?.name || '',
          className: classData?.name || '',
          studentName: student?.name || '',
        };
      });
    setMyAttendances(studentAttendances);

    const studentLeaves = leaves
      .filter((l) => studentIds.includes(l.studentId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 3)
      .map((l) => {
        const classData = classes.find((c) => c.id === l.classId);
        const course = courses.find((c) => c.id === classData?.courseId);
        const student = students.find((s) => s.id === l.studentId);
        return {
          ...l,
          courseName: course?.name || '',
          className: classData?.name || '',
          studentName: student?.name || '',
        };
      });
    setMyLeaves(studentLeaves);
  }, [currentUser, selectedStudentId, myStudents, students, enrollments, classes, courses, attendances, leaves]);

  const currentStudent = selectedStudentId === 'all'
    ? null
    : myStudents.find((s) => s.id === selectedStudentId) || null;

  const totalHours = myEnrollments.reduce((sum, e) => sum + e.totalHours, 0);
  const usedHours = myEnrollments.reduce((sum, e) => sum + e.usedHours, 0);
  const remainingHours = myEnrollments.reduce((sum, e) => sum + e.remainingHours, 0);
  const progressPercentage = totalHours > 0 ? Math.round((usedHours / totalHours) * 100) : 0;

  if (!currentUser || currentUser.role !== 'parent') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">请先以家长身份登录</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-primary-50/30 to-accent-50/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div
          className={cn(
            'transition-all duration-700 ease-out',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
          )}
        >
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
              <div>
                <h1 className="text-3xl font-display font-bold gradient-text mb-2">
                  家长中心
                </h1>
                <p className="text-gray-600">
                  欢迎回来，{currentUser.name}！
                </p>
              </div>
              <button
                onClick={() => navigate('/parent/leave')}
                className="btn-accent px-6 py-3 animate-slide-up"
                style={{ animationDelay: '0.1s' }}
              >
                <Send className="w-5 h-5" />
                发起请假
              </button>
            </div>

            {myStudents.length > 1 && (
              <div className="flex flex-wrap gap-2 animate-slide-up" style={{ animationDelay: '0.15s' }}>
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
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="card p-6 lg:col-span-1 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <h2 className="text-lg font-semibold text-gray-800 mb-6">课时概览</h2>
              <div className="flex flex-col items-center">
                <div className="relative mb-6">
                  <CircularProgress percentage={progressPercentage} size={140} strokeWidth={10} />
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold gradient-text">{progressPercentage}%</span>
                    <span className="text-sm text-gray-500">总进度</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 w-full">
                  <div className="text-center">
                    <p className="text-2xl font-bold text-gray-800">{totalHours}</p>
                    <p className="text-xs text-gray-500">总课时</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-primary-600">{usedHours}</p>
                    <p className="text-xs text-gray-500">已用课时</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold text-success-600">{remainingHours}</p>
                    <p className="text-xs text-gray-500">剩余课时</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="card p-6 lg:col-span-2 animate-slide-up" style={{ animationDelay: '0.3s' }}>
              <h2 className="text-lg font-semibold text-gray-800 mb-6">报读课程</h2>
              {myEnrollments.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>暂无报读课程</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {myEnrollments.map((enrollment, index) => (
                    <div
                      key={enrollment.id}
                      className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-white rounded-xl border border-gray-100 hover:shadow-md transition-all duration-300"
                      style={{ animationDelay: `${0.4 + index * 0.1}s` }}
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-accent-400 flex items-center justify-center text-white font-bold text-lg">
                          {enrollment.courseName.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-semibold text-gray-800">{enrollment.courseName}</h3>
                          <p className="text-sm text-gray-500">
                            {selectedStudentId === 'all' && enrollment.studentName && `${enrollment.studentName} · `}
                            {enrollment.className}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm text-gray-500">剩余课时</p>
                          <p className="text-lg font-bold text-success-600">{enrollment.remainingHours} 节</p>
                        </div>
                        <div className="text-right hidden sm:block">
                          <p className="text-sm text-gray-500">下次上课</p>
                          <p className="text-sm font-medium text-gray-700 flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {formatDate(enrollment.nextClassTime.split(' ')[0])} {enrollment.nextClassTime.split(' ')[1]}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.5s' }}>
              <h2 className="text-lg font-semibold text-gray-800 mb-6">最近出勤记录</h2>
              {myAttendances.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <CheckCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>暂无出勤记录</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myAttendances.map((attendance, index) => {
                    const statusConfig = attendanceStatusConfig[attendance.status];
                    const StatusIcon = statusConfig.icon;
                    return (
                      <div
                        key={attendance.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                        style={{ animationDelay: `${0.6 + index * 0.1}s` }}
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            'w-10 h-10 rounded-lg flex items-center justify-center',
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
                              {selectedStudentId === 'all' && attendance.studentName && `${attendance.studentName} · `}
                              {attendance.className}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm text-gray-600 flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            {formatDate(attendance.date)}
                          </p>
                          <span className={cn('badge mt-1', statusConfig.className)}>
                            {statusConfig.label}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.6s' }}>
              <h2 className="text-lg font-semibold text-gray-800 mb-6">最近请假记录</h2>
              {myLeaves.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>暂无请假记录</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {myLeaves.map((leave, index) => {
                    const statusConfig = leaveStatusConfig[leave.status];
                    return (
                      <div
                        key={leave.id}
                        className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                        style={{ animationDelay: `${0.7 + index * 0.1}s` }}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <p className="font-medium text-gray-800">{leave.courseName}</p>
                            <p className="text-sm text-gray-500">
                              {selectedStudentId === 'all' && leave.studentName && `${leave.studentName} · `}
                              {leave.className}
                            </p>
                          </div>
                          <span className={cn('badge', statusConfig.className)}>
                            {statusConfig.label}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-sm text-gray-600 flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            请假日期：{formatDate(leave.leaveDate)}
                          </p>
                        </div>
                        <p className="text-sm text-gray-500 mt-2 line-clamp-1">
                          原因：{leave.reason}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
