import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Play, Square, Users, Clock, CheckCircle, XCircle, Calendar, ArrowLeft } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDataStore } from '@/store/dataStore';
import { getWeekdayName } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Student, Enrollment, Attendance } from '@/mock/types';

type ClassStatus = 'not_started' | 'in_progress' | 'ended';
type AttendanceStatus = Attendance['status'];

interface StudentWithEnrollment extends Student {
  enrollment: Enrollment;
  attendanceStatus: AttendanceStatus;
}

const statusConfig: Record<AttendanceStatus, { label: string; icon: typeof CheckCircle; color: string; bgColor: string; borderColor: string }> = {
  present: {
    label: '出勤',
    icon: CheckCircle,
    color: 'text-success-600',
    bgColor: 'bg-success-50',
    borderColor: 'border-success-500',
  },
  absent: {
    label: '缺勤',
    icon: XCircle,
    color: 'text-danger-600',
    bgColor: 'bg-danger-50',
    borderColor: 'border-danger-500',
  },
  leave: {
    label: '请假',
    icon: Calendar,
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-500',
  },
};

const statusOrder: AttendanceStatus[] = ['present', 'absent', 'leave'];

export default function AttendancePanel() {
  const { classId } = useParams<{ classId: string }>();
  const navigate = useNavigate();
  
  const currentUser = useAuthStore((state) => state.currentUser);
  const classes = useDataStore((state) => state.classes);
  const courses = useDataStore((state) => state.courses);
  const students = useDataStore((state) => state.students);
  const enrollments = useDataStore((state) => state.enrollments);
  const submitAttendance = useDataStore((state) => state.submitAttendance);

  const [classStatus, setClassStatus] = useState<ClassStatus>('not_started');
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [studentStatuses, setStudentStatuses] = useState<Record<string, AttendanceStatus>>({});
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  const classData = useMemo(() => {
    if (!classId) return null;
    return classes.find((c) => c.id === classId);
  }, [classId, classes]);

  const course = useMemo(() => {
    if (!classData) return null;
    return courses.find((c) => c.id === classData.courseId);
  }, [classData, courses]);

  const classStudents = useMemo((): StudentWithEnrollment[] => {
    if (!classId) return [];
    
    const classEnrollments = enrollments.filter((e) => e.classId === classId && e.status === 'active');
    
    return classEnrollments.map((enrollment) => {
      const student = students.find((s) => s.id === enrollment.studentId)!;
      return {
        ...student,
        enrollment,
        attendanceStatus: studentStatuses[student.id] || 'present',
      };
    });
  }, [classId, enrollments, students, studentStatuses]);

  const attendanceStats = useMemo(() => {
    const stats = { present: 0, absent: 0, leave: 0 };
    Object.values(studentStatuses).forEach((status) => {
      stats[status]++;
    });
    return stats;
  }, [studentStatuses]);

  useEffect(() => {
    if (classStudents.length > 0 && Object.keys(studentStatuses).length === 0) {
      const initialStatuses: Record<string, AttendanceStatus> = {};
      classStudents.forEach((student) => {
        initialStatuses[student.id] = 'present';
      });
      setStudentStatuses(initialStatuses);
    }
  }, [classStudents, studentStatuses]);

  useEffect(() => {
    let interval: number | undefined;
    
    if (classStatus === 'in_progress' && startTime) {
      interval = window.setInterval(() => {
        const now = new Date();
        const elapsed = Math.floor((now.getTime() - startTime.getTime()) / 1000);
        setElapsedTime(elapsed);
      }, 1000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [classStatus, startTime]);

  const formatElapsedTime = (seconds: number): string => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleStartClass = () => {
    setClassStatus('in_progress');
    setStartTime(new Date());
    setElapsedTime(0);
  };

  const handleStatusChange = (studentId: string, status: AttendanceStatus) => {
    setStudentStatuses((prev) => ({
      ...prev,
      [studentId]: status,
    }));
    setSelectedStudent(studentId);
    setTimeout(() => setSelectedStudent(null), 300);
  };

  const cycleStatus = (studentId: string) => {
    const currentStatus = studentStatuses[studentId] || 'present';
    const currentIndex = statusOrder.indexOf(currentStatus);
    const nextIndex = (currentIndex + 1) % statusOrder.length;
    handleStatusChange(studentId, statusOrder[nextIndex]);
  };

  const handleEndClass = () => {
    if (!currentUser || !classId) return;
    
    const records = Object.entries(studentStatuses).map(([studentId, status]) => ({
      studentId,
      status,
    }));
    
    submitAttendance(classId, currentUser.id, records);
    setClassStatus('ended');
  };

  const getStatusBadge = (status: ClassStatus) => {
    const configs = {
      not_started: { text: '未开始', className: 'badge-primary' },
      in_progress: { text: '进行中', className: 'badge-success' },
      ended: { text: '已结束', className: 'badge-danger' },
    };
    return configs[status];
  };

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">请先登录</p>
      </div>
    );
  }

  if (!classData || !course) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">未找到该班级</p>
      </div>
    );
  }

  const statusBadge = getStatusBadge(classStatus);
  const progress = (classData.completedSessions / classData.totalSessions) * 100;

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-4 animate-fade-in">
          <button
            onClick={() => navigate('/teacher')}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 text-gray-600" />
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">考勤管理</h1>
            <p className="text-gray-500">{classData.name} - {course.name}</p>
          </div>
        </div>

        <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <h2 className="text-xl font-semibold text-gray-800">{classData.name}</h2>
                <span className={statusBadge.className}>{statusBadge.text}</span>
              </div>
              <p className="text-gray-500">{course.name}</p>
              <div className="flex flex-wrap gap-4 text-sm text-gray-600">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>{getWeekdayName(classData.weekday)} {classData.startTime} - {classData.endTime}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  <span>{classStudents.length} 名学员</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>{classData.completedSessions}/{classData.totalSessions} 课时</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-end gap-4">
              {classStatus === 'in_progress' && (
                <div className="text-center">
                  <p className="text-sm text-gray-500 mb-1">已上课时间</p>
                  <p className="text-3xl font-mono font-bold text-primary-600">
                    {formatElapsedTime(elapsedTime)}
                  </p>
                </div>
              )}
              
              {classStatus === 'not_started' && (
                <button
                  onClick={handleStartClass}
                  className="btn-accent px-8 py-3"
                >
                  <Play className="w-5 h-5" />
                  开始上课
                </button>
              )}
              
              {classStatus === 'in_progress' && (
                <button
                  onClick={handleEndClass}
                  className="btn-danger px-8 py-3"
                >
                  <Square className="w-5 h-5" />
                  结束上课
                </button>
              )}
              
              {classStatus === 'ended' && (
                <button
                  onClick={() => navigate('/teacher')}
                  className="btn-primary px-8 py-3"
                >
                  返回主页
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 pt-6 border-t border-gray-100">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-500">课程进度</span>
              <span className="font-medium text-gray-700">{Math.round(progress)}%</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary-500 rounded-full transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {classStatus !== 'not_started' && (
          <div className="animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-800">学员考勤</h3>
              <div className="flex gap-4 text-sm">
                <span className="text-success-600">出勤: {attendanceStats.present}</span>
                <span className="text-danger-600">缺勤: {attendanceStats.absent}</span>
                <span className="text-amber-600">请假: {attendanceStats.leave}</span>
              </div>
            </div>

            {classStatus === 'in_progress' && (
              <div className="mb-4 flex flex-wrap gap-3">
                {Object.entries(statusConfig).map(([status, config]) => (
                  <div 
                    key={status}
                    className={cn(
                      'flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm',
                      config.bgColor,
                      config.color
                    )}
                  >
                    <config.icon className="w-4 h-4" />
                    <span>{config.label}</span>
                    <span className="text-xs text-gray-500">(点击切换)</span>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {classStudents.map((student) => {
                const config = statusConfig[student.attendanceStatus];
                const StatusIcon = config.icon;
                const isSelected = selectedStudent === student.id;
                const isDisabled = classStatus === 'ended';

                return (
                  <div
                    key={student.id}
                    onClick={() => !isDisabled && cycleStatus(student.id)}
                    className={cn(
                      'card p-4 transition-all duration-300',
                      !isDisabled && 'cursor-pointer hover:shadow-md',
                      isSelected && 'scale-105 shadow-lg',
                      isSelected && config.borderColor && `border-2 ${config.borderColor}`,
                      isDisabled && 'opacity-75'
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        'w-14 h-14 rounded-full flex items-center justify-center text-2xl transition-all duration-300',
                        isSelected ? 'scale-110' : '',
                        config.bgColor
                      )}>
                        {student.avatar}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-gray-800 truncate">{student.name}</h4>
                        <p className="text-sm text-gray-500">
                          剩余 {student.enrollment.remainingHours} 课时
                        </p>
                      </div>
                      <div className={cn(
                        'flex flex-col items-center gap-1 transition-all duration-300',
                        isSelected ? 'scale-110' : ''
                      )}>
                        <StatusIcon className={cn('w-6 h-6', config.color)} />
                        <span className={cn('text-xs font-medium', config.color)}>
                          {config.label}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {classStatus === 'ended' && (
          <div className="card p-6 text-center animate-fade-in bg-success-50 border-success-200">
            <CheckCircle className="w-16 h-16 text-success-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-800 mb-2">考勤已提交</h3>
            <p className="text-gray-600">
              本次考勤共 {classStudents.length} 人，
              出勤 {attendanceStats.present} 人，
              缺勤 {attendanceStats.absent} 人，
              请假 {attendanceStats.leave} 人
            </p>
            <p className="text-sm text-gray-500 mt-2">
              出勤学员已自动扣除1课时，班级进度已更新
            </p>
          </div>
        )}

        {classStudents.length === 0 && (
          <div className="card p-12 text-center animate-fade-in">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">暂无学员</h3>
            <p className="text-gray-500">该班级还没有学员报名</p>
          </div>
        )}
      </div>
    </div>
  );
}
