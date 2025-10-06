import { model } from 'mongoose';
import { InterviewSessionSchema, type IInterviewSession } from './schema.js';

export const InterviewSession = model<IInterviewSession>('InterviewSession', InterviewSessionSchema);

export type { IInterviewSession };


