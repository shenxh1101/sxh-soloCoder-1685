import { useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';

interface LayoutProps {
  children: React.ReactNode;
}

const pageTitles: Record<string, string> = {
  '/dashboard': '仪表盘',
  '/students': '学员管理',
  '/courses': '课程管理',
  '/reports': '统计报表',
  '/classes': '我的班级',
  '/attendance': '考勤管理',
  '/hours': '我的课时',
  '/attendance-records': '出勤记录',
  '/leave': '请假申请',
};

const getPageTitle = (pathname: string): string => {
  return pageTitles[pathname] || '课时管理系统';
};

export default function Layout({ children }: LayoutProps) {
  const location = useLocation();
  const title = getPageTitle(location.pathname);

  return (
    <div className="flex min-h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header title={title} />
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-x-hidden">
          <div className="animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}
