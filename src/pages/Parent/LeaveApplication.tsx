import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Clock, CheckCircle, XCircle, AlertCircle, Send, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDataStore } from '@/store/dataStore';
import { formatDate, getCurrentDate } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Leave, Student } from '@/mock/types';

interface EnrollmentOption {
  value: string;
  label: string;
  courseName: string;
  className: string;
  classId: string;
  studentId: string;
}

interface LeaveWithDetails extends Leave {
  courseName: string;
  className: string;
  studentName: string;
}

const leaveStatusConfig = {
  pending: { label: '待审批', className: 'badge-warning', icon: AlertCircle },
  approved: { label: '已通过', className: 'badge-success', icon: CheckCircle },
  rejected: { label: '已拒绝', className: 'badge-danger', icon: XCircle },
};

export default function LeaveApplication() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.currentUser);
  const { students, enrollments, classes, courses, leaves, addLeave } = useDataStore();

  const [myStudents, setMyStudents] = useState<Student[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [myLeaves, setMyLeaves] = useState<LeaveWithDetails[]>([]);
  const [enrollmentOptions, setEnrollmentOptions] = useState<EnrollmentOption[]>([]);
  const [selectedEnrollment, setSelectedEnrollment] = useState<string>('');
  const [leaveDate, setLeaveDate] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'parent') return;

    const foundStudents = students.filter((s) => s.parentPhone === currentUser.phone);
    setMyStudents(foundStudents);

    if (foundStudents.length > 0 && !selectedStudentId) {
      setSelectedStudentId(foundStudents[0].id);
    }
  }, [currentUser, students]);

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'parent' || !selectedStudentId) return;

    const options: EnrollmentOption[] = enrollments
      .filter((e) => e.studentId === selectedStudentId && e.status === 'active')
      .map((e) => {
        const classData = classes.find((c) => c.id === e.classId);
        const course = courses.find((c) => c.id === classData?.courseId);
        return {
          value: e.id,
          label: `${course?.name || ''} - ${classData?.name || ''}`,
          courseName: course?.name || '',
          className: classData?.name || '',
          classId: e.classId,
          studentId: e.studentId,
        };
      });
    setEnrollmentOptions(options);
    setSelectedEnrollment('');

    const studentIds = myStudents.map((s) => s.id);
    const studentLeaves = leaves
      .filter((l) => studentIds.includes(l.studentId))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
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
  }, [currentUser, selectedStudentId, myStudents, students, enrollments, classes, courses, leaves]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedEnrollment) {
      return;
    }
    if (!leaveDate) {
      return;
    }
    if (!reason.trim()) {
      return;
    }

    const selectedOption = enrollmentOptions.find((o) => o.value === selectedEnrollment);
    if (!selectedOption) return;

    setIsSubmitting(true);

    await new Promise((resolve) => setTimeout(resolve, 800));

    addLeave({
      studentId: selectedOption.studentId,
      classId: selectedOption.classId,
      leaveDate: leaveDate,
      reason: reason.trim(),
    });

    setIsSubmitting(false);
    setShowSuccess(true);
    setSelectedEnrollment('');
    setLeaveDate('');
    setReason('');

    setTimeout(() => {
      setShowSuccess(false);
    }, 3000);
  };

  if (!currentUser || currentUser.role !== 'parent') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-gray-500">请先以家长身份登录</p>
      </div>
    );
  }

  const minDate = getCurrentDate();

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
            onClick={() => navigate('/parent')}
            className="flex items-center gap-2 text-gray-600 hover:text-primary-600 transition-colors mb-6 group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span>返回家长中心</span>
          </button>

          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold gradient-text mb-2">
              请假申请
            </h1>
            <p className="text-gray-600">
              为孩子申请课程请假，提交后系统将自动处理
            </p>
          </div>

          {showSuccess && (
            <div className="mb-6 bg-success-50 border border-success-200 rounded-2xl p-4 flex items-center gap-3 animate-slide-in">
              <div className="w-10 h-10 rounded-full bg-success-100 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 text-success-600" />
              </div>
              <div>
                <p className="font-medium text-success-800">请假申请提交成功！</p>
                <p className="text-sm text-success-600">系统已自动记录并扣除相应课时</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <h2 className="text-lg font-semibold text-gray-800 mb-6">填写请假信息</h2>
              <form onSubmit={handleSubmit} className="space-y-6">
                {myStudents.length > 1 && (
                  <div>
                    <label className="label">选择孩子</label>
                    <select
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="input"
                      required
                    >
                      {myStudents.map((student) => (
                        <option key={student.id} value={student.id}>
                          {student.avatar} {student.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="label">选择课程</label>
                  <select
                    value={selectedEnrollment}
                    onChange={(e) => setSelectedEnrollment(e.target.value)}
                    className="input"
                    required
                  >
                    <option value="">请选择要请假的课程</option>
                    {enrollmentOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  {enrollmentOptions.length === 0 && (
                    <p className="text-sm text-gray-500 mt-2">暂无可用课程</p>
                  )}
                </div>

                <div>
                  <label className="label">请假日期</label>
                  <div className="relative">
                    <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="date"
                      value={leaveDate}
                      onChange={(e) => setLeaveDate(e.target.value)}
                      min={minDate}
                      className="input pl-12"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label">请假原因</label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="请详细说明请假原因..."
                    rows={4}
                    className="input resize-none"
                    required
                  />
                </div>

                <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-amber-800">
                      <p className="font-medium mb-1">温馨提示</p>
                      <p className="text-amber-700">
                        请假申请提交后将自动扣除1课时，如有特殊情况请联系老师处理。
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting || enrollmentOptions.length === 0}
                  className={cn(
                    'w-full btn-primary py-3.5',
                    isSubmitting && 'opacity-70 cursor-not-allowed'
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      提交中...
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      提交请假申请
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
              <h2 className="text-lg font-semibold text-gray-800 mb-6">请假历史记录</h2>
              {myLeaves.length === 0 ? (
                <div className="text-center py-16 text-gray-500">
                  <Calendar className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <p className="text-lg font-medium text-gray-600 mb-1">暂无请假记录</p>
                  <p className="text-sm">您的孩子目前没有请假记录</p>
                </div>
              ) : (
                <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 scrollbar-hide">
                  {myLeaves.map((leave, index) => {
                    const statusConfig = leaveStatusConfig[leave.status];
                    const StatusIcon = statusConfig.icon;
                    return (
                      <div
                        key={leave.id}
                        className="p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                        style={{ animationDelay: `${0.3 + index * 0.1}s` }}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              'w-10 h-10 rounded-lg flex items-center justify-center',
                              leave.status === 'approved' && 'bg-success-100',
                              leave.status === 'pending' && 'bg-amber-100',
                              leave.status === 'rejected' && 'bg-danger-100'
                            )}>
                              <StatusIcon className={cn(
                                'w-5 h-5',
                                leave.status === 'approved' && 'text-success-600',
                                leave.status === 'pending' && 'text-amber-600',
                                leave.status === 'rejected' && 'text-danger-600'
                              )} />
                            </div>
                            <div>
                              <p className="font-medium text-gray-800">{leave.courseName}</p>
                              <p className="text-sm text-gray-500">
                                {myStudents.length > 1 && leave.studentName && `${leave.studentName} · `}
                                {leave.className}
                              </p>
                            </div>
                          </div>
                          <span className={cn('badge', statusConfig.className)}>
                            {statusConfig.label}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          <div>
                            <p className="text-xs text-gray-500 mb-1">请假日期</p>
                            <p className="text-sm font-medium text-gray-700 flex items-center gap-1">
                              <Calendar className="w-4 h-4 text-gray-400" />
                              {formatDate(leave.leaveDate)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 mb-1">申请时间</p>
                            <p className="text-sm font-medium text-gray-700 flex items-center gap-1">
                              <Clock className="w-4 h-4 text-gray-400" />
                              {formatDate(leave.createdAt)}
                            </p>
                          </div>
                        </div>
                        <div className="bg-white rounded-lg p-3">
                          <p className="text-xs text-gray-500 mb-1">请假原因</p>
                          <p className="text-sm text-gray-700">{leave.reason}</p>
                        </div>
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
