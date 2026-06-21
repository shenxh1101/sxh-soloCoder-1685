import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Clock, Calendar, Play } from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { useDataStore } from '@/store/dataStore';
import { getWeekdayName } from '@/utils/date';
import { cn } from '@/lib/utils';
import type { Class, Course, Enrollment } from '@/mock/types';

interface ClassWithDetails extends Class {
  course: Course;
  enrollments: Enrollment[];
  studentCount: number;
  progress: number;
}

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const currentUser = useAuthStore((state) => state.currentUser);
  const classes = useDataStore((state) => state.classes);
  const courses = useDataStore((state) => state.courses);
  const enrollments = useDataStore((state) => state.enrollments);

  const teacherClasses = useMemo(() => {
    if (!currentUser) return [];
    
    return classes
      .filter((cls) => cls.teacherId === currentUser.id)
      .map((cls): ClassWithDetails => {
        const course = courses.find((c) => c.id === cls.courseId)!;
        const classEnrollments = enrollments.filter((e) => e.classId === cls.id);
        const progress = (cls.completedSessions / cls.totalSessions) * 100;
        
        return {
          ...cls,
          course,
          enrollments: classEnrollments,
          studentCount: classEnrollments.length,
          progress: Math.round(progress),
        };
      });
  }, [currentUser, classes, courses, enrollments]);

  const todayClasses = useMemo(() => {
    const today = new Date().getDay();
    return teacherClasses.filter((cls) => cls.weekday === today);
  }, [teacherClasses]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return '早上好';
    if (hour < 18) return '下午好';
    return '晚上好';
  };

  const getStatusBadge = (progress: number) => {
    if (progress >= 80) return { text: '即将结课', className: 'badge-warning' };
    if (progress >= 50) return { text: '进行中', className: 'badge-primary' };
    return { text: '刚开始', className: 'badge-success' };
  };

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
            {getGreeting()}，{currentUser.name}老师 👋
          </h1>
          <p className="text-gray-500">
            今天是 {new Date().toLocaleDateString('zh-CN', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric',
              weekday: 'long'
            })}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.1s' }}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-primary-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{teacherClasses.length}</p>
                <p className="text-sm text-gray-500">授课班级</p>
              </div>
            </div>
          </div>

          <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.2s' }}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-accent-100 rounded-xl flex items-center justify-center">
                <Calendar className="w-6 h-6 text-accent-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">{todayClasses.length}</p>
                <p className="text-sm text-gray-500">今日课程</p>
              </div>
            </div>
          </div>

          <div className="card p-6 animate-slide-up" style={{ animationDelay: '0.3s' }}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-success-100 rounded-xl flex items-center justify-center">
                <Users className="w-6 h-6 text-success-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-800">
                  {teacherClasses.reduce((sum, cls) => sum + cls.studentCount, 0)}
                </p>
                <p className="text-sm text-gray-500">学员总数</p>
              </div>
            </div>
          </div>
        </div>

        {todayClasses.length > 0 && (
          <div className="animate-slide-up" style={{ animationDelay: '0.4s' }}>
            <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-accent-500" />
              今日课程
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {todayClasses.map((cls) => {
                const status = getStatusBadge(cls.progress);
                return (
                  <div 
                    key={cls.id} 
                    className="card-hover p-5 cursor-pointer"
                    onClick={() => navigate(`/teacher/attendance/${cls.id}`)}
                  >
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className="font-semibold text-gray-800">{cls.name}</h3>
                        <p className="text-sm text-gray-500">{cls.course.name}</p>
                      </div>
                      <span className={status.className}>{status.text}</span>
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Clock className="w-4 h-4" />
                        <span>{cls.startTime} - {cls.endTime}</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Users className="w-4 h-4" />
                        <span>{cls.studentCount} 名学员</span>
                      </div>
                    </div>
                    <button
                      className="w-full mt-4 btn-accent py-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/teacher/attendance/${cls.id}`);
                      }}
                    >
                      <Play className="w-4 h-4" />
                      开始考勤
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="animate-slide-up" style={{ animationDelay: '0.5s' }}>
          <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary-500" />
            授课班级概览
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {teacherClasses.map((cls) => {
              const status = getStatusBadge(cls.progress);
              return (
                <div 
                  key={cls.id} 
                  className="card-hover p-5 cursor-pointer"
                  onClick={() => navigate(`/teacher/attendance/${cls.id}`)}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h3 className="font-semibold text-gray-800">{cls.name}</h3>
                      <p className="text-sm text-gray-500">{cls.course.name}</p>
                    </div>
                    <span className={status.className}>{status.text}</span>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Calendar className="w-4 h-4" />
                      <span>{getWeekdayName(cls.weekday)} {cls.startTime} - {cls.endTime}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <Users className="w-4 h-4" />
                      <span>{cls.studentCount} 名学员</span>
                    </div>
                    
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">课程进度</span>
                        <span className="font-medium text-gray-700">
                          {cls.completedSessions}/{cls.totalSessions} 课时
                        </span>
                      </div>
                      <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                        <div 
                          className={cn(
                            'h-full rounded-full transition-all duration-500',
                            cls.progress >= 80 ? 'bg-amber-500' : 'bg-primary-500'
                          )}
                          style={{ width: `${cls.progress}%` }}
                        />
                      </div>
                      <p className="text-xs text-right text-gray-500">{cls.progress}%</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {teacherClasses.length === 0 && (
          <div className="card p-12 text-center animate-fade-in">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-10 h-10 text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-gray-700 mb-2">暂无授课班级</h3>
            <p className="text-gray-500">请联系管理员分配授课班级</p>
          </div>
        )}
      </div>
    </div>
  );
}
