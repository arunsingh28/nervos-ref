import { eq, and, desc, asc, count, gt } from 'drizzle-orm';
import type { Logger } from '@arunify/logger';
import {RoleType} from '@nervos/shared'
import { BaseRepository } from '../../../shared/repo-base';
import crypto from 'crypto';
import { 
  companies,
  companyUsers,
  companyAddresses,
  companyInvitations
} from './schema';
import { users } from '../auth/schema';
import type {
  Company,
  NewCompany,
  CompanyUpdate,
  CompanyUser,
  NewCompanyUser,
  CompanyUserUpdate,
  CompanyAddress,
  NewCompanyAddress,
  CompanyInvitation,
  NewCompanyInvitation,
  CompanyProfile,
  CompanyMember,
  CreateCompanyData,
  InviteUserData,
  CompanyStats,
} from './types';
import { PostgresDatabase } from '../../connection';

export class CompanyRepository extends BaseRepository {
  constructor(private db: PostgresDatabase, logger?: Logger) {
    super(logger);
  }

  // Company operations
  async createCompany(companyData: CreateCompanyData, createdBy: string): Promise<Company> {
    const startTime = this.startTimer();
    
    try {
      const [company] = await this.db.insert(companies).values({
        name: companyData.name,
        email: companyData.email ?? null,
        domain: companyData.domain ?? null,
        website: companyData.website ?? null,
        industry: companyData.industry ?? null,
        size: companyData.size ?? null,
        gstn: companyData.gstn ?? null,
        panNumber: companyData.panNumber ?? null,
        settings: companyData.settings ?? null,
        branding: companyData.branding ?? null,
        createdBy,
      }).returning();

      this.logOperation('INSERT', 'companies', startTime, { 
        companyId: company.id,
        createdBy 
      });

      // Add creator as admin
      await this.addUserToCompany({
        companyId: company.id,
        userId: createdBy,
        role: RoleType.VIEWER,
        acceptedAt: new Date(),
      });

      // Add address if provided
      if (companyData.address) {
        await this.addCompanyAddress({
          companyId: company.id,
          ...companyData.address,
          isPrimary: true,
        });
      }

      this.logger.business('company_created', 'company', company.id, {
        name: company.name,
        domain: company.domain,
        industry: company.industry,
        createdBy,
        hasAddress: !!companyData.address
      });

      return company;
    } catch (error) {
      this.logError('INSERT', 'companies', error, { 
        name: companyData.name,
        createdBy 
      });
      throw error;
    }
  }

  async findCompanyById(id: string): Promise<Company | null> {
    const startTime = this.startTimer();
    
    try {
      const [company] = await this.db
        .select()
        .from(companies)
        .where(and(eq(companies.id, id), eq(companies.isActive, true)))
        .limit(1);
      
      this.logOperation('SELECT', 'companies', startTime, { 
        companyId: id,
        found: !!company 
      });
      
      return company || null;
    } catch (error) {
      this.logError('SELECT', 'companies', error, { companyId: id });
      throw error;
    }
  }

  async findCompanyByDomain(domain: string): Promise<Company | null> {
    const startTime = this.startTimer();
    
    try {
      const [company] = await this.db
        .select()
        .from(companies)
        .where(and(eq(companies.domain, domain), eq(companies.isActive, true)))
        .limit(1);
      
      this.logOperation('SELECT', 'companies', startTime, { 
        domain,
        found: !!company,
        action: 'find_by_domain'
      });
      
      return company || null;
    } catch (error) {
      this.logError('SELECT', 'companies', error, { domain, action: 'find_by_domain' });
      throw error;
    }
  }

  async updateCompany(id: string, companyData: CompanyUpdate): Promise<Company | null> {
    const startTime = this.startTimer();
    
    try {
      const [company] = await this.db
        .update(companies)
        .set({ ...companyData, updatedAt: new Date() })
        .where(eq(companies.id, id))
        .returning();
      
      this.logOperation('UPDATE', 'companies', startTime, { 
        companyId: id,
        updated: !!company 
      });

      if (company) {
        this.logger.business('company_updated', 'company', id, {
          changedFields: Object.keys(companyData),
          name: company.name
        });
      }
      
      return company || null;
    } catch (error) {
      this.logError('UPDATE', 'companies', error, { companyId: id });
      throw error;
    }
  }

  async deactivateCompany(id: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(companies)
        .set({ isActive: false, updatedAt: new Date() })
        .where(eq(companies.id, id));
      
      this.logOperation('UPDATE', 'companies', startTime, { 
        companyId: id,
        action: 'deactivate' 
      });

      this.logger.business('company_deactivated', 'company', id, {
        reason: 'manual_deactivation'
      });
    } catch (error) {
      this.logError('UPDATE', 'companies', error, { companyId: id, action: 'deactivate' });
      throw error;
    }
  }

  async getCompanyProfile(id: string): Promise<CompanyProfile | null> {
    const startTime = this.startTimer();
    
    try {
      const company = await this.findCompanyById(id);
      if (!company) return null;

      const profile: CompanyProfile = {
        id: company.id,
        name: company.name,
        email: company.email,
        domain: company.domain,
        website: company.website,
        industry: company.industry,
        size: company.size,
        isActive: company.isActive || false,
        settings: company.settings,
        branding: company.branding,
        createdAt: company.createdAt,
        updatedAt: company.updatedAt,
      };

      this.logOperation('SELECT', 'companies', startTime, { 
        companyId: id,
        action: 'get_profile'
      });

      return profile;
    } catch (error) {
      this.logError('SELECT', 'companies', error, { companyId: id, action: 'get_profile' });
      throw error;
    }
  }

  // Company user operations
  async addUserToCompany(userData: NewCompanyUser): Promise<CompanyUser> {
    const startTime = this.startTimer();
    
    try {
      const [companyUser] = await this.db.insert(companyUsers).values(userData).returning();
      
      this.logOperation('INSERT', 'company_users', startTime, {
        companyId: userData.companyId,
        userId: userData.userId,
        role: userData.role
      });

      this.logger.business('user_added_to_company', 'company_user', companyUser.id, {
        companyId: userData.companyId,
        userId: userData.userId,
        role: userData.role,
        acceptedAt: userData.acceptedAt
      });
      
      return companyUser;
    } catch (error) {
      this.logError('INSERT', 'company_users', error, {
        companyId: userData.companyId,
        userId: userData.userId
      });
      throw error;
    }
  }

  async findCompanyUser(companyId: string, userId: string): Promise<CompanyUser | null> {
    const startTime = this.startTimer();
    
    try {
      const [companyUser] = await this.db
        .select()
        .from(companyUsers)
        .where(
          and(
            eq(companyUsers.companyId, companyId),
            eq(companyUsers.userId, userId),
            eq(companyUsers.isActive, true)
          )
        )
        .limit(1);
      
      this.logOperation('SELECT', 'company_users', startTime, {
        companyId,
        userId,
        found: !!companyUser
      });
      
      return companyUser || null;
    } catch (error) {
      this.logError('SELECT', 'company_users', error, { companyId, userId });
      throw error;
    }
  }

  async updateCompanyUser(
    companyId: string, 
    userId: string, 
    userData: CompanyUserUpdate
  ): Promise<CompanyUser | null> {
    const startTime = this.startTimer();
    
    try {
      const [companyUser] = await this.db
        .update(companyUsers)
        .set({ ...userData, updatedAt: new Date() })
        .where(
          and(
            eq(companyUsers.companyId, companyId),
            eq(companyUsers.userId, userId)
          )
        )
        .returning();
      
      this.logOperation('UPDATE', 'company_users', startTime, {
        companyId,
        userId,
        updated: !!companyUser
      });

      if (companyUser) {
        this.logger.business('company_user_updated', 'company_user', companyUser.id, {
          companyId,
          userId,
          changedFields: Object.keys(userData)
        });
      }
      
      return companyUser || null;
    } catch (error) {
      this.logError('UPDATE', 'company_users', error, { companyId, userId });
      throw error;
    }
  }

  async removeUserFromCompany(companyId: string, userId: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(companyUsers)
        .set({ isActive: false, updatedAt: new Date() })
        .where(
          and(
            eq(companyUsers.companyId, companyId),
            eq(companyUsers.userId, userId)
          )
        );
      
      this.logOperation('UPDATE', 'company_users', startTime, {
        companyId,
        userId,
        action: 'remove'
      });

      this.logger.business('user_removed_from_company', 'company_user', `${companyId}-${userId}`, {
        companyId,
        userId,
        reason: 'manual_removal'
      });
    } catch (error) {
      this.logError('UPDATE', 'company_users', error, { 
        companyId, 
        userId, 
        action: 'remove' 
      });
      throw error;
    }
  }

  async getCompanyMembers(companyId: string): Promise<CompanyMember[]> {
    const startTime = this.startTimer();
    
    try {
      const members = await this.db
        .select({
          id: companyUsers.id,
          userId: companyUsers.userId,
          userEmail: users.email,
          userName: users.firstName,
          role: companyUsers.role,
          isActive: companyUsers.isActive,
          joinedAt: companyUsers.joinedAt,
          acceptedAt: companyUsers.acceptedAt,
        })
        .from(companyUsers)
        .innerJoin(users, eq(companyUsers.userId, users.id))
        .where(
          and(
            eq(companyUsers.companyId, companyId),
            eq(companyUsers.isActive, true)
          )
        )
        .orderBy(asc(companyUsers.joinedAt));

      const result = members.map(member => ({
        ...member,
        isActive: member.isActive ?? false,
        role: member.role as RoleType,
      }));

      this.logOperation('SELECT', 'company_users', startTime, {
        companyId,
        memberCount: result.length,
        action: 'get_members'
      });

      return result;
    } catch (error) {
      this.logError('SELECT', 'company_users', error, { 
        companyId, 
        action: 'get_members' 
      });
      throw error;
    }
  }

  async getUserCompanies(userId: string): Promise<Company[]> {
    const startTime = this.startTimer();
    
    try {
      const companyList = await this.db
        .select({
          id: companies.id,
          name: companies.name,
          email: companies.email,
          domain: companies.domain,
          website: companies.website,
          industry: companies.industry,
          size: companies.size,
          gstn: companies.gstn,
          panNumber: companies.panNumber,
          settings: companies.settings,
          branding: companies.branding,
          isActive: companies.isActive,
          createdAt: companies.createdAt,
          updatedAt: companies.updatedAt,
          createdBy: companies.createdBy,
        })
        .from(companyUsers)
        .innerJoin(companies, eq(companyUsers.companyId, companies.id))
        .where(
          and(
            eq(companyUsers.userId, userId),
            eq(companyUsers.isActive, true),
            eq(companies.isActive, true)
          )
        )
        .orderBy(asc(companyUsers.joinedAt));

      this.logOperation('SELECT', 'companies', startTime, {
        userId,
        companyCount: companyList.length,
        action: 'get_user_companies'
      });

      return companyList;
    } catch (error) {
      this.logError('SELECT', 'companies', error, { 
        userId, 
        action: 'get_user_companies' 
      });
      throw error;
    }
  }

  // Company address operations
  async addCompanyAddress(addressData: NewCompanyAddress): Promise<CompanyAddress> {
    const startTime = this.startTimer();
    
    try {
      // If this is set as primary, unset other primary addresses
      if (addressData.isPrimary) {
        await this.db
          .update(companyAddresses)
          .set({ isPrimary: false, updatedAt: new Date() })
          .where(eq(companyAddresses.companyId, addressData.companyId));
      }

      const [address] = await this.db.insert(companyAddresses).values(addressData).returning();
      
      this.logOperation('INSERT', 'company_addresses', startTime, {
        companyId: addressData.companyId,
        isPrimary: addressData.isPrimary,
        type: addressData.type
      });

      this.logger.business('company_address_added', 'company_address', address.id, {
        companyId: addressData.companyId,
        isPrimary: addressData.isPrimary,
        type: addressData.type,
        country: addressData.country
      });
      
      return address;
    } catch (error) {
      this.logError('INSERT', 'company_addresses', error, {
        companyId: addressData.companyId
      });
      throw error;
    }
  }

  async getCompanyAddresses(companyId: string): Promise<CompanyAddress[]> {
    const startTime = this.startTimer();
    
    try {
      const addresses = await this.db
        .select()
        .from(companyAddresses)
        .where(
          and(
            eq(companyAddresses.companyId, companyId),
            eq(companyAddresses.isActive, true)
          )
        )
        .orderBy(desc(companyAddresses.isPrimary), asc(companyAddresses.createdAt));

      this.logOperation('SELECT', 'company_addresses', startTime, {
        companyId,
        addressCount: addresses.length
      });

      return addresses;
    } catch (error) {
      this.logError('SELECT', 'company_addresses', error, { companyId });
      throw error;
    }
  }

  // Company invitation operations
  async createInvitation(invitationData: InviteUserData): Promise<CompanyInvitation> {
    const startTime = this.startTimer();
    
    try {
      const token = crypto.randomUUID();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7 days expiry

      const [invitation] = await this.db.insert(companyInvitations).values({
        companyId: invitationData.companyId,
        email: invitationData.email,
        role: invitationData.role,
        token,
        invitedBy: invitationData.invitedBy,
        expiresAt,
      }).returning();

      this.logOperation('INSERT', 'company_invitations', startTime, {
        companyId: invitationData.companyId,
        invitedEmail: invitationData.email,
        role: invitationData.role,
        invitedBy: invitationData.invitedBy
      });

      this.logger.business('company_invitation_created', 'company_invitation', invitation.id, {
        companyId: invitationData.companyId,
        email: invitationData.email,
        role: invitationData.role,
        invitedBy: invitationData.invitedBy,
        expiresAt
      });

      return invitation;
    } catch (error) {
      this.logError('INSERT', 'company_invitations', error, {
        companyId: invitationData.companyId,
        email: invitationData.email
      });
      throw error;
    }
  }

  async findInvitationByToken(token: string): Promise<CompanyInvitation | null> {
    const startTime = this.startTimer();
    
    try {
      const [invitation] = await this.db
        .select()
        .from(companyInvitations)
        .where(
          and(
            eq(companyInvitations.token, token),
            eq(companyInvitations.status, 'pending'),
            gt(companyInvitations.expiresAt, new Date())
          )
        )
        .limit(1);
      
      this.logOperation('SELECT', 'company_invitations', startTime, {
        found: !!invitation,
        action: 'find_by_token'
      });

      if (invitation) {
        this.logger.business('company_invitation_validated', 'company_invitation', invitation.id, {
          companyId: invitation.companyId,
          email: invitation.email
        });
      }
      
      return invitation || null;
    } catch (error) {
      this.logError('SELECT', 'company_invitations', error, { action: 'find_by_token' });
      throw error;
    }
  }

  async acceptInvitation(token: string, userId: string): Promise<CompanyUser | null> {
    const startTime = this.startTimer();
    
    try {
      const invitation = await this.findInvitationByToken(token);
      if (!invitation) return null;

      // Add user to company
      const companyUser = await this.addUserToCompany({
        companyId: invitation.companyId,
        userId,
        role: invitation.role,
        acceptedAt: new Date(),
      });

      // Mark invitation as accepted
      await this.db
        .update(companyInvitations)
        .set({
          status: 'accepted',
          acceptedBy: userId,
          acceptedAt: new Date(),
        })
        .where(eq(companyInvitations.token, token));

      this.logOperation('UPDATE', 'company_invitations', startTime, {
        invitationId: invitation.id,
        action: 'accept',
        userId
      });

      this.logger.business('company_invitation_accepted', 'company_invitation', invitation.id, {
        companyId: invitation.companyId,
        acceptedBy: userId,
        role: invitation.role,
        email: invitation.email
      });

      return companyUser;
    } catch (error) {
      this.logError('UPDATE', 'company_invitations', error, { 
        action: 'accept',
        userId 
      });
      throw error;
    }
  }

  async cancelInvitation(token: string): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      await this.db
        .update(companyInvitations)
        .set({ status: 'cancelled' })
        .where(eq(companyInvitations.token, token));
      
      this.logOperation('UPDATE', 'company_invitations', startTime, {
        action: 'cancel'
      });

      this.logger.business('company_invitation_cancelled', 'company_invitation', token, {
        reason: 'manual_cancellation'
      });
    } catch (error) {
      this.logError('UPDATE', 'company_invitations', error, { action: 'cancel' });
      throw error;
    }
  }

  async getPendingInvitations(companyId: string): Promise<CompanyInvitation[]> {
    const startTime = this.startTimer();
    
    try {
      const invitations = await this.db
        .select()
        .from(companyInvitations)
        .where(
          and(
            eq(companyInvitations.companyId, companyId),
            eq(companyInvitations.status, 'pending'),
            gt(companyInvitations.expiresAt, new Date())
          )
        )
        .orderBy(desc(companyInvitations.createdAt));

      this.logOperation('SELECT', 'company_invitations', startTime, {
        companyId,
        pendingCount: invitations.length,
        action: 'get_pending'
      });

      return invitations;
    } catch (error) {
      this.logError('SELECT', 'company_invitations', error, { 
        companyId, 
        action: 'get_pending' 
      });
      throw error;
    }
  }

  // Analytics and statistics
  async getCompanyStats(companyId: string): Promise<CompanyStats> {
    const startTime = this.startTimer();
    
    try {
      const [memberCount] = await this.db
        .select({ count: count() })
        .from(companyUsers)
        .where(
          and(
            eq(companyUsers.companyId, companyId),
            eq(companyUsers.isActive, true)
          )
        );

      const [pendingInvitations] = await this.db
        .select({ count: count() })
        .from(companyInvitations)
        .where(
          and(
            eq(companyInvitations.companyId, companyId),
            eq(companyInvitations.status, 'pending'),
            gt(companyInvitations.expiresAt, new Date())
          )
        );

      const stats: CompanyStats = {
        totalEmployees: memberCount.count,
        activeJobs: 0, // Will be calculated when job module is implemented
        totalInterviews: 0, // Will be calculated when interview module is implemented
        completedInterviews: 0, // Will be calculated when interview module is implemented
        pendingInvitations: pendingInvitations.count,
      };

      this.logOperation('SELECT', 'companies', startTime, {
        companyId,
        action: 'get_stats',
        memberCount: stats.totalEmployees,
        pendingInvitations: stats.pendingInvitations
      });

      return stats;
    } catch (error) {
      this.logError('SELECT', 'companies', error, { companyId, action: 'get_stats' });
      throw error;
    }
  }

  // Utility methods
  async isUserCompanyAdmin(companyId: string, userId: string): Promise<boolean> {
    const startTime = this.startTimer();
    
    try {
      const companyUser = await this.findCompanyUser(companyId, userId);
      const isAdmin = companyUser?.role === RoleType.COMPANY_ADMIN;
      
      this.logOperation('SELECT', 'company_users', startTime, {
        companyId,
        userId,
        isAdmin,
        action: 'check_admin'
      });
      
      return isAdmin;
    } catch (error) {
      this.logError('SELECT', 'company_users', error, { 
        companyId, 
        userId, 
        action: 'check_admin' 
      });
      throw error;
    }
  }

  async isUserCompanyMember(companyId: string, userId: string): Promise<boolean> {
    const startTime = this.startTimer();
    
    try {
      const companyUser = await this.findCompanyUser(companyId, userId);
      const isMember = companyUser !== null;
      
      this.logOperation('SELECT', 'company_users', startTime, {
        companyId,
        userId,
        isMember,
        action: 'check_membership'
      });
      
      return isMember;
    } catch (error) {
      this.logError('SELECT', 'company_users', error, { 
        companyId, 
        userId, 
        action: 'check_membership' 
      });
      throw error;
    }
  }

  async cleanupExpiredInvitations(): Promise<void> {
    const startTime = this.startTimer();
    
    try {
      const result = await this.db
        .update(companyInvitations)
        .set({ status: 'expired' })
        .where(
          and(
            eq(companyInvitations.status, 'pending'),
            gt(companyInvitations.expiresAt, new Date())
          )
        )
        .returning({ id: companyInvitations.id });

      this.logOperation('UPDATE', 'company_invitations', startTime, {
        action: 'cleanup_expired',
        expiredCount: result.length
      });

      this.logger.info('Company invitations cleanup completed', {
        expiredInvitations: result.length
      });
    } catch (error) {
      this.logError('UPDATE', 'company_invitations', error, { action: 'cleanup_expired' });
      throw error;
    }
  }
}