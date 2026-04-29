// src/database/storage.service.ts
import { Injectable } from '@nestjs/common';

export interface UserState {
  userId: number;
  username?: string;
  firstName?: string;
  role: 'student' | 'teacher';
  // Math progress
  currentBlock: number;
  currentProblem: number;
  blockScores: { [block: number]: { correct: number; total: number; completed: boolean } };
  inMathMode: boolean;
  // Messaging
  waitingForTeacher: boolean;
}

export interface PendingMessage {
  fromUserId: number;
  fromName: string;
  fromUsername?: string;
  messageId: number;
  timestamp: Date;
}

@Injectable()
export class StorageService {
  // In-memory storage (production'da Redis yoki DB ishlatiladi)
  private users: Map<number, UserState> = new Map();
  private pendingMessages: Map<number, PendingMessage> = new Map(); // teacherId -> studentInfo

  // Ustoz reply qilayotganda qaysi studentga ekanini saqlash
  private teacherReplyTarget: Map<number, number> = new Map(); // teacherId -> studentId

  getUser(userId: number): UserState | undefined {
    return this.users.get(userId);
  }

  createUser(userId: number, firstName: string, username?: string, role: 'student' | 'teacher' = 'student'): UserState {
    const user: UserState = {
      userId,
      username,
      firstName,
      role,
      currentBlock: 1,
      currentProblem: 0,
      blockScores: {
        1: { correct: 0, total: 0, completed: false },
        2: { correct: 0, total: 0, completed: false },
        3: { correct: 0, total: 0, completed: false },
        4: { correct: 0, total: 0, completed: false },
      },
      inMathMode: false,
      waitingForTeacher: false,
    };
    this.users.set(userId, user);
    return user;
  }

  updateUser(userId: number, updates: Partial<UserState>): void {
    const user = this.users.get(userId);
    if (user) {
      Object.assign(user, updates);
      this.users.set(userId, user);
    }
  }

  getAllStudents(): UserState[] {
    return Array.from(this.users.values()).filter(u => u.role === 'student');
  }

  getAllTeachers(): UserState[] {
    return Array.from(this.users.values()).filter(u => u.role === 'teacher');
  }

  // Pending message tracking (ustoz kim yozganini bilishi uchun)
  setPendingMessage(teacherId: number, studentInfo: PendingMessage): void {
    this.pendingMessages.set(teacherId, studentInfo);
  }

  // Ustoz reply qilayotganda target student
  setTeacherReplyTarget(teacherId: number, studentId: number): void {
    this.teacherReplyTarget.set(teacherId, studentId);
  }

  getTeacherReplyTarget(teacherId: number): number | undefined {
    return this.teacherReplyTarget.get(teacherId);
  }

  clearTeacherReplyTarget(teacherId: number): void {
    this.teacherReplyTarget.delete(teacherId);
  }

  // Reset block progress
  resetBlock(userId: number, blockNumber: number): void {
    const user = this.users.get(userId);
    if (user) {
      user.blockScores[blockNumber] = { correct: 0, total: 0, completed: false };
      user.currentProblem = 0;
      user.currentBlock = blockNumber;
      this.users.set(userId, user);
    }
  }
}
