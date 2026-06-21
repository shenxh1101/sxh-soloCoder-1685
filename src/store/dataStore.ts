import { create } from 'zustand';
import type { AppState, Student, Enrollment, Attendance, Leave, Class, Course } from '@/mock/types';
import { loadState, saveState, generateId } from '@/utils/storage';
import { getCurrentDate, getCurrentTime } from '@/utils/date';

interface DataStore extends AppState {
  setStudents: (students: Student[]) => void;
  addStudent: (student: Omit<Student, 'id'>) => void;
  updateStudent: (id: string, student: Partial<Student>) => void;
  deleteStudent: (id: string) => void;
  addEnrollment: (enrollment: Omit<Enrollment, 'id'>) => void;
  updateEnrollment: (id: string, enrollment: Partial<Enrollment>) => void;
  submitAttendance: (classId: string, teacherId: string, records: { studentId: string; status: Attendance['status'] }[]) => void;
  addLeave: (leave: Omit<Leave, 'id' | 'status' | 'createdAt'>) => void;
  updateLeaveStatus: (id: string, status: Leave['status']) => void;
  updateClass: (id: string, classData: Partial<Class>) => void;
  addCourse: (course: Omit<Course, 'id'>) => void;
  updateCourse: (id: string, course: Partial<Course>) => void;
  deleteCourse: (id: string) => void;
  addClass: (classData: Omit<Class, 'id' | 'completedSessions'>) => void;
  deleteClass: (id: string) => void;
  resetData: () => void;
}

export const useDataStore = create<DataStore>((set, get) => {
  const persist = (state: Partial<AppState>) => {
    const current = get();
    const newState = { ...current, ...state };
    saveState(newState);
    return newState;
  };

  return {
    ...loadState(),

    setStudents: (students) => set(persist({ students })),

    addStudent: (student) => {
      const newStudent: Student = {
        ...student,
        id: generateId('s'),
      };
      set((state) => persist({ students: [...state.students, newStudent] }));
    },

    updateStudent: (id, student) => {
      set((state) => persist({
        students: state.students.map((s) => (s.id === id ? { ...s, ...student } : s)),
      }));
    },

    deleteStudent: (id) => {
      set((state) => persist({
        students: state.students.filter((s) => s.id !== id),
        enrollments: state.enrollments.filter((e) => e.studentId !== id),
      }));
    },

    addEnrollment: (enrollment) => {
      const newEnrollment: Enrollment = {
        ...enrollment,
        id: generateId('e'),
      };
      set((state) => persist({ enrollments: [...state.enrollments, newEnrollment] }));
    },

    updateEnrollment: (id, enrollment) => {
      set((state) => persist({
        enrollments: state.enrollments.map((e) => (e.id === id ? { ...e, ...enrollment } : e)),
      }));
    },

    submitAttendance: (classId, teacherId, records) => {
      const today = getCurrentDate();
      const startTime = getCurrentTime();
      const classData = get().classes.find((c) => c.id === classId);
      if (!classData) return;

      const newAttendances: Attendance[] = records.map((record) => ({
        id: generateId('a'),
        classId,
        studentId: record.studentId,
        teacherId,
        date: today,
        startTime,
        endTime: classData.endTime,
        status: record.status,
      }));

      const updatedEnrollments = get().enrollments.map((e) => {
        if (e.classId !== classId) return e;
        const record = records.find((r) => r.studentId === e.studentId);
        if (!record || record.status !== 'present') return e;
        return {
          ...e,
          usedHours: e.usedHours + 1,
          remainingHours: e.remainingHours - 1,
        };
      });

      const updatedClasses = get().classes.map((c) =>
        c.id === classId ? { ...c, completedSessions: c.completedSessions + 1 } : c
      );

      set((state) => persist({
        attendances: [...state.attendances, ...newAttendances],
        enrollments: updatedEnrollments,
        classes: updatedClasses,
      }));
    },

    addLeave: (leave) => {
      const newLeave: Leave = {
        ...leave,
        id: generateId('l'),
        status: 'approved',
        createdAt: getCurrentDate(),
      };
      set((state) => {
        const updatedEnrollments = state.enrollments.map((e) => {
          if (e.classId !== leave.classId || e.studentId !== leave.studentId) return e;
          return {
            ...e,
            usedHours: e.usedHours + 1,
            remainingHours: e.remainingHours - 1,
          };
        });

        const attendance: Attendance = {
          id: generateId('a'),
          classId: leave.classId,
          studentId: leave.studentId,
          teacherId: '',
          date: leave.leaveDate,
          startTime: '00:00',
          endTime: '00:00',
          status: 'leave',
          notes: leave.reason,
        };

        return persist({
          leaves: [...state.leaves, newLeave],
          enrollments: updatedEnrollments,
          attendances: [...state.attendances, attendance],
        });
      });
    },

    updateLeaveStatus: (id, status) => {
      set((state) => persist({
        leaves: state.leaves.map((l) => (l.id === id ? { ...l, status } : l)),
      }));
    },

    updateClass: (id, classData) => {
      set((state) => persist({
        classes: state.classes.map((c) => (c.id === id ? { ...c, ...classData } : c)),
      }));
    },

    addCourse: (course) => {
      const newCourse: Course = {
        ...course,
        id: generateId('c'),
      };
      set((state) => persist({ courses: [...state.courses, newCourse] }));
    },

    updateCourse: (id, course) => {
      set((state) => persist({
        courses: state.courses.map((c) => (c.id === id ? { ...c, ...course } : c)),
      }));
    },

    deleteCourse: (id) => {
      set((state) => {
        const courseClasses = state.classes.filter((c) => c.courseId === id).map((c) => c.id);
        return persist({
          courses: state.courses.filter((c) => c.id !== id),
          classes: state.classes.filter((c) => c.courseId !== id),
          enrollments: state.enrollments.filter((e) => !courseClasses.includes(e.classId)),
          attendances: state.attendances.filter((a) => !courseClasses.includes(a.classId)),
        });
      });
    },

    addClass: (classData) => {
      const newClass: Class = {
        ...classData,
        id: generateId('cl'),
        completedSessions: 0,
      };
      set((state) => persist({ classes: [...state.classes, newClass] }));
    },

    deleteClass: (id) => {
      set((state) => persist({
        classes: state.classes.filter((c) => c.id !== id),
        enrollments: state.enrollments.filter((e) => e.classId !== id),
        attendances: state.attendances.filter((a) => a.classId !== id),
      }));
    },

    resetData: () => {
      localStorage.removeItem('school_management_data');
      const freshState = loadState();
      set(freshState);
    },
  };
});
