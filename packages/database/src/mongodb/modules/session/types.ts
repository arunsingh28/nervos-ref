
import type { IInterviewSession } from './schema.js';

// Domain-specific types for interview sessions
export interface SessionFilters {
  interviewId?: string;
  candidateId?: string;
  interviewerId?: string;
  status?: 'waiting' | 'active' | 'paused' | 'completed' | 'aborted';
  startDate?: Date;
  endDate?: Date;
  hasAiAnalysis?: boolean;
}

export interface SessionStats {
  totalSessions: number;
  completedSessions: number;
  averageDuration: number;
  averageScore: number;
  topSkills: Array<{ skill: string; averageScore: number; count: number }>;
  sessionsByStatus: Record<string, number>;
}

export interface CreateSessionData {
  interviewId: string;
  candidateId: string;
  interviewerId?: string;
  settings?: Partial<IInterviewSession['settings']>;
}

export interface UpdateSessionData {
  status?: IInterviewSession['status'];
  endedAt?: Date;
  recordings?: Partial<IInterviewSession['recordings']>;
  aiAnalysis?: Partial<IInterviewSession['aiAnalysis']>;
  metrics?: Partial<IInterviewSession['metrics']>;
}

export interface TranscriptEntry {
  timestamp: Date;
  speaker: 'candidate' | 'interviewer' | 'ai';
  text: string;
  confidence?: number;
}

export interface SessionEvent {
  timestamp: Date;
  type: string;
  severity: 'info' | 'warning' | 'error';
  data: Record<string, any>;
}
