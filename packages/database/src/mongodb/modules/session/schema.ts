import { Schema, Document } from 'mongoose';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);


const toIST = (date: Date) => date ? dayjs(date).tz("Asia/Kolkata").toDate() : date;

export interface IInterviewSession extends Document {
  // References to PostgreSQL
  interviewId: string;
  candidateId: string;
  interviewerId?: string;

  // Session state
  status: 'waiting' | 'active' | 'paused' | 'completed' | 'aborted';
  startedAt: Date;
  endedAt?: Date;

  // Media recordings
  recordings: {
    video?: string;
    audio?: string; // --> future-proofing for voice recording
    screen?: string;
  };

  // Real-time transcript
  transcript: Array<{
    timestamp: Date;
    speaker: 'candidate' | 'interviewer' | 'ai';
    text: string;
    confidence?: number;

    // score per question could be added later
  }>;

  // AI Analysis results
  aiAnalysis: {
    overallScore: number;
    confidence: number;

    // Technical assessment
    technicalSkills: Array<{
      skill: string;
      score: number;
      evidence: string[];
      keyMoments: Array<{
        timestamp: Date;
        description: string;
      }>;
    }>;

    // Soft skills
    softSkills: {
      communication: number;
      problemSolving: number;
      leadership: number;
      teamwork: number;
      adaptability: number;
    };

    // Behavioral analysis
    emotions: string[];
    sentimentScore: number;
    engagementLevel: number;

    // Summary
    keyStrengths: string[];
    areasForImprovement: string[];
    recommendation: 'hire' | 'reject' | 'further_review';
  };

  // Real-time events during interview
  events: Array<{
    timestamp: Date;
    type: string;
    severity: 'info' | 'warning' | 'error';
    data: Record<string, any>;
  }>;

  // Interview configuration
  settings: {
    recordVideo: boolean;
    recordAudio: boolean;
    recordScreen: boolean;
    aiAnalysisEnabled: boolean;
    realTimeTranscription: boolean;
    allowPause: boolean;
    maxDuration: number;
  };

  // Performance metrics
  metrics: {
    connectionQuality: number;
    audioQuality: number;
    videoQuality: number;
    latency: number;
    interruptions: number;
  };

  metadata: Record<string, any>;
}

export const InterviewSessionSchema = new Schema<IInterviewSession>({
  interviewId: { type: String, required: true, index: true },
  candidateId: { type: String, required: true, index: true },
  interviewerId: { type: String, index: true },

  status: {
    type: String,
    enum: ['waiting', 'active', 'paused', 'completed', 'aborted'],
    default: 'waiting',
    index: true
  },

  startedAt: { type: Date, required: true },
  endedAt: Date,

  recordings: {
    video: String,
    audio: String,
    screen: String
  },

  transcript: [{
    timestamp: { type: Date, required: true },
    speaker: {
      type: String,
      enum: ['candidate', 'interviewer', 'ai'],
      required: true
    },
    text: { type: String, required: true },
    confidence: { type: Number, min: 0, max: 1 }
  }],

  aiAnalysis: {
    overallScore: { type: Number, min: 0, max: 1, default: 0 },
    confidence: { type: Number, min: 0, max: 1, default: 0 },

    technicalSkills: [{
      skill: { type: String, required: true },
      score: { type: Number, min: 0, max: 1, required: true },
      evidence: [String],
      keyMoments: [{
        timestamp: Date,
        description: String
      }]
    }],

    softSkills: {
      communication: { type: Number, min: 0, max: 1, default: 0 },
      problemSolving: { type: Number, min: 0, max: 1, default: 0 },
      leadership: { type: Number, min: 0, max: 1, default: 0 },
      teamwork: { type: Number, min: 0, max: 1, default: 0 },
      adaptability: { type: Number, min: 0, max: 1, default: 0 }
    },

    emotions: [String],
    sentimentScore: { type: Number, min: -1, max: 1, default: 0 },
    engagementLevel: { type: Number, min: 0, max: 1, default: 0 },

    keyStrengths: [String],
    areasForImprovement: [String],
    recommendation: {
      type: String,
      enum: ['hire', 'reject', 'further_review']
    }
  },

  events: [{
    timestamp: { type: Date, required: true },
    type: { type: String, required: true },
    severity: {
      type: String,
      enum: ['info', 'warning', 'error'],
      default: 'info'
    },
    data: Schema.Types.Mixed
  }],

  settings: {
    recordVideo: { type: Boolean, default: true },
    recordAudio: { type: Boolean, default: true },
    recordScreen: { type: Boolean, default: false },
    aiAnalysisEnabled: { type: Boolean, default: true },
    realTimeTranscription: { type: Boolean, default: true },
    allowPause: { type: Boolean, default: true },
    maxDuration: { type: Number, default: 3600 }
  },

  metrics: {
    connectionQuality: { type: Number, min: 0, max: 1 },
    audioQuality: { type: Number, min: 0, max: 1 },
    videoQuality: { type: Number, min: 0, max: 1 },
    latency: Number,
    interruptions: { type: Number, default: 0 }
  },

  metadata: Schema.Types.Mixed
}, {
  timestamps: true,
  collection: 'interview_sessions',
  toJSON: { virtuals: true, getters: true },
  toObject: { virtuals: true, getters: true },
});

InterviewSessionSchema.path('startedAt').get(toIST);
InterviewSessionSchema.path('endedAt').get(toIST);
InterviewSessionSchema.path('transcript.timestamp').get(toIST);
InterviewSessionSchema.path('events.timestamp').get(toIST);
InterviewSessionSchema.path('aiAnalysis.technicalSkills.keyMoments.timestamp').get(toIST);

// Convert createdAt/updatedAt
InterviewSessionSchema.path('createdAt').get(toIST);
InterviewSessionSchema.path('updatedAt').get(toIST);

// Indexes for performance
InterviewSessionSchema.index({ interviewId: 1, status: 1 });
InterviewSessionSchema.index({ candidateId: 1, createdAt: -1 });
InterviewSessionSchema.index({ status: 1, startedAt: 1 });
InterviewSessionSchema.index({ 'aiAnalysis.overallScore': -1 });

