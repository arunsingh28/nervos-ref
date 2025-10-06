import { eq, and, gt, desc, isNull } from 'drizzle-orm';
import type { Logger } from '@arunify/logger';
import { BaseRepository } from '../../../shared/repo-base';
import { 
  users, 
  userSessions, 
  passwordResets, 
  emailVerifications, 
  authAuditLogs 
} from './schema.js';
import type {
  User,
  NewUser,
  UserUpdate,
  UserSession,
  NewUserSession,
  PasswordReset,
  NewPasswordReset,
  EmailVerification,
  NewEmailVerification,
  AuthAuditLog,
  NewAuthAuditLog,
  UserProfile,
  RoleType,
} from './types';
import { PostgresDatabase } from '../../connection';

export class AuthRepository extends BaseRepository {
  constructor(private db: PostgresDatabase, logger?: Logger) { 
    super(logger);
  }


  async listUsers(limit: number, offset: number): Promise<any[]> {
    // Replace with your actual query logic
    const result = await this.db
      .select()
      .from(users)
      .orderBy(desc(users.createdAt))
      .limit(limit)
      .offset(offset);
    return result;
  }

  // User operations
  async createUser(userData: NewUser): Promise<User> {
    const startTime = this.startTimer();
    
    try {
      const [user] = await this.db.insert(users).values(userData).returning();
      
      this.logOperation('INSERT', 'users', startTime, { userId: user.id });
      this.logger.business('user_created', 'user', user.id, { 
        email: user.email,
        role: user.role 
      });
      
      return user;
    } catch (error) {
      this.logError('INSERT', 'users', error, { email: userData.email });
      throw error;
    }
  }

  async findUserById(id: string): Promise<User | null> {
    const startTime = this.startTimer();
    
    try {
      const [user] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);
      
      this.logOperation('SELECT', 'users', startTime, { userId: id, found: !!user });
      return user || null;
    } catch (error) {
      this.logError('SELECT', 'users', error, { userId: id });
      throw error;
    }
  }

  async findUserByEmail(email: string): Promise<User | null> {
    const startTime = this.startTimer();
    
    try {
      const [user] = await this.db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      
      this.logOperation('SELECT', 'users', startTime, { email, found: !!user });
      return user || null;
    } catch (error) {
      this.logError('SELECT', 'users', error, { email });
      throw error;
    }
  }

  async updateUser(id: string, userData: UserUpdate): Promise<User | null> {
    const startTime = this.startTimer();
    
    try {
      const [user] = await this.db
        .update(users)
        .set({ ...userData, updatedAt: new Date() })
        .where(eq(users.id, id))
        .returning();
      
      this.logOperation('UPDATE', 'users', startTime, { userId: id, updated: !!user });
      
      if (user) {
        this.logger.business('user_updated', 'user', id, { 
          changedFields: Object.keys(userData) 
        });
      }
      
      return user || null;
    } catch (error) {
      this.logError('UPDATE', 'users', error, { userId: id });
      throw error;
    }
  }

  async updateUserLastLogin(id: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(users)
        .set({ lastLoginAt: new Date(), updatedAt: new Date() })
        .where(eq(users.id, id));
      
      this.logOperation('UPDATE', 'users', startTime, { userId: id, action: 'last_login' });
      this.logger.auth('login', id, true, { action: 'last_login_update' });
    } catch (error) {
      this.logError('UPDATE', 'users', error, { userId: id, action: 'last_login' });
      throw error;
    }
  }

  async verifyUserEmail(id: string): Promise<User | null> {
    const startTime = this.startTimer();
    
    try {
      const [user] = await this.db
        .update(users)
        .set({ 
          emailVerifiedAt: new Date(), 
          status: 'active',
          updatedAt: new Date() 
        })
        .where(eq(users.id, id))
        .returning();
      
      this.logOperation('UPDATE', 'users', startTime, { userId: id, action: 'email_verify' });
      
      if (user) {
        this.logger.auth('email_verified', id, true);
        this.logger.business('user_email_verified', 'user', id, {
          email: user.email,
          newStatus: user.status
        });
      }
      
      return user || null;
    } catch (error) {
      this.logError('UPDATE', 'users', error, { userId: id, action: 'email_verify' });
      throw error;
    }
  }

  // Session operations
  async createSession(sessionData: NewUserSession): Promise<UserSession> {
    const startTime = this.startTimer();
    
    try {
      const [session] = await this.db.insert(userSessions).values(sessionData).returning();
      
      this.logOperation('INSERT', 'user_sessions', startTime, { 
        userId: sessionData.userId,
        sessionId: session.id 
      });
      
      this.logger.auth('session_created', sessionData.userId, true, {
        sessionId: session.id,
        expiresAt: session.expiresAt
      });
      
      return session;
    } catch (error) {
      this.logError('INSERT', 'user_sessions', error, { userId: sessionData.userId });
      throw error;
    }
  }

  async findSessionByToken(sessionToken: string): Promise<UserSession | null> {
    const startTime = this.startTimer();
    
    try {
      const [session] = await this.db
        .select()
        .from(userSessions)
        .where(
          and(
            eq(userSessions.sessionToken, sessionToken),
            eq(userSessions.isActive, true),
            gt(userSessions.expiresAt, new Date())
          )
        )
        .limit(1);
      
      this.logOperation('SELECT', 'user_sessions', startTime, { 
        found: !!session,
        action: 'find_by_token'
      });
      
      if (session) {
        this.logger.auth('session_validated', session.userId, true, {
          sessionId: session.id
        });
      }
      
      return session || null;
    } catch (error) {
      this.logError('SELECT', 'user_sessions', error, { action: 'find_by_token' });
      throw error;
    }
  }

  async findSessionByRefreshToken(refreshToken: string): Promise<UserSession | null> {
    const startTime = this.startTimer();
    
    try {
      const [session] = await this.db
        .select()
        .from(userSessions)
        .where(
          and(
            eq(userSessions.refreshToken, refreshToken),
            eq(userSessions.isActive, true),
            gt(userSessions.expiresAt, new Date())
          )
        )
        .limit(1);
      
      this.logOperation('SELECT', 'user_sessions', startTime, { 
        found: !!session,
        action: 'find_by_refresh_token'
      });
      
      if (session) {
        this.logger.auth('refresh_token_validated', session.userId, true, {
          sessionId: session.id
        });
      }
      
      return session || null;
    } catch (error) {
      this.logError('SELECT', 'user_sessions', error, { action: 'find_by_refresh_token' });
      throw error;
    }
  }

  async updateSessionActivity(sessionToken: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(userSessions)
        .set({ updatedAt: new Date() })
        .where(eq(userSessions.sessionToken, sessionToken));
      
      this.logOperation('UPDATE', 'user_sessions', startTime, { action: 'update_activity' });
    } catch (error) {
      this.logError('UPDATE', 'user_sessions', error, { action: 'update_activity' });
      throw error;
    }
  }

  async deactivateSession(sessionToken: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(userSessions)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(userSessions.sessionToken, sessionToken));
      
      this.logOperation('UPDATE', 'user_sessions', startTime, { action: 'deactivate' });
      this.logger.auth('session_deactivated', 'unknown', true, { action: 'logout' });
    } catch (error) {
      this.logError('UPDATE', 'user_sessions', error, { action: 'deactivate' });
      throw error;
    }
  }

  async deactivateAllUserSessions(userId: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(userSessions)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(userSessions.userId, userId));
      
      this.logOperation('UPDATE', 'user_sessions', startTime, { 
        userId,
        action: 'deactivate_all' 
      });
      
      this.logger.auth('all_sessions_deactivated', userId, true, {
        reason: 'security_logout'
      });
    } catch (error) {
      this.logError('UPDATE', 'user_sessions', error, { userId, action: 'deactivate_all' });
      throw error;
    }
  }

  // Password reset operations
  async createPasswordReset(resetData: NewPasswordReset): Promise<PasswordReset> {
    const startTime = this.startTimer();
    
    try {
      const [reset] = await this.db.insert(passwordResets).values(resetData).returning();
      
      this.logOperation('INSERT', 'password_resets', startTime, { 
        userId: resetData.userId,
        resetId: reset.id 
      });
      
      this.logger.auth('password_reset_created', resetData.userId, true, {
        resetId: reset.id,
        expiresAt: reset.expiresAt
      });
      
      return reset;
    } catch (error) {
      this.logError('INSERT', 'password_resets', error, { userId: resetData.userId });
      throw error;
    }
  }

  async findPasswordResetByToken(token: string): Promise<PasswordReset | null> {
    const startTime = this.startTimer();
    
    try {
      const [reset] = await this.db
        .select()
        .from(passwordResets)
        .where(
          and(
            eq(passwordResets.token, token),
            gt(passwordResets.expiresAt, new Date()),
            isNull(passwordResets.usedAt)
          )
        )
        .limit(1);
      
      this.logOperation('SELECT', 'password_resets', startTime, { 
        found: !!reset,
        action: 'find_by_token'
      });
      
      if (reset) {
        this.logger.auth('password_reset_token_validated', reset.userId, true, {
          resetId: reset.id
        });
      } else {
        this.logger.auth('password_reset_token_invalid', 'unknown', false, {
          reason: 'token_not_found_or_expired'
        });
      }
      
      return reset || null;
    } catch (error) {
      this.logError('SELECT', 'password_resets', error, { action: 'find_by_token' });
      throw error;
    }
  }

  async markPasswordResetAsUsed(token: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(passwordResets)
        .set({ usedAt: new Date() })
        .where(eq(passwordResets.token, token));
      
      this.logOperation('UPDATE', 'password_resets', startTime, { action: 'mark_used' });
      this.logger.auth('password_reset_completed', 'unknown', true);
    } catch (error) {
      this.logError('UPDATE', 'password_resets', error, { action: 'mark_used' });
      throw error;
    }
  }

  // Email verification operations
  async createEmailVerification(verificationData: NewEmailVerification): Promise<EmailVerification> {
    const startTime = this.startTimer();
    
    try {
      const [verification] = await this.db.insert(emailVerifications).values(verificationData).returning();
      
      this.logOperation('INSERT', 'email_verifications', startTime, { 
        userId: verificationData.userId,
        verificationId: verification.id 
      });
      
      this.logger.auth('email_verification_created', verificationData.userId, true, {
        verificationId: verification.id,
        email: verificationData.email
      });
      
      return verification;
    } catch (error) {
      this.logError('INSERT', 'email_verifications', error, { userId: verificationData.userId });
      throw error;
    }
  }

  async findEmailVerificationByToken(token: string): Promise<EmailVerification | null> {
    const startTime = this.startTimer();
    
    try {
      const [verification] = await this.db
        .select()
        .from(emailVerifications)
        .where(
          and(
            eq(emailVerifications.token, token),
            gt(emailVerifications.expiresAt, new Date()),
            isNull(emailVerifications.verifiedAt)
          )
        )
        .limit(1);
      
      this.logOperation('SELECT', 'email_verifications', startTime, { 
        found: !!verification,
        action: 'find_by_token'
      });
      
      if (verification) {
        this.logger.auth('email_verification_token_validated', verification.userId, true, {
          verificationId: verification.id
        });
      } else {
        this.logger.auth('email_verification_token_invalid', 'unknown', false, {
          reason: 'token_not_found_or_expired'
        });
      }
      
      return verification || null;
    } catch (error) {
      this.logError('SELECT', 'email_verifications', error, { action: 'find_by_token' });
      throw error;
    }
  }

  async markEmailVerificationAsUsed(token: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(emailVerifications)
        .set({ verifiedAt: new Date() })
        .where(eq(emailVerifications.token, token));
      
      this.logOperation('UPDATE', 'email_verifications', startTime, { action: 'mark_verified' });
      this.logger.auth('email_verification_completed', 'unknown', true);
    } catch (error) {
      this.logError('UPDATE', 'email_verifications', error, { action: 'mark_verified' });
      throw error;
    }
  }

  // Audit log operations
  async createAuditLog(logData: NewAuthAuditLog): Promise<AuthAuditLog> {
    const startTime = this.startTimer();
    
    try {
      const [log] = await this.db.insert(authAuditLogs).values(logData).returning();
      
      this.logOperation('INSERT', 'auth_audit_logs', startTime, { 
        action: logData.action,
        userId: logData.userId 
      });
      
      return log;
    } catch (error) {
      this.logError('INSERT', 'auth_audit_logs', error, { action: logData.action });
      throw error;
    }
  }

  async getAuditLogsByUser(userId: string, limit = 50): Promise<AuthAuditLog[]> {
    const startTime = this.startTimer();
    
    try {
      const logs = await this.db
        .select()
        .from(authAuditLogs)
        .where(eq(authAuditLogs.userId, userId))
        .orderBy(desc(authAuditLogs.createdAt))
        .limit(limit);
      
      this.logOperation('SELECT', 'auth_audit_logs', startTime, { 
        userId,
        resultCount: logs.length,
        action: 'get_user_logs'
      });
      
      return logs;
    } catch (error) {
      this.logError('SELECT', 'auth_audit_logs', error, { userId, action: 'get_user_logs' });
      throw error;
    }
  }

  // Helper methods
  async getUserProfile(id: string): Promise<UserProfile | null> {
    const startTime = this.startTimer();
    
    try {
      const user = await this.findUserById(id);
      if (!user) return null;

      const profile: UserProfile = {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phoneNumber: user.phoneNumber,
        avatarUrl: user.avatarUrl,
        role: user.role as RoleType,
        status: user.status,
        timezone: user.timezone ?? '',
        locale: user.locale ?? '',
        emailVerifiedAt: user.emailVerifiedAt,
        lastLoginAt: user.lastLoginAt,
        createdAt: user.createdAt,
      };

      this.logOperation('SELECT', 'users', startTime, { userId: id, action: 'get_profile' });
      return profile;
    } catch (error) {
      this.logError('SELECT', 'users', error, { userId: id, action: 'get_profile' });
      throw error;
    }
  }

  async cleanupExpiredTokens(): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      const now = new Date();
      
      // Cleanup expired sessions
      const expiredSessions = await this.db
        .update(userSessions)
        .set({ isActive: false })
        .where(gt(userSessions.expiresAt, now))
        .returning({ count: userSessions.id });
      
      // Delete old password reset tokens
      const deletedResets = await this.db
        .delete(passwordResets)
        .where(gt(passwordResets.expiresAt,now))
        .returning({ count: passwordResets.id });
      
      // Delete old email verification tokens
      const deletedVerifications = await this.db
        .delete(emailVerifications)
        .where(gt(emailVerifications.expiresAt, now))
        .returning({ count: emailVerifications.id });
      
      this.logOperation('CLEANUP', 'auth_tokens', startTime, {
        expiredSessions: expiredSessions.length,
        deletedResets: deletedResets.length,
        deletedVerifications: deletedVerifications.length
      });
      
      this.logger.info('Auth token cleanup completed', {
        expiredSessions: expiredSessions.length,
        deletedResets: deletedResets.length,
        deletedVerifications: deletedVerifications.length
      });
      
    } catch (error) {
      this.logError('CLEANUP', 'auth_tokens', error);
      throw error;
    }
  }
}