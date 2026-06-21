import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { Layout } from '@/components/Layout';
import Login from '@/pages/Login';
import { AdminDashboard, ReportsPage, CourseManagement, ClassDetail, StudentManagement, StudentDetail } from '@/pages/Admin';
import { TeacherDashboard, AttendancePanel, AttendanceManagement } from '@/pages/Teacher';
import { ParentDashboard, LeaveApplication, AttendanceRecords } from '@/pages/Parent';
import type { User } from '@/mock/types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: User['role'][];
}

function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const currentUser = useAuthStore((state) => state.currentUser);

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.role)) {
    const redirectMap: Record<User['role'], string> = {
      admin: '/admin',
      teacher: '/teacher',
      parent: '/parent',
    };
    return <Navigate to={redirectMap[currentUser.role]} replace />;
  }

  return <>{children}</>;
}

export default function AppRouter() {
  const currentUser = useAuthStore((state) => state.currentUser);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route
          path="/admin/*"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <Layout>
                <Routes>
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="students" element={<StudentManagement />} />
                  <Route path="students/:id" element={<StudentDetail />} />
                  <Route path="courses" element={<CourseManagement />} />
                  <Route path="courses/:id" element={<ClassDetail />} />
                  <Route path="reports" element={<ReportsPage />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher/*"
          element={
            <ProtectedRoute allowedRoles={['teacher']}>
              <Layout>
                <Routes>
                  <Route index element={<Navigate to="/teacher/dashboard" replace />} />
                  <Route path="dashboard" element={<TeacherDashboard />} />
                  <Route path="attendance" element={<AttendanceManagement />} />
                  <Route path="attendance/:classId" element={<AttendancePanel />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/parent/*"
          element={
            <ProtectedRoute allowedRoles={['parent']}>
              <Layout>
                <Routes>
                  <Route index element={<Navigate to="/parent/dashboard" replace />} />
                  <Route path="dashboard" element={<ParentDashboard />} />
                  <Route path="attendance-records" element={<AttendanceRecords />} />
                  <Route path="leave" element={<LeaveApplication />} />
                </Routes>
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<Navigate to={currentUser ? `/${currentUser.role}` : '/login'} replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Router>
  );
}
