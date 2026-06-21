import { useMemo } from 'react';
import { ArrowLeft, User, Phone, Calendar, BookOpen, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { useDataStore } from '@/store/dataStore';
import { formatDate } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Enrollment, Attendance, Leave, Course, Class } from '@/mock/types';

interface EnrollmentWithDetails extends Enrollment {
  course: Course;
  class: Class;
}

interface AttendanceWithDetails extends Attendance {
  courseName: string;
  className: string;
}

interface LeaveWithDetails extends Leave {
  courseName: string;
  className: string;
}

const attendanceStatusConfig = {
  present: { label: '出勤', className: 'badge-success', icon: CheckCircle },
  absent: { label: '缺勤', className: 'badge-danger', icon: XCircle },
  leave: { label: '请假', className: 'badge-warning', icon: AlertCircle },
};

const leaveStatusConfig = {
  pending: { label: '待审批', className: 'badge-warning', icon: AlertCircle },
  approved: { label: '已通过', className: 'badge-success', icon: CheckCircle },
  rejected: { label: '已拒绝', className: 'badge-danger', icon: XCircle },
};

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

export default function StudentDetail() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { students, enrollments, courses, classes, attendances, leaves } = useDataStore();

  const student = students.find((s) => s.id === id);

  const studentEnrollments = useMemo((): EnrollmentWithDetails[] => {
    if (!student) return [];
    return enrollments
      .filter((e) => e.studentId === student.id)
      .map((e) => {
        const classData = classes.find((c) => c.id === e.classId)!;
        const course = courses.find((c) => c.id === classData.courseId)!;
        return {
          ...e,
          course,
          class: classData,
        };
      });
  }, [student, enrollments, classes, courses]);

  const studentAttendances = useMemo((): AttendanceWithDetails[] => {
    if (!student) return [];
    return attendances
      .filter((a) => a.studentId === student.id)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .map((a) => {
        const classData = classes.find((c) => c.id === a.classId);
        const course = courses.find((c) => c.id === classData?.courseId);
        return {
          ...a,
          courseName: course?.name || '',
          className: classData?.name || '',
        };
      });
  }, [student, attendances, classes, courses]);

  const studentLeaves = useMemo((): LeaveWithDetails[] => {
    if (!student) return [];
    return leaves
      .filter((l) => l.studentId === student.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .map((l) => {
        const classData = classes.find((c) => c.id === l.classId);
        const course = courses.find((c) => c.id === classData?.courseId);
        return {
          ...l,
          courseName: course?.name || '',
          className: classData?.name || '',
        };
      });
  }, [student, leaves, classes, courses]);

  const totalStats = useMemo(() => {
    const totalHours = studentEnrollments.reduce((sum, e) => sum + e.totalHours, 0);
    const usedHours = studentEnrollments.reduce((sum, e) => sum + e.usedHours, 0);
    const remainingHours = studentEnrollments.reduce((sum, e) => sum + e.remainingHours, 0);
    const presentCount = studentAttendances.filter((a) => a.status === 'present').length;
    const absentCount = studentAttendances.filter((a) => a.status === 'absent').length;
    const leaveCount = studentAttendances.filter((a) => a.status === 'leave').length;
    return { totalHours, usedHours, remainingHours, presentCount, absentCount, leaveCount };
  }, [studentEnrollments, studentAttendances]);

  if (!student) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">学员不存在</p>
          <button
            onClick={() => navigate('/admin/students')}
            className="mt-4 btn-primary"
          >
            返回列表
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <button
          onClick={() => navigate('/admin/students')}
          className="flex items-center gap-2 text-gray-600 hover:text-primary-600 transition-colors group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          <span>返回学员列表</span>
        </button>

        <div className="card p-6 animate-fade-in">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            <div className="w-24 h-24 bg-primary-100 rounded-2xl flex items-center justify-center text-5xl">
              {student.avatar}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h1 className="text-2xl font-bold text-gray-800">{student.name}</h1>
                <span className={cn(
                  'badge',
                  student.gender === '男' ? 'bg-primary-100 text-primary-600' : 'bg-accent-100 text-accent-600'
                )}>
                  {student.gender}
                </span>
                <span className="badge bg-gray-100 text-gray-600">
                  {calculateAge(student.birthDate)} 岁
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-primary-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">出生日期</p>
                    <p className="text-sm font-medium text-gray-700">{formatDate(student.birthDate)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-accent-50 rounded-lg flex items-center justify-center">
                    <Phone className="w-5 h-5 text-accent-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">联系电话</p>
                    <p className="text-sm font-medium text-gray-700">{student.phone}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-success-50 rounded-lg flex items-center justify-center">
                    <User className="w-5 h-5 text-success-500" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">家长</p>
                    <p className="text-sm font-medium text-gray-700">
                      {student.parentName} ({student.parentPhone})
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{totalStats.totalHours}</p>
                <p className="text-sm text-gray-500">总课时</p>
              </div>
            </div>
          </div>
          <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-accent-100 rounded-xl flex items-center justify-center">
                <Clock className="w-6 h-6 text-accent-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{totalStats.usedHours}</p>
                <p className="text-sm text-gray-500">已消耗</p>
              </div>
            </div>
          </div>
          <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-success-100 rounded-xl flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-success-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{totalStats.remainingHours}</p>
                <p className="text-sm text-gray-500">剩余课时</p>
              </div>
            </div>
          </div>
          <div className="card p-4 animate-slide-up" style={{ animationDelay: '0.4s' }}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-warning-100 rounded-xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{studentEnrollments.length}</p>
                <p className="text-sm text-gray-500">在学课程</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.5s' }}>
          <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-500" />
            报读课程
          </h2>
          {studentEnrollments.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>暂无报读课程</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-100">
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">课程名称</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">班级</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">报名日期</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">总课时</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">已消耗</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">剩余</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">状态</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-gray-500">进度</th>
                  </tr>
                </thead>
                <tbody>
                  {studentEnrollments.map((enrollment) => {
                    const progress = (enrollment.usedHours / enrollment.totalHours) * 100;
                    return (
                      <tr key={enrollment.id} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-4 px-4">
                          <p className="font-medium text-gray-800">{enrollment.course.name}</p>
                        </td>
                        <td className="py-4 px-4 text-gray-600">{enrollment.class.name}</td>
                        <td className="py-4 px-4 text-gray-600">{formatDate(enrollment.enrollDate)}</td>
                        <td className="py-4 px-4 text-gray-600">{enrollment.totalHours}</td>
                        <td className="py-4 px-4 text-accent-600 font-medium">{enrollment.usedHours}</td>
                        <td className="py-4 px-4 text-success-600 font-medium">{enrollment.remainingHours}</td>
                        <td className="py-4 px-4">
                          <span className={cn(
                            'badge',
                            enrollment.status === 'active' ? 'badge-success' :
                            enrollment.status === 'completed' ? 'badge-primary' : 'badge-warning'
                          )}>
                            {enrollment.status === 'active' ? '在读' :
                             enrollment.status === 'completed' ? '已完成' : '已休学'}
                          </span>
                        </td>
                        <td className="py-4 px-4 w-40">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary-500 rounded-full"
                                style={{ width: `${Math.min(progress, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-gray-500 w-12 text-right">
                              {Math.round(progress)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.6s' }}>
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-accent-500" />
              出勤记录
              <span className="ml-2 text-sm font-normal text-gray-500">
                共 {studentAttendances.length} 条
              </span>
            </h2>
            {studentAttendances.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>暂无出勤记录</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
                {studentAttendances.map((attendance) => {
                  const statusConfig = attendanceStatusConfig[attendance.status];
                  const StatusIcon = statusConfig.icon;
                  return (
                    <div key={attendance.id} className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium text-gray-800">{attendance.courseName}</p>
                          <p className="text-sm text-gray-500">{attendance.className}</p>
                        </div>
                        <span className={cn('badge', statusConfig.className)}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {statusConfig.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {formatDate(attendance.date)}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {attendance.startTime} - {attendance.endTime}
                        </span>
                      </div>
                      {attendance.notes && (
                        <p className="mt-2 text-sm text-gray-500 bg-white rounded-lg p-2">
                          备注：{attendance.notes}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.7s' }}>
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              请假记录
              <span className="ml-2 text-sm font-normal text-gray-500">
                共 {studentLeaves.length} 条
              </span>
            </h2>
            {studentLeaves.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <AlertCircle className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                <p>暂无请假记录</p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
                {studentLeaves.map((leave) => {
                  const statusConfig = leaveStatusConfig[leave.status];
                  const StatusIcon = statusConfig.icon;
                  return (
                    <div key={leave.id} className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-medium text-gray-800">{leave.courseName}</p>
                          <p className="text-sm text-gray-500">{leave.className}</p>
                        </div>
                        <span className={cn('badge', statusConfig.className)}>
                          <StatusIcon className="w-3 h-3 mr-1" />
                          {statusConfig.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 text-sm text-gray-500 mb-2">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          请假日期：{formatDate(leave.leaveDate)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 bg-white rounded-lg p-2">
                        <span className="text-gray-500">请假原因：</span>{leave.reason}
                      </p>
                      <p className="mt-2 text-xs text-gray-400">
                        申请时间：{formatDate(leave.createdAt)}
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
  );
}
