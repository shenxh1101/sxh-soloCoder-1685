import type { User, Student, Course, Class, Enrollment, Attendance, Leave, AppState } from './types';

export const mockUsers: User[] = [
  { id: 'u1', role: 'admin', username: 'admin', password: '123456', name: '张校长', phone: '13800000001', email: 'admin@school.com' },
  { id: 'u2', role: 'teacher', username: 'teacher1', password: '123456', name: '李老师', phone: '13800000002', email: 'teacher1@school.com' },
  { id: 'u3', role: 'teacher', username: 'teacher2', password: '123456', name: '王老师', phone: '13800000003', email: 'teacher2@school.com' },
  { id: 'u4', role: 'parent', username: 'parent1', password: '123456', name: '陈妈妈', phone: '13800000004', email: 'parent1@school.com' },
  { id: 'u5', role: 'parent', username: 'parent2', password: '123456', name: '刘爸爸', phone: '13800000005', email: 'parent2@school.com' },
];

export const mockStudents: Student[] = [
  { id: 's1', name: '小明', gender: '男', birthDate: '2018-03-15', phone: '13900000001', parentName: '陈妈妈', parentPhone: '13800000004', avatar: '👦' },
  { id: 's2', name: '小红', gender: '女', birthDate: '2017-07-20', phone: '13900000002', parentName: '刘爸爸', parentPhone: '13800000005', avatar: '👧' },
  { id: 's3', name: '小华', gender: '男', birthDate: '2018-11-08', phone: '13900000003', parentName: '赵妈妈', parentPhone: '13800000006', avatar: '👦' },
  { id: 's4', name: '小丽', gender: '女', birthDate: '2019-01-25', phone: '13900000004', parentName: '孙爸爸', parentPhone: '13800000007', avatar: '👧' },
  { id: 's5', name: '小强', gender: '男', birthDate: '2017-05-12', phone: '13900000005', parentName: '周妈妈', parentPhone: '13800000008', avatar: '👦' },
  { id: 's6', name: '小美', gender: '女', birthDate: '2018-09-01', phone: '13900000006', parentName: '吴妈妈', parentPhone: '13800000009', avatar: '👧' },
  { id: 's7', name: '小伟', gender: '男', birthDate: '2019-02-14', phone: '13900000007', parentName: '郑爸爸', parentPhone: '13800000010', avatar: '👦' },
  { id: 's8', name: '小芳', gender: '女', birthDate: '2017-12-25', phone: '13900000008', parentName: '陈妈妈', parentPhone: '13800000004', avatar: '👧' },
];

export const mockCourses: Course[] = [
  { id: 'c1', name: '创意美术班', type: 'art', description: '培养孩子的创造力和想象力，学习素描、水彩、油画等多种绘画技法', totalHours: 48, price: 2880 },
  { id: 'c2', name: '钢琴入门班', type: 'music', description: '从零开始学习钢琴，掌握基本指法和乐理知识', totalHours: 36, price: 3600 },
  { id: 'c3', name: 'Scratch编程班', type: 'coding', description: '通过趣味动画和游戏项目，培养编程思维', totalHours: 24, price: 2400 },
  { id: 'c4', name: '小提琴基础班', type: 'music', description: '系统学习小提琴演奏技巧，培养音乐素养', totalHours: 48, price: 4800 },
];

export const mockClasses: Class[] = [
  { id: 'cl1', courseId: 'c1', teacherId: 'u2', name: '美术基础A班', schedule: '每周六10:00-11:30', totalSessions: 48, completedSessions: 12, weekday: 6, startTime: '10:00', endTime: '11:30' },
  { id: 'cl2', courseId: 'c1', teacherId: 'u2', name: '美术基础B班', schedule: '每周日14:00-15:30', totalSessions: 48, completedSessions: 10, weekday: 0, startTime: '14:00', endTime: '15:30' },
  { id: 'cl3', courseId: 'c2', teacherId: 'u3', name: '钢琴启蒙班', schedule: '每周六14:00-15:00', totalSessions: 36, completedSessions: 8, weekday: 6, startTime: '14:00', endTime: '15:00' },
  { id: 'cl4', courseId: 'c3', teacherId: 'u3', name: 'Scratch启蒙班', schedule: '每周日10:00-11:30', totalSessions: 24, completedSessions: 5, weekday: 0, startTime: '10:00', endTime: '11:30' },
  { id: 'cl5', courseId: 'c4', teacherId: 'u2', name: '小提琴基础班', schedule: '每周六16:00-17:00', totalSessions: 48, completedSessions: 3, weekday: 6, startTime: '16:00', endTime: '17:00' },
];

export const mockEnrollments: Enrollment[] = [
  { id: 'e1', studentId: 's1', classId: 'cl1', totalHours: 48, usedHours: 12, remainingHours: 36, enrollDate: '2026-01-10', status: 'active' },
  { id: 'e2', studentId: 's2', classId: 'cl1', totalHours: 48, usedHours: 11, remainingHours: 37, enrollDate: '2026-01-12', status: 'active' },
  { id: 'e3', studentId: 's3', classId: 'cl2', totalHours: 48, usedHours: 9, remainingHours: 39, enrollDate: '2026-01-15', status: 'active' },
  { id: 'e4', studentId: 's1', classId: 'cl3', totalHours: 36, usedHours: 8, remainingHours: 28, enrollDate: '2026-02-01', status: 'active' },
  { id: 'e5', studentId: 's4', classId: 'cl3', totalHours: 36, usedHours: 7, remainingHours: 29, enrollDate: '2026-02-05', status: 'active' },
  { id: 'e6', studentId: 's5', classId: 'cl4', totalHours: 24, usedHours: 5, remainingHours: 19, enrollDate: '2026-03-01', status: 'active' },
  { id: 'e7', studentId: 's2', classId: 'cl4', totalHours: 24, usedHours: 4, remainingHours: 20, enrollDate: '2026-03-05', status: 'active' },
  { id: 'e8', studentId: 's6', classId: 'cl1', totalHours: 48, usedHours: 6, remainingHours: 42, enrollDate: '2026-04-10', status: 'active' },
  { id: 'e9', studentId: 's7', classId: 'cl2', totalHours: 48, usedHours: 5, remainingHours: 43, enrollDate: '2026-04-15', status: 'active' },
  { id: 'e10', studentId: 's8', classId: 'cl5', totalHours: 48, usedHours: 3, remainingHours: 45, enrollDate: '2026-05-01', status: 'active' },
  { id: 'e11', studentId: 's4', classId: 'cl5', totalHours: 48, usedHours: 2, remainingHours: 46, enrollDate: '2026-05-10', status: 'active' },
  { id: 'e12', studentId: 's1', classId: 'cl4', totalHours: 24, usedHours: 3, remainingHours: 21, enrollDate: '2026-06-01', status: 'active' },
];

export const mockAttendances: Attendance[] = [
  { id: 'a1', classId: 'cl1', studentId: 's1', teacherId: 'u2', date: '2026-06-15', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a2', classId: 'cl1', studentId: 's2', teacherId: 'u2', date: '2026-06-15', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a3', classId: 'cl1', studentId: 's6', teacherId: 'u2', date: '2026-06-15', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a4', classId: 'cl1', studentId: 's1', teacherId: 'u2', date: '2026-06-08', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a5', classId: 'cl1', studentId: 's2', teacherId: 'u2', date: '2026-06-08', startTime: '10:00', endTime: '11:30', status: 'leave' },
  { id: 'a6', classId: 'cl1', studentId: 's6', teacherId: 'u2', date: '2026-06-08', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a7', classId: 'cl1', studentId: 's1', teacherId: 'u2', date: '2026-06-01', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a8', classId: 'cl1', studentId: 's2', teacherId: 'u2', date: '2026-06-01', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a9', classId: 'cl1', studentId: 's6', teacherId: 'u2', date: '2026-06-01', startTime: '10:00', endTime: '11:30', status: 'absent' },
  { id: 'a10', classId: 'cl3', studentId: 's1', teacherId: 'u3', date: '2026-06-13', startTime: '14:00', endTime: '15:00', status: 'present' },
  { id: 'a11', classId: 'cl3', studentId: 's4', teacherId: 'u3', date: '2026-06-13', startTime: '14:00', endTime: '15:00', status: 'absent' },
  { id: 'a12', classId: 'cl4', studentId: 's5', teacherId: 'u3', date: '2026-06-14', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a13', classId: 'cl4', studentId: 's2', teacherId: 'u3', date: '2026-06-14', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a14', classId: 'cl4', studentId: 's1', teacherId: 'u3', date: '2026-06-14', startTime: '10:00', endTime: '11:30', status: 'present' },
  { id: 'a15', classId: 'cl2', studentId: 's3', teacherId: 'u2', date: '2026-06-14', startTime: '14:00', endTime: '15:30', status: 'present' },
  { id: 'a16', classId: 'cl2', studentId: 's7', teacherId: 'u2', date: '2026-06-14', startTime: '14:00', endTime: '15:30', status: 'present' },
];

export const mockLeaves: Leave[] = [
  { id: 'l1', studentId: 's2', classId: 'cl1', leaveDate: '2026-06-08', reason: '感冒发烧，需要休息', status: 'approved', createdAt: '2026-06-07' },
  { id: 'l2', studentId: 's1', classId: 'cl1', leaveDate: '2026-06-22', reason: '家庭出游', status: 'pending', createdAt: '2026-06-20' },
  { id: 'l3', studentId: 's6', classId: 'cl1', leaveDate: '2026-06-01', reason: '参加学校运动会', status: 'approved', createdAt: '2026-05-30' },
];

export const initialState: AppState = {
  users: mockUsers,
  students: mockStudents,
  courses: mockCourses,
  classes: mockClasses,
  enrollments: mockEnrollments,
  attendances: mockAttendances,
  leaves: mockLeaves,
};
