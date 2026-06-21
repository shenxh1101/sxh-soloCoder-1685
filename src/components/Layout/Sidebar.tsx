import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  BarChart3,
  GraduationCap,
  ClipboardList,
  Clock,
  Calendar,
  FileText,
  LogOut,
  ChevronLeft,
  Menu,
} from 'lucide-react';
import { useAuthStore } from '@/store/authStore';
import { cn } from '@/lib/utils';
import type { User } from '@/mock/types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
}

const adminNavItems: NavItem[] = [
  { to: '/admin/dashboard', label: '仪表盘', icon: LayoutDashboard },
  { to: '/admin/students', label: '学员管理', icon: Users },
  { to: '/admin/courses', label: '课程管理', icon: BookOpen },
  { to: '/admin/reports', label: '统计报表', icon: BarChart3 },
];

const teacherNavItems: NavItem[] = [
  { to: '/teacher/dashboard', label: '我的班级', icon: GraduationCap },
  { to: '/teacher/attendance', label: '考勤管理', icon: ClipboardList },
];

const parentNavItems: NavItem[] = [
  { to: '/parent/dashboard', label: '我的课时', icon: Clock },
  { to: '/parent/attendance-records', label: '出勤记录', icon: Calendar },
  { to: '/parent/leave', label: '请假申请', icon: FileText },
];

const getNavItems = (role: User['role']): NavItem[] => {
  switch (role) {
    case 'admin':
      return adminNavItems;
    case 'teacher':
      return teacherNavItems;
    case 'parent':
      return parentNavItems;
    default:
      return [];
  }
};

const roleLabels: Record<User['role'], string> = {
  admin: '管理员',
  teacher: '教师',
  parent: '家长',
};

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { currentUser, logout } = useAuthStore();
  const navigate = useNavigate();

  if (!currentUser) return null;

  const navItems = getNavItems(currentUser.role);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white border-r border-gray-200">
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
        <div
          className={cn(
            'flex items-center gap-2 overflow-hidden transition-all duration-300',
            collapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'
          )}
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-lg font-bold text-gray-800">课时管理</span>
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft
            className={cn(
              'w-5 h-5 text-gray-500 transition-transform duration-300',
              collapsed && 'rotate-180'
            )}
          />
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden flex items-center justify-center w-8 h-8 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 text-gray-500" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group',
                    isActive
                      ? 'bg-primary-50 text-primary-600 shadow-sm'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                  )
                }
              >
                <Icon
                  className={cn(
                    'w-5 h-5 flex-shrink-0 transition-colors',
                    'group-hover:text-primary-500'
                  )}
                />
                <span
                  className={cn(
                    'font-medium text-sm whitespace-nowrap transition-all duration-300',
                    collapsed ? 'w-0 opacity-0 overflow-hidden' : 'w-auto opacity-100'
                  )}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-gray-200 p-3">
        <div
          className={cn(
            'mb-3 p-3 rounded-lg bg-gradient-to-r from-primary-50 to-accent-50 transition-all duration-300',
            collapsed && 'p-2'
          )}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center flex-shrink-0">
              <span className="text-white font-semibold text-sm">
                {currentUser.name.charAt(0)}
              </span>
            </div>
            <div
              className={cn(
                'min-w-0 transition-all duration-300',
                collapsed ? 'w-0 opacity-0 overflow-hidden' : 'w-auto opacity-100'
              )}
            >
              <p className="font-medium text-gray-800 text-sm truncate">
                {currentUser.name}
              </p>
              <p className="text-xs text-primary-600">
                {roleLabels[currentUser.role]}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className={cn(
            'flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all duration-200',
            collapsed && 'justify-center'
          )}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span
            className={cn(
              'font-medium text-sm whitespace-nowrap transition-all duration-300',
              collapsed ? 'w-0 opacity-0 overflow-hidden' : 'w-auto opacity-100'
            )}
          >
            退出登录
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed top-4 left-4 z-40 md:hidden flex items-center justify-center w-10 h-10 rounded-lg bg-white shadow-md border border-gray-200"
      >
        <Menu className="w-5 h-5 text-gray-600" />
      </button>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 md:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        className={cn(
          'fixed md:static inset-y-0 left-0 z-50 transition-all duration-300 ease-in-out',
          collapsed ? 'md:w-20' : 'md:w-64',
          mobileOpen ? 'translate-x-0 w-64' : '-translate-x-full md:translate-x-0'
        )}
      >
        <SidebarContent />
      </aside>
    </>
  );
}
