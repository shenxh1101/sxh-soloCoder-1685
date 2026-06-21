import { useState, useMemo } from 'react';
import {
  BarChart3,
  Users,
  Calendar,
  Download,
  FileText,
  CheckCircle,
  XCircle,
  Clock,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import { useDataStore } from '@/store/dataStore';
import { exportToCSV, formatAttendanceStatus } from '@/utils/export';
import { formatDate, isDateInRange, getMonthRange } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Student, Course, Class, Enrollment, Attendance } from '@/mock/types';

type TabType = 'attendance' | 'teacher' | 'enrollment';

interface CourseAttendanceItem {
  name: string;
  rate: number;
  present: number;
  total: number;
}

interface AttendanceTrendItem {
  date: string;
  rate: number;
  count: number;
}

interface AttendanceDetailItem {
  id: string;
  date: string;
  studentName: string;
  courseName: string;
  className: string;
  status: 'present' | 'absent' | 'leave';
}

interface TeacherHourItem {
  name: string;
  hours: number;
  classNames: string[];
}

interface TeacherHourDetail {
  teacherName: string;
  className: string;
  date: string;
  startTime: string;
  endTime: string;
}

interface TeacherClassHourDetail {
  teacherName: string;
  className: string;
  totalHours: number;
}

interface EnrollmentTrendItem {
  month: string;
  newCount: number;
  renewalCount: number;
}

interface NewStudentDetail {
  id: string;
  studentName: string;
  courseName: string;
  className: string;
  enrollDate: string;
  isRenewal: boolean;
}

interface StudentHoursExport {
  学员姓名: string;
  课程名称: string;
  班级名称: string;
  总课时: number;
  已用课时: number;
  剩余课时: number;
  报名日期: string;
}

interface AttendanceExport {
  日期: string;
  学员姓名: string;
  课程名称: string;
  班级名称: string;
  出勤状态: string;
}

interface TeacherHourExport {
  月份: string;
  日期: string;
  教师姓名: string;
  班级名称: string;
  上课时间: string;
}

interface EnrollmentExport {
  月份: string;
  学员姓名: string;
  课程名称: string;
  班级名称: string;
  报名日期: string;
  报名类型: string;
}

const tabConfig = [
  { key: 'attendance' as TabType, label: '出勤率统计', icon: BarChart3 },
  { key: 'teacher' as TabType, label: '教师课时统计', icon: Users },
  { key: 'enrollment' as TabType, label: '招生统计', icon: FileText },
];

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('attendance');
  const [enrollmentDetailTab, setEnrollmentDetailTab] = useState<'all' | 'new' | 'renewal'>('all');

  const students = useDataStore((state) => state.students);
  const enrollments = useDataStore((state) => state.enrollments);
  const attendances = useDataStore((state) => state.attendances);
  const courses = useDataStore((state) => state.courses);
  const classes = useDataStore((state) => state.classes);
  const users = useDataStore((state) => state.users);

  const today = new Date();
  const defaultStartDate = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
  const defaultEndDate = today.toISOString().split('T')[0];
  const [dateRange, setDateRange] = useState({ start: defaultStartDate, end: defaultEndDate });

  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [teacherMonth, setTeacherMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const getStudentById = (id: string): Student | undefined => students.find((s) => s.id === id);
  const getClassById = (id: string): Class | undefined => classes.find((c) => c.id === id);
  const getCourseById = (id: string): Course | undefined => courses.find((c) => c.id === id);
  const getTeacherById = (id: string) => users.find((u) => u.id === id && u.role === 'teacher');

  const filteredAttendances = useMemo(() => {
    return attendances.filter((a) => isDateInRange(a.date, dateRange.start, dateRange.end));
  }, [attendances, dateRange]);

  const courseAttendanceData = useMemo((): CourseAttendanceItem[] => {
    return courses.map((course) => {
      const courseClasses = classes.filter((c) => c.courseId === course.id);
      const courseClassIds = courseClasses.map((c) => c.id);
      const courseAttendances = filteredAttendances.filter((a) =>
        courseClassIds.includes(a.classId)
      );
      const present = courseAttendances.filter((a) => a.status === 'present').length;
      const total = courseAttendances.length;
      const rate = total > 0 ? Math.round((present / total) * 100) : 0;

      return {
        name: course.name,
        rate,
        present,
        total,
      };
    });
  }, [courses, classes, filteredAttendances]);

  const attendanceTrendData = useMemo((): AttendanceTrendItem[] => {
    const result: AttendanceTrendItem[] = [];
    const today = new Date();

    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const dayStr = `${date.getMonth() + 1}/${date.getDate()}`;

      const dayAttendances = attendances.filter((a) => a.date === dateStr);
      const dayPresent = dayAttendances.filter((a) => a.status === 'present').length;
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

  const attendanceDetailData = useMemo((): AttendanceDetailItem[] => {
    return filteredAttendances.map((a: Attendance) => {
      const student = getStudentById(a.studentId);
      const classData = getClassById(a.classId);
      const course = classData ? getCourseById(classData.courseId) : undefined;

      return {
        id: a.id,
        date: a.date,
        studentName: student?.name || '未知学员',
        courseName: course?.name || '未知课程',
        className: classData?.name || '未知班级',
        status: a.status,
      };
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [filteredAttendances, students, classes, courses]);

  const teacherHourData = useMemo((): TeacherHourItem[] => {
    const [year, month] = teacherMonth.split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1).toISOString().split('T')[0];
    const monthEnd = new Date(year, month, 0).toISOString().split('T')[0];

    const monthAttendances = attendances.filter((a) =>
      isDateInRange(a.date, monthStart, monthEnd)
    );

    const sessionSet = new Set<string>();
    monthAttendances.forEach((a) => {
      const key = `${a.classId}-${a.date}-${a.startTime}-${a.endTime}`;
      sessionSet.add(key);
    });

    const teacherHours = new Map<string, { hours: number; classNames: Set<string> }>();

    sessionSet.forEach((key) => {
      const [classId, _date, _startTime, _endTime] = key.split('-');
      const classData = getClassById(classId);
      if (!classData) return;

      const teacherId = classData.teacherId;
      const existing = teacherHours.get(teacherId) || { hours: 0, classNames: new Set() };
      existing.hours += 1;
      existing.classNames.add(classData.name);
      teacherHours.set(teacherId, existing);
    });

    return Array.from(teacherHours.entries())
      .map(([teacherId, data]) => {
        const teacher = getTeacherById(teacherId);
        return {
          name: teacher?.name || '未知教师',
          hours: data.hours,
          classNames: Array.from(data.classNames),
        };
      })
      .sort((a, b) => b.hours - a.hours);
  }, [attendances, classes, users, teacherMonth]);

  const teacherHourSummaryData = useMemo((): TeacherClassHourDetail[] => {
    const [year, month] = teacherMonth.split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1).toISOString().split('T')[0];
    const monthEnd = new Date(year, month, 0).toISOString().split('T')[0];

    const monthAttendances = attendances.filter((a) =>
      isDateInRange(a.date, monthStart, monthEnd)
    );

    const sessionSet = new Set<string>();
    monthAttendances.forEach((a) => {
      const key = `${a.classId}-${a.date}-${a.startTime}-${a.endTime}`;
      sessionSet.add(key);
    });

    const classHours = new Map<string, number>();
    sessionSet.forEach((key) => {
      const [classId] = key.split('-');
      const existing = classHours.get(classId) || 0;
      classHours.set(classId, existing + 1);
    });

    return Array.from(classHours.entries())
      .map(([classId, hours]) => {
        const classData = getClassById(classId);
        const teacher = classData ? getTeacherById(classData.teacherId) : undefined;

        return {
          teacherName: teacher?.name || '未知教师',
          className: classData?.name || '未知班级',
          totalHours: hours,
        };
      })
      .sort((a, b) => b.totalHours - a.totalHours);
  }, [attendances, classes, users, teacherMonth]);

  const teacherHourDetailData = useMemo((): TeacherHourDetail[] => {
    const [year, month] = teacherMonth.split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1).toISOString().split('T')[0];
    const monthEnd = new Date(year, month, 0).toISOString().split('T')[0];

    const monthAttendances = attendances.filter((a) =>
      isDateInRange(a.date, monthStart, monthEnd)
    );

    const sessionMap = new Map<string, TeacherHourDetail>();
    monthAttendances.forEach((a) => {
      const key = `${a.classId}-${a.date}-${a.startTime}-${a.endTime}`;
      if (!sessionMap.has(key)) {
        const classData = getClassById(a.classId);
        const teacher = classData ? getTeacherById(classData.teacherId) : undefined;
        sessionMap.set(key, {
          teacherName: teacher?.name || '未知教师',
          className: classData?.name || '未知班级',
          date: a.date,
          startTime: a.startTime,
          endTime: a.endTime,
        });
      }
    });

    return Array.from(sessionMap.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [attendances, classes, users, teacherMonth]);

  const enrollmentTrendData = useMemo((): EnrollmentTrendItem[] => {
    const result: EnrollmentTrendItem[] = [];
    const today = new Date();

    const studentFirstEnrollDate = new Map<string, string>();
    enrollments.forEach((e) => {
      const existing = studentFirstEnrollDate.get(e.studentId);
      if (!existing || e.enrollDate < existing) {
        studentFirstEnrollDate.set(e.studentId, e.enrollDate);
      }
    });

    for (let i = 5; i >= 0; i--) {
      const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const monthStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const label = `${date.getMonth() + 1}月`;

      const monthStart = new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
      const monthEnd = new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString().split('T')[0];

      const monthEnrollments = enrollments.filter((e) =>
        isDateInRange(e.enrollDate, monthStart, monthEnd)
      );

      const newStudents = new Set<string>();
      const renewalStudents = new Set<string>();

      monthEnrollments.forEach((e) => {
        const firstDate = studentFirstEnrollDate.get(e.studentId);
        if (firstDate && isDateInRange(firstDate, monthStart, monthEnd)) {
          newStudents.add(e.studentId);
        } else {
          renewalStudents.add(e.studentId);
        }
      });

      result.push({
        month: label,
        newCount: newStudents.size,
        renewalCount: renewalStudents.size,
      });
    }

    return result;
  }, [enrollments]);

  const newStudentDetailData = useMemo((): NewStudentDetail[] => {
    const [year, month] = selectedMonth.split('-').map(Number);
    const monthStart = new Date(year, month - 1, 1).toISOString().split('T')[0];
    const monthEnd = new Date(year, month, 0).toISOString().split('T')[0];

    const studentFirstEnrollDate = new Map<string, string>();
    enrollments.forEach((e) => {
      const existing = studentFirstEnrollDate.get(e.studentId);
      if (!existing || e.enrollDate < existing) {
        studentFirstEnrollDate.set(e.studentId, e.enrollDate);
      }
    });

    const monthEnrollments = enrollments
      .filter((e) => isDateInRange(e.enrollDate, monthStart, monthEnd))
      .sort((a, b) => new Date(a.enrollDate).getTime() - new Date(b.enrollDate).getTime());

    const studentFirstInMonth = new Map<string, string>();
    monthEnrollments.forEach((e) => {
      if (!studentFirstInMonth.has(e.studentId)) {
        studentFirstInMonth.set(e.studentId, e.id);
      }
    });

    return monthEnrollments
      .map((e: Enrollment) => {
        const student = getStudentById(e.studentId);
        const classData = getClassById(e.classId);
        const course = classData ? getCourseById(classData.courseId) : undefined;
        const firstDate = studentFirstEnrollDate.get(e.studentId);
        const isFirstTimeInHistory = firstDate && isDateInRange(firstDate, monthStart, monthEnd);
        const isFirstInMonth = studentFirstInMonth.get(e.studentId) === e.id;
        const isRenewal = !(isFirstTimeInHistory && isFirstInMonth);

        return {
          id: e.id,
          studentName: student?.name || '未知学员',
          courseName: course?.name || '未知课程',
          className: classData?.name || '未知班级',
          enrollDate: e.enrollDate,
          isRenewal,
        };
      })
      .sort((a, b) => new Date(b.enrollDate).getTime() - new Date(a.enrollDate).getTime());
  }, [enrollments, students, classes, courses, selectedMonth]);

  const filteredEnrollmentDetailData = useMemo(() => {
    if (enrollmentDetailTab === 'all') return newStudentDetailData;
    if (enrollmentDetailTab === 'new') return newStudentDetailData.filter(r => !r.isRenewal);
    return newStudentDetailData.filter(r => r.isRenewal);
  }, [newStudentDetailData, enrollmentDetailTab]);

  const newStudentCount = useMemo(() => {
    const set = new Set(newStudentDetailData.filter(r => !r.isRenewal).map(r => r.studentName));
    return set.size;
  }, [newStudentDetailData]);

  const renewalStudentCount = useMemo(() => {
    const set = new Set(newStudentDetailData.filter(r => r.isRenewal).map(r => r.studentName));
    return set.size;
  }, [newStudentDetailData]);

  const handleExportStudentHours = () => {
    const exportData: StudentHoursExport[] = enrollments.map((e) => {
      const student = getStudentById(e.studentId);
      const classData = getClassById(e.classId);
      const course = classData ? getCourseById(classData.courseId) : undefined;

      return {
        学员姓名: student?.name || '未知学员',
        课程名称: course?.name || '未知课程',
        班级名称: classData?.name || '未知班级',
        总课时: e.totalHours,
        已用课时: e.usedHours,
        剩余课时: e.remainingHours,
        报名日期: formatDate(e.enrollDate),
      };
    });

    exportToCSV(exportData, '学员课时明细');
  };

  const handleExportAttendance = () => {
    const exportData: AttendanceExport[] = filteredAttendances.map((a) => {
      const student = getStudentById(a.studentId);
      const classData = getClassById(a.classId);
      const course = classData ? getCourseById(classData.courseId) : undefined;

      return {
        日期: formatDate(a.date),
        学员姓名: student?.name || '未知学员',
        课程名称: course?.name || '未知课程',
        班级名称: classData?.name || '未知班级',
        出勤状态: formatAttendanceStatus(a.status),
      };
    });

    exportToCSV(exportData, '出勤报表');
  };

  const handleExportTeacherHours = () => {
    const exportData: TeacherHourExport[] = teacherHourDetailData.map((record) => ({
      月份: teacherMonth,
      日期: formatDate(record.date),
      教师姓名: record.teacherName,
      班级名称: record.className,
      上课时间: `${record.startTime}-${record.endTime}`,
    }));

    exportToCSV(exportData, `教师课时明细_${teacherMonth}`);
  };

  const handleExportEnrollments = () => {
    const exportData: EnrollmentExport[] = filteredEnrollmentDetailData.map((record) => ({
      月份: selectedMonth,
      学员姓名: record.studentName,
      课程名称: record.courseName,
      班级名称: record.className,
      报名日期: formatDate(record.enrollDate),
      报名类型: record.isRenewal ? '续费' : '新报',
    }));

    exportToCSV(exportData, `招生统计明细_${selectedMonth}`);
  };

  const getStatusBadge = (status: 'present' | 'absent' | 'leave') => {
    switch (status) {
      case 'present':
        return { text: '出勤', className: 'badge-success', icon: CheckCircle };
      case 'absent':
        return { text: '缺勤', className: 'badge-danger', icon: XCircle };
      case 'leave':
        return { text: '请假', className: 'badge-warning', icon: Clock };
    }
  };

  const handleDateChange = (field: 'start' | 'end', value: string) => {
    setDateRange((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">统计报表</h1>
            <p className="text-gray-500">查看各类统计数据和导出报表</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            {activeTab === 'attendance' && (
              <>
                <button
                  onClick={handleExportStudentHours}
                  className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>导出学员课时明细</span>
                </button>
                <button
                  onClick={handleExportAttendance}
                  className="flex items-center gap-2 px-4 py-2 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>导出出勤报表</span>
                </button>
              </>
            )}
            {activeTab === 'teacher' && (
              <button
                onClick={handleExportTeacherHours}
                className="flex items-center gap-2 px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>导出教师课时明细（{teacherMonth}）</span>
              </button>
            )}
            {activeTab === 'enrollment' && (
              <button
                onClick={handleExportEnrollments}
                className="flex items-center gap-2 px-4 py-2 bg-accent-500 text-white rounded-lg hover:bg-accent-600 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>导出招生统计明细（{selectedMonth}）</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2 border-b border-gray-200">
          {tabConfig.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  'flex items-center gap-2 px-6 py-3 font-medium transition-colors border-b-2 -mb-px',
                  activeTab === tab.key
                    ? 'text-primary-600 border-primary-600'
                    : 'text-gray-500 border-transparent hover:text-gray-700 hover:border-gray-300'
                )}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {activeTab === 'attendance' && (
          <div className="space-y-6">
            <div className="card p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600 font-medium">日期范围：</span>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={dateRange.start}
                    onChange={(e) => handleDateChange('start', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  />
                  <span className="text-gray-400">至</span>
                  <input
                    type="date"
                    value={dateRange.end}
                    onChange={(e) => handleDateChange('end', e.target.value)}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                  />
                </div>
                <div className="ml-auto text-sm text-gray-500">
                  共 {filteredAttendances.length} 条记录
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary-500" />
                  各课程出勤率
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={courseAttendanceData}>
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
                        formatter={(value: number, _name: string, props: { payload: CourseAttendanceItem }) => {
                          return [
                            `${value}% (${props.payload.present}/${props.payload.total})`,
                            '出勤率',
                          ];
                        }}
                      />
                      <Bar
                        dataKey="rate"
                        fill="#0EA5E9"
                        radius={[4, 4, 0, 0]}
                        barSize={40}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-accent-500" />
                  出勤率趋势（最近30天）
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={attendanceTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                        interval={3}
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
                        stroke="#F97316"
                        strokeWidth={3}
                        dot={{ fill: '#F97316', strokeWidth: 2, r: 3 }}
                        activeDot={{ r: 6, fill: '#EA580C' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-primary-500" />
                  出勤率明细
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        日期
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        学员姓名
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        课程名称
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        班级名称
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        出勤状态
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {attendanceDetailData.length > 0 ? (
                      attendanceDetailData.map((record) => {
                        const statusConfig = getStatusBadge(record.status);
                        const StatusIcon = statusConfig.icon;
                        return (
                          <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {formatDate(record.date)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {record.studentName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {record.courseName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                              {record.className}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span
                                className={cn(
                                  'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                                  statusConfig.className
                                )}
                              >
                                <StatusIcon className="w-3 h-3" />
                                {statusConfig.text}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                          暂无出勤记录
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'teacher' && (
          <div className="space-y-6">
            <div className="card p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600 font-medium">选择月份：</span>
                </div>
                <input
                  type="month"
                  value={teacherMonth}
                  onChange={(e) => setTeacherMonth(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
                <div className="ml-auto text-sm text-gray-500">
                  共 {teacherHourData.length} 位教师
                </div>
              </div>
            </div>

            <div className="card p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary-500" />
                教师课时排名
              </h2>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={teacherHourData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 12, fill: '#6B7280' }}
                      axisLine={{ stroke: '#E5E7EB' }}
                    />
                    <YAxis
                      dataKey="name"
                      type="category"
                      tick={{ fontSize: 12, fill: '#6B7280' }}
                      axisLine={{ stroke: '#E5E7EB' }}
                      width={80}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#fff',
                        border: '1px solid #E5E7EB',
                        borderRadius: '8px',
                        boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                      }}
                      formatter={(value: number) => [`${value} 课时`, '课时数']}
                    />
                    <Bar
                      dataKey="hours"
                      fill="#10B981"
                      radius={[0, 4, 4, 0]}
                      barSize={30}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary-500" />
                  教师课时汇总（按班级）
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        教师姓名
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        授课班级
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        课时总数
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {teacherHourSummaryData.length > 0 ? (
                      teacherHourSummaryData.map((record, index) => (
                        <tr key={index} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {record.teacherName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {record.className}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                              {record.totalHours} 课时
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={3} className="px-6 py-12 text-center text-gray-500">
                          暂无课时数据
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-accent-500" />
                  授课明细（每一次上课）
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        日期
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        教师姓名
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        授课班级
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        上课时间
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {teacherHourDetailData.length > 0 ? (
                      teacherHourDetailData.map((record, index) => (
                        <tr key={index} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {formatDate(record.date)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {record.teacherName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {record.className}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {record.startTime} - {record.endTime}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                          暂无授课记录
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'enrollment' && (
          <div className="space-y-6">
            <div className="card p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-gray-400" />
                  <span className="text-gray-600 font-medium">选择月份：</span>
                </div>
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
                <div className="ml-auto flex flex-wrap items-center gap-4 text-sm">
                  <span className="text-gray-500">
                    共 <span className="font-semibold text-gray-700">{newStudentDetailData.length}</span> 条报名记录
                  </span>
                  <span className="text-green-600">
                    新报：<span className="font-semibold">{newStudentCount}</span> 人
                    （{newStudentDetailData.filter(r => !r.isRenewal).length} 条）
                  </span>
                  <span className="text-accent-600">
                    续费：<span className="font-semibold">{renewalStudentCount}</span> 人
                    （{newStudentDetailData.filter(r => r.isRenewal).length} 条）
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="card p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary-500" />
                  新报/续费人数对比
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={enrollmentTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #E5E7EB',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                        }}
                      />
                      <Legend />
                      <Bar
                        dataKey="newCount"
                        name="新报"
                        fill="#0EA5E9"
                        radius={[4, 4, 0, 0]}
                        barSize={30}
                      />
                      <Bar
                        dataKey="renewalCount"
                        name="续费"
                        fill="#F97316"
                        radius={[4, 4, 0, 0]}
                        barSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-6">
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-accent-500" />
                  招生趋势（最近6个月）
                </h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={enrollmentTrendData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                      <XAxis
                        dataKey="month"
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                      />
                      <YAxis
                        tick={{ fontSize: 12, fill: '#6B7280' }}
                        axisLine={{ stroke: '#E5E7EB' }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #E5E7EB',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
                        }}
                      />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="newCount"
                        name="新报"
                        stroke="#0EA5E9"
                        strokeWidth={3}
                        dot={{ fill: '#0EA5E9', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, fill: '#0284C7' }}
                      />
                      <Line
                        type="monotone"
                        dataKey="renewalCount"
                        name="续费"
                        stroke="#F97316"
                        strokeWidth={3}
                        dot={{ fill: '#F97316', strokeWidth: 2, r: 4 }}
                        activeDot={{ r: 6, fill: '#EA580C' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="card overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-primary-500" />
                    报名明细
                  </h2>
                  <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                    {[
                      { key: 'all' as const, label: '全部' },
                      { key: 'new' as const, label: '新报' },
                      { key: 'renewal' as const, label: '续费' },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setEnrollmentDetailTab(tab.key)}
                        className={cn(
                          'px-4 py-1.5 text-sm font-medium rounded-md transition-all',
                          enrollmentDetailTab === tab.key
                            ? 'bg-white text-primary-600 shadow-sm'
                            : 'text-gray-600 hover:text-gray-800'
                        )}
                      >
                        {tab.label}
                        {tab.key === 'new' && (
                          <span className="ml-1 text-xs">({newStudentCount})</span>
                        )}
                        {tab.key === 'renewal' && (
                          <span className="ml-1 text-xs">({renewalStudentCount})</span>
                        )}
                        {tab.key === 'all' && (
                          <span className="ml-1 text-xs">({newStudentDetailData.length})</span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        学员姓名
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        课程名称
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        班级名称
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        报名日期
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        报名类型
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredEnrollmentDetailData.length > 0 ? (
                      filteredEnrollmentDetailData.map((record) => (
                        <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {record.studentName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {record.courseName}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {record.className}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                            {formatDate(record.enrollDate)}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap">
                            <span
                              className={cn(
                                'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
                                record.isRenewal
                                  ? 'bg-accent-100 text-accent-800'
                                  : 'bg-green-100 text-green-800'
                              )}
                            >
                              {record.isRenewal ? '续费' : '新报'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                          暂无报名记录
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
