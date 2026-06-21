export interface User {
  id: string;
  role: 'admin' | 'teacher' | 'parent';
  username: string;
  password: string;
  name: string;
  phone: string;
  email: string;
}

export interface Student {
  id: string;
  name: string;
  gender: '男' | '女';
  birthDate: string;
  phone: string;
  parentName: string;
  parentPhone: string;
  avatar: string;
}

export interface Course {
  id: string;
  name: string;
  type: 'art' | 'music' | 'coding';
  description: string;
  totalHours: number;
  price: number;
}

export interface Class {
  id: string;
  courseId: string;
  teacherId: string;
  name: string;
  schedule: string;
  totalSessions: number;
  completedSessions: number;
  weekday: number;
  startTime: string;
  endTime: string;
}

export interface Enrollment {
  id: string;
  studentId: string;
  classId: string;
  totalHours: number;
  usedHours: number;
  remainingHours: number;
  enrollDate: string;
  status: 'active' | 'completed' | 'suspended';
}

export interface Attendance {
  id: string;
  classId: string;
  studentId: string;
  teacherId: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'present' | 'absent' | 'leave';
  notes?: string;
}

export interface Leave {
  id: string;
  studentId: string;
  classId: string;
  leaveDate: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface AppState {
  users: User[];
  students: Student[];
  courses: Course[];
  classes: Class[];
  enrollments: Enrollment[];
  attendances: Attendance[];
  leaves: Leave[];
}
