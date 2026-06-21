import { useMemo, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserPlus,
  RefreshCw,
  ChartBar,
  Calendar,
  BookOpen,
  FileText,
  TrendingUp,
  TrendingDown,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';
import { useAuthStore } from '@/store/authStore';
import { useDataStore } from '@/store/dataStore';
import { getMonthRange, isDateInRange, formatDate } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Attendance, Student, Course, Class } from '@/mock/types';

interface AttendanceTrendItem {
  date: string;
  rate: number;
  count: number;
}

interface CourseAttendanceItem {
  name: string;
  rate: number;
  present: number;
  total: number;
}

interface RecentAttendanceItem {
  id: string;
  studentName: string;
  studentAvatar: string;
  courseName: string;
  className: string;
  date: string;
  status: 'present' | 'absent' | 'leave';
}

interface LoadingState {
  stats: boolean;
  charts: boolean;
  records: boolean;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.currentUser);
  const students = useDataStore((state) => state.students);
  const enrollments = useDataStore((state) => state.enrollments);
  const attendances = useDataStore((state) => state.attendances);
  const courses = useDataStore((state) => state.courses);
  const classes = useDataStore((state) => state.classes);

  const [loading, setLoading] = useState<LoadingState>({
    stats: true,
    charts: true,
    records: true,
  });

  useEffect(() => {
    const timers = [
      setTimeout(() => setLoading((prev) => ({ ...prev, stats: false })), 300),
      setTimeout(() => setLoading((prev) => ({ ...prev, charts: false })), 500),
      setTimeout(() => setLoading((prev) => ({ ...prev, records: false })), 700),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const stats = useMemo(() => {
    const { start: currentMonthStart, end: currentMonthEnd } = getMonthRange();
    const now = new Date();
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      .toISOString()
      .split('T')[0];
    const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
      .toISOString()
      .split('T')[0];

    const totalStudents = students.length;

    const studentFirstEnrollDate = new Map<string, string>();
    enrollments.forEach((e) => {
      const existing = studentFirstEnrollDate.get(e.studentId);
      if (!existing || e.enrollDate < existing) {
        studentFirstEnrollDate.set(e.studentId, e.enrollDate);
      }
    });

    const currentMonthNewStudents = new Set<string>();
    const currentMonthRenewalStudents = new Set<string>();
    enrollments
      .filter((e) => isDateInRange(e.enrollDate, currentMonthStart, currentMonthEnd))
      .forEach((e) => {
        const firstDate = studentFirstEnrollDate.get(e.studentId);
        if (firstDate && isDateInRange(firstDate, currentMonthStart, currentMonthEnd)) {
          currentMonthNewStudents.add(e.studentId);
        } else {
          currentMonthRenewalStudents.add(e.studentId);
        }
      });

    const lastMonthNewStudents = new Set<string>();
    enrollments
      .filter((e) => isDateInRange(e.enrollDate, lastMonthStart, lastMonthEnd))
      .forEach((e) => {
        const firstDate = studentFirstEnrollDate.get(e.studentId);
        if (firstDate && isDateInRange(firstDate, lastMonthStart, lastMonthEnd)) {
          lastMonthNewStudents.add(e.studentId);
        }
      });

    const currentMonthNew = currentMonthNewStudents.size;
    const lastMonthNew = lastMonthNewStudents.size;

    const momChange =
      lastMonthNew > 0
        ? Math.round(((currentMonthNew - lastMonthNew) / lastMonthNew) * 100)
        : currentMonthNew > 0
        ? 100
        : 0;

    const renewalCount = currentMonthRenewalStudents.size;

    const present = attendances.filter((a) => a.status === 'present').length;
    const absent = attendances.filter((a) => a.status === 'absent').length;
    const leave = attendances.filter((a) => a.status === 'leave').length;
    const total = present + absent + leave;
    const attendanceRate = total > 0 ? Math.round((present / total) * 100) : 0;

    return {
      totalStudents,
      currentMonthNew,
      renewalCount,
      attendanceRate,
      momChange,
      present,
      absent,
      leave,
    };
  }, [students, enrollments, attendances]);

  const attendanceTrend = useMemo((): AttendanceTrendItem[] => {
    const result: AttendanceTrendItem[] = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const dayStr = `${date.getMonth() + 1}/${date.getDate()}`;

      const dayAttendances = attendances.filter((a) => a.date === dateStr);
      const dayPresent = dayAttendances.filter(
        (a) => a.status === 'present'
      ).length;
      const dayTotal = dayAttendances.length;
      const dayRate = dayTotal > 0 ? Math.round((dayPresent / dayTotal) * 100) : 0;

      result.push({
        date: dayStr,
        rate: dayRate,
        count: dayPresent,
      });
    }

    return result;
  }, [attendances]);

  const courseAttendance = useMemo((): CourseAttendanceItem[] => {
    return courses.map((course) => {
      const courseClasses = classes.filter((c) => c.courseId === course.id);
      const courseClassIds = courseClasses.map((c) => c.id);
      const courseAttendances = attendances.filter((a) =>
        courseClassIds.includes(a.classId)
      );
      const coursePresent = courseAttendances.filter(
        (a) => a.status === 'present'
      ).length;
      const courseTotal = courseAttendances.length;
      const courseRate =
        courseTotal > 0 ? Math.round((coursePresent / courseTotal) * 100) : 0;

      return {
        name: course.name,
        rate: courseRate,
        present: coursePresent,
        total: courseTotal,
      };
    });
  }, [courses, classes, attendances]);

  const recentAttendances = useMemo((): RecentAttendanceItem[] => {
    const getStudentById = (id: string): Student | undefined =>
      students.find((s) => s.id === id);
    const getClassById = (id: string): Class | undefined =>
      classes.find((c) => c.id === id);
    const getCourseById = (id: string): Course | undefined =>
      courses.find((c) => c.id === id);

    return [...attendances]
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime() ||
          b.startTime.localeCompare(a.startTime)
      )
      .slice(0, 10)
      .map((a: Attendance) => {
        const student = getStudentById(a.studentId);
        const classData = getClassById(a.classId);
        const course = classData ? getCourseById(classData.courseId) : undefined;

        return {
          id: a.id,
          studentName: student?.name || '未知学员',
          studentAvatar: student?.avatar || '👤',
          courseName: course?.name || '未知课程',
          className: classData?.name || '未知班级',
          date: a.date,
          status: a.status,
        };
      });
  }, [attendances, students, classes, courses]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return '早上好';
    if (hour < 18) return '下午好';
    return '晚上好';
  };

  const getStatusBadge = (status: 'present' | 'absent' | 'leave') => {
    switch (status) {
      case 'present':
        return {
          text: '出勤',
          className: 'badge-success',
          icon: CheckCircle,
        };
      case 'absent':
        return {
          text: '缺勤',
          className: 'badge-danger',
          icon: XCircle,
        };
      case 'leave':
        return {
          text: '请假',
          className: 'badge-warning',
          icon: Clock,
        };
    }
  };

  const SkeletonCard = () => (
    <div className="card p-6 animate-pulse">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-gray-200 rounded-xl" />
        <div className="flex-1">
          <div className="h-6 bg-gray-200 rounded w-1/3 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-1/2" />
        </div>
      </div>
    </div>
  );

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">请先登录</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="animate-fade-in">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            {getGreeting()}，{currentUser.name} 👋
          </h1>
          <p className="text-gray-500">
            欢迎回来，这是您的管理仪表盘概览。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading.stats ? (
            Array.from({ length: 4 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))
          ) : (
            <>
              <div
                className="p-6 rounded-2xl bg-gradient-to-br from-primary-500 via-primary-600 to-primary-700 text-white shadow-lg shadow-primary-500/30 animate-slide-up hover:shadow-xl hover:shadow-primary-500/40 transition-all duration-300 hover:-translate-y-1"
                style={{ animationDelay: '0.1s' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <Users className="w-6 h-6" />
                  </div>
                  <div
                    className={cn(
                      'flex items-center gap-1 text-sm font-medium px-2 py-1 rounded-full',
                      stats.momChange >= 0
                        ? 'bg-green-400/30 text-green-100'
                        : 'bg-red-400/30 text-red-100'
                    )}
                  >
                    {stats.momChange >= 0 ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : (
                      <TrendingDown className="w-3 h-3" />
                    )}
                    {Math.abs(stats.momChange)}%
                  </div>
                </div>
                <p className="text-3xl font-bold mb-1">{stats.totalStudents}</p>
                <p className="text-white/80 text-sm">总学员数</p>
                <p className="text-white/60 text-xs mt-2">
                  环比上月 {stats.momChange >= 0 ? '增长' : '下降'}{' '}
                  {Math.abs(stats.momChange)}%
                </p>
              </div>

              <div
                className="p-6 rounded-2xl bg-gradient-to-br from-accent-500 via-accent-600 to-accent-700 text-white shadow-lg shadow-accent-500/30 animate-slide-up hover:shadow-xl hover:shadow-accent-500/40 transition-all duration-300 hover:-translate-y-1"
                style={{ animationDelay: '0.2s' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <UserPlus className="w-6 h-6" />
                  </div>
                </div>
                <p className="text-3xl font-bold mb-1">{stats.currentMonthNew}</p>
                <p className="text-white/80 text-sm">当月新报</p>
                <p className="text-white/60 text-xs mt-2">本月新增报名学员</p>
              </div>

              <div
                className="p-6 rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-500/30 animate-slide-up hover:shadow-xl hover:shadow-emerald-500/40 transition-all duration-300 hover:-translate-y-1"
                style={{ animationDelay: '0.3s' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <RefreshCw className="w-6 h-6" />
                  </div>
                </div>
                <p className="text-3xl font-bold mb-1">{stats.renewalCount}</p>
                <p className="text-white/80 text-sm">当月续费</p>
                <p className="text-white/60 text-xs mt-2">多课程报名学员数</p>
              </div>

              <div
                className="p-6 rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 animate-slide-up hover:shadow-xl hover:shadow-blue-500/40 transition-all duration-300 hover:-translate-y-1"
                style={{ animationDelay: '0.4s' }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm">
                    <ChartBar className="w-6 h-6" />
                  </div>
                </div>
                <p className="text-3xl font-bold mb-1">{stats.attendanceRate}%</p>
                <p className="text-white/80 text-sm">总出勤率</p>
                <p className="text-white/60 text-xs mt-2">
                  出勤 {stats.present} / 总 {stats.present + stats.absent + stats.leave}
                </p>
              </div>
            </>
          )}
        </div>

        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-slide-up"
          style={{ animationDelay: '0.5s' }}
        >
          <button
            onClick={() => navigate('/admin/students')}
            className="card-hover p-5 flex items-center gap-4 text-left group"
          >
            <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center group-hover:bg-primary-200 transition-colors">
              <Users className="w-6 h-6 text-primary-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 group-hover:text-primary-600 transition-colors">
                学员管理
              </h3>
              <p className="text-sm text-gray-500">管理学员信息和报名</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/admin/courses')}
            className="card-hover p-5 flex items-center gap-4 text-left group"
          >
            <div className="w-12 h-12 bg-accent-100 rounded-xl flex items-center justify-center group-hover:bg-accent-200 transition-colors">
              <BookOpen className="w-6 h-6 text-accent-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 group-hover:text-accent-600 transition-colors">
                课程管理
              </h3>
              <p className="text-sm text-gray-500">管理课程和班级设置</p>
            </div>
          </button>

          <button
            onClick={() => navigate('/admin/reports')}
            className="card-hover p-5 flex items-center gap-4 text-left group"
          >
            <div className="w-12 h-12 bg-success-100 rounded-xl flex items-center justify-center group-hover:bg-success-200 transition-colors">
              <FileText className="w-6 h-6 text-success-600" />
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 group-hover:text-success-600 transition-colors">
                报表导出
              </h3>
              <p className="text-sm text-gray-500">导出考勤和数据报表</p>
            </div>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {loading.charts ? (
            <>
              <div className="card p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-4" />
                <div className="h-64 bg-gray-100 rounded-xl" />
              </div>
              <div className="card p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-1/3 mb-4" />
                <div className="h-64 bg-gray-100 rounded-xl" />
              </div>
            </>
          ) : (
            <>
              <div
                className="card p-6 animate-slide-up"
                style={{ animationDelay: '0.6s' }}
              >
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-primary-500" />
                  近期考勤趋势
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={attendanceTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #E5E7EB',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                        }}
                        formatter={(value: number) => [`${value}%`, '出勤率']}
                      />
                      <Line
                        type="monotone"
                        dataKey="rate"
                        stroke="#0EA5E9"
                        strokeWidth={3}
                        dot={{
                          fill: '#0EA5E9',
                          strokeWidth: 2,
                          r: 4,
                        }}
                        activeDot={{
                          r: 6,
                          fill: '#0284C7',
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-gray-500 text-center mt-4">
                  最近7天出勤率变化趋势
                </p>
              </div>

              <div
                className="card p-6 animate-slide-up"
                style={{ animationDelay: '0.7s' }}
              >
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <ChartBar className="w-5 h-5 text-accent-500" />
                  各课程出勤率
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={courseAttendance}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                        interval={0}
                        angle={-20}
                        textAnchor="end"
                        height={60}
                      />
                      <YAxis
                        domain={[0, 100]}
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                        tickFormatter={(value) => `${value}%`}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #E5E7EB',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                        }}
                        formatter={(value: number, name: string) => {
                          const item = courseAttendance.find(
                            (c) => c.rate === value
                          );
                          return [
                            `${value}% (${item?.present}/${item?.total})`,
                            '出勤率',
                          ];
                        }}
                      />
                      <Bar
                        dataKey="rate"
                        fill="#F97316"
                        radius={[4, 4, 0, 0]}
                        barSize={40}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <p className="text-xs text-gray-500 text-center mt-4">
                  各课程累计出勤率统计
                </p>
              </div>
            </>
          )}
        </div>

        <div
          className="card animate-slide-up"
          style={{ animationDelay: '0.8s' }}
        >
          <div className="p-6 border-b border-gray-100">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-500" />
              最近考勤记录
            </h2>
          </div>
          {loading.records ? (
            <div className="p-6 space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 animate-pulse"
                >
                  <div className="w-10 h-10 bg-gray-200 rounded-full" />
                  <div className="flex-1">
                    <div className="h-4 bg-gray-200 rounded w-1/4 mb-2" />
                    <div className="h-3 bg-gray-200 rounded w-1/3" />
                  </div>
                  <div className="h-6 bg-gray-200 rounded w-16" />
                </div>
              ))}
            </div>
          ) : recentAttendances.length > 0 ? (
            <div className="divide-y divide-gray-50">
              {recentAttendances.map((record, index) => {
                const statusConfig = getStatusBadge(record.status);
                const StatusIcon = statusConfig.icon;
                return (
                  <div
                    key={record.id}
                    className="p-4 flex items-center gap-4 hover:bg-gray-50 transition-colors"
                    style={{
                      animation: `slideIn 0.3s ease-out ${index * 0.05}s both`,
                    }}
                  >
                    <div className="text-2xl">{record.studentAvatar}</div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-800 truncate">
                        {record.studentName}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {record.courseName} · {record.className}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">
                        {formatDate(record.date)}
                      </p>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium mt-1',
                          statusConfig.className
                        )}
                      >
                        <StatusIcon className="w-3 h-3" />
                        {statusConfig.text}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-gray-400" />
              </div>
              <p className="text-gray-500">暂无考勤记录</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
