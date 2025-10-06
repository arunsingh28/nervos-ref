import { GraphQLContext } from '@nervos/shared';
import { CompanyRepository } from '@nervos/database';
import {
  RoleType,
  toRoleType,
  roleToGraphQL,
  graphQLToRole,
  hasAnyRoleInArray,
} from '@nervos/shared';
import {
  CreateCompanyInput,
  UpdateCompanyInput,
  InviteUserInput,
} from '@nervos/graphql-schema';
import { type CreateCompanyData } from '@nervos/database';
import { AuthenticationError, AuthorizationError } from '@nervos/auth';

export const resolver = {
  Query: {
    company: async (
      parent: any,
      args: { id: string },
      context: GraphQLContext
    ) => {
      const { user, logger, postgres } = context;
      const { id } = args;

      try {
        if (!user) {
          throw new AuthenticationError('Authentication required');
        }

        logger.info('Fetching company', {
          companyId: id,
          userId: user.id,
          operation: 'company'
        });

        const companyRepo = new CompanyRepository(postgres, logger);

        const isMember = await companyRepo.isUserCompanyMember(id, user.id);
        if (!isMember) {
          throw new AuthorizationError('Not authorized to view this company');
        }

        const company = await companyRepo.findCompanyById(id);
        if (!company) {
          return null;
        }

        return company;
      } catch (error) {
        logger.error('Failed to fetch company', error as Error, {
          companyId: id,
          userId: user?.id ?? 'anonymous',
          operation: 'company'
        });
        throw error;
      }
    },

    myCompanies: async (
      parent: any,
      args: any,
      context: GraphQLContext
    ) => {
      const { user, logger, postgres } = context;

      try {
        if (!user) {
          throw new AuthenticationError('Authentication required');
        }

        logger.info('Fetching user companies', {
          userId: user.id,
          operation: 'myCompanies'
        });

        const companyRepo = new CompanyRepository(postgres, logger);
        const companies = await companyRepo.getUserCompanies(user.id);

        return companies;
      } catch (error) {
        logger.error('Failed to fetch user companies', error as Error, {
          userId: user?.id ?? 'anonymous',
          operation: 'myCompanies'
        });
        throw error;
      }
    },

    companies: async (
      parent: any,
      args: { limit?: number; offset?: number; search?: string; isActive?: boolean },
      context: GraphQLContext
    ) => {
      const { user, logger, postgres } = context;
      const { limit = 20, offset = 0, search, isActive } = args;

      try {
        if (!user) {
          throw new AuthenticationError('Authentication required');
        }

        // Check if user is super admin using centralized function
        if (!hasAnyRoleInArray(user.roles, [RoleType.SUPER_ADMIN])) {
          throw new AuthorizationError('Super admin access required');
        }

        logger.info('Searching companies', {
          userId: user.id,
          limit,
          offset,
          search,
          isActive,
          operation: 'companies'
        });

        // TODO: Implement search in repository
        return {
          nodes: [],
          totalCount: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        };
      } catch (error) {
        logger.error('Failed to search companies', error as Error, {
          userId: user?.id ?? 'anonymous',
          operation: 'companies'
        });
        throw error;
      }
    },
  },

  Mutation: {
    createCompany: async (
      parent: any,
      args: { input: CreateCompanyInput },
      context: GraphQLContext
    ) => {
      const { user, logger, postgres } = context;
      const { input } = args;

      try {
        if (!user) {
          throw new AuthenticationError('Authentication required');
        }

        logger.info('Creating company', {
          userId: user.id,
          companyName: input.name,
          operation: 'createCompany'
        });

        const companyRepo = new CompanyRepository(postgres, logger);

        if (input.domain) {
          const existingCompany = await companyRepo.findCompanyByDomain(input.domain);
          if (existingCompany) {
            throw new Error('Company with this domain already exists');
          }
        }

        const companyData: CreateCompanyData = {
          name: input.name,
          ...(input.email ? { email: input.email } : {}),
          ...(input.domain ? { domain: input.domain } : {}),
          ...(input.website ? { website: input.website } : {}),
          ...(input.industry ? { industry: input.industry } : {}),
          ...(input.size ? { size: input.size } : {}),
          ...(input.gstn ? { gstn: input.gstn } : {}),
          ...(input.panNumber ? { panNumber: input.panNumber } : {}),
        };

        const company = await companyRepo.createCompany(companyData, user.id);

        logger.business('Company created successfully', 'company', company.id, {
          userId: user.id,
          companyName: company.name,
          operation: 'createCompany'
        });

        return company;
      } catch (error) {
        logger.error('Failed to create company', error as Error, {
          userId: user?.id ?? 'anonymous',
          companyName: input.name,
          operation: 'createCompany'
        });
        throw error;
      }
    },

    updateCompany: async (
      parent: any,
      args: { id: string; input: UpdateCompanyInput },
      context: GraphQLContext
    ) => {
      const { user, logger, postgres } = context;
      const { id, input } = args;

      try {
        if (!user) {
          throw new AuthenticationError('Authentication required');
        }

        logger.info('Updating company', {
          userId: user.id,
          companyId: id,
          operation: 'updateCompany'
        });

        const companyRepo = new CompanyRepository(postgres, logger);

        const isAdmin = await companyRepo.isUserCompanyAdmin(id, user.id);
        if (!isAdmin) {
          throw new AuthorizationError('Admin access required to update company');
        }

        const sanitizedInput = Object.fromEntries(
          Object.entries(input).map(([key, value]) => [key, value === null ? undefined : value])
        );
        
        const company = await companyRepo.updateCompany(id, sanitizedInput);
        if (!company) {
          throw new Error('Company not found');
        }

        logger.business('Company updated successfully', 'company', id, {
          userId: user.id,
          changedFields: Object.keys(input),
          operation: 'updateCompany'
        });

        return company;
      } catch (error) {
        logger.error('Failed to update company', error as Error, {
          userId: user?.id ?? 'anonymous',
          companyId: id,
          operation: 'updateCompany'
        });
        throw error;
      }
    },

    inviteUserToCompany: async (
      parent: any,
      args: { companyId: string; input: InviteUserInput },
      context: GraphQLContext
    ): Promise<boolean> => {
      const { user, logger, postgres } = context;
      const { companyId, input } = args;

      try {
        if (!user) {
          throw new AuthenticationError('Authentication required');
        }

        logger.info('Inviting user to company', {
          userId: user.id,
          companyId,
          inviteeEmail: input.email,
          role: input.role,
          operation: 'inviteUserToCompany'
        });

        const companyRepo = new CompanyRepository(postgres, logger);

        const isAdmin = await companyRepo.isUserCompanyAdmin(companyId, user.id);
        if (!isAdmin) {
          throw new AuthorizationError('Admin access required to invite users');
        }

        // Convert GraphQL role to database RoleType
        const dbRole = graphQLToRole(input.role as any);

        await companyRepo.createInvitation({
          companyId,
          email: input.email,
          role: dbRole,
          invitedBy: user.id,
        });

        logger.business('User invitation created', 'company_invitation', companyId, {
          userId: user.id,
          inviteeEmail: input.email,
          role: input.role,
          operation: 'inviteUserToCompany'
        });

        return true;
      } catch (error) {
        logger.error('Failed to invite user to company', error as Error, {
          userId: user?.id ?? 'anonymous',
          companyId,
          inviteeEmail: input.email,
          operation: 'inviteUserToCompany'
        });
        throw error;
      }
    },

    acceptCompanyInvitation: async (
      parent: any,
      args: { token: string },
      context: GraphQLContext
    ) => {
      const { user, logger, postgres } = context;
      const { token } = args;

      try {
        if (!user) {
          throw new AuthenticationError('Authentication required');
        }

        logger.info('Accepting company invitation', {
          userId: user.id,
          operation: 'acceptCompanyInvitation'
        });

        const companyRepo = new CompanyRepository(postgres, logger);

        const companyUser = await companyRepo.acceptInvitation(token, user.id);
        if (!companyUser) {
          throw new Error('Invalid or expired invitation token');
        }

        logger.business('Company invitation accepted', 'company_user', companyUser.id, {
          userId: user.id,
          companyId: companyUser.companyId,
          role: companyUser.role,
          operation: 'acceptCompanyInvitation'
        });

        const members = await companyRepo.getCompanyMembers(companyUser.companyId);
        const member = members.find(m => m.userId === user.id);

        if (!member) {
          throw new Error('Failed to retrieve company member details');
        }

        return {
          id: member.id,
          role: roleToGraphQL(toRoleType(member.role)) as any,
          isActive: member.isActive,
          joinedAt: member.joinedAt,
          acceptedAt: member.acceptedAt,
          user: user,
        };
      } catch (error) {
        logger.error('Failed to accept company invitation', error as Error, {
          userId: user?.id ?? 'anonymous',
          operation: 'acceptCompanyInvitation'
        });
        throw error;
      }
    },

    removeUserFromCompany: async (
      parent: any,
      args: { companyId: string; userId: string },
      context: GraphQLContext
    ): Promise<boolean> => {
      const { user, logger, postgres } = context;
      const { companyId, userId } = args;

      try {
        if (!user) {
          throw new AuthenticationError('Authentication required');
        }

        logger.info('Removing user from company', {
          requesterId: user.id,
          companyId,
          targetUserId: userId,
          operation: 'removeUserFromCompany'
        });

        const companyRepo = new CompanyRepository(postgres, logger);

        const isAdmin = await companyRepo.isUserCompanyAdmin(companyId, user.id);
        if (!isAdmin) {
          throw new AuthorizationError('Admin access required to remove users');
        }

        if (user.id === userId) {
          throw new Error('Cannot remove yourself from company');
        }

        await companyRepo.removeUserFromCompany(companyId, userId);

        logger.business('User removed from company', 'company_user', `${companyId}-${userId}`, {
          requesterId: user.id,
          companyId,
          removedUserId: userId,
          operation: 'removeUserFromCompany'
        });

        return true;
      } catch (error) {
        logger.error('Failed to remove user from company', error as Error, {
          requesterId: user?.id,
          companyId,
          targetUserId: userId,
          operation: 'removeUserFromCompany'
        });
        throw error;
      }
    },
  },

  Company: {
    members: async (parent: any, args: any, context: GraphQLContext) => {
      const { logger, postgres } = context;

      try {
        const companyRepo = new CompanyRepository(postgres, logger);
        const members = await companyRepo.getCompanyMembers(parent.id);

        return members.map(member => ({
          id: member.id,
          role: roleToGraphQL(toRoleType(member.role)) as any,
          isActive: member.isActive,
          joinedAt: member.joinedAt,
          acceptedAt: member.acceptedAt,
          user: {
            id: member.userId,
            email: member.userEmail,
            firstName: member.userName,
          },
        }));
      } catch (error) {
        logger.error('Failed to resolve company members', error as Error, {
          companyId: parent.id
        });
        return [];
      }
    },

    memberCount: async (parent: any, args: any, context: GraphQLContext) => {
      const { logger, postgres } = context;

      try {
        const companyRepo = new CompanyRepository(postgres, logger);
        const members = await companyRepo.getCompanyMembers(parent.id);
        return members.length;
      } catch (error) {
        logger.error('Failed to resolve member count', error as Error, {
          companyId: parent.id
        });
        return 0;
      }
    },
  },

  CompanyMember: {
    user: async (parent: any, args: any, context: GraphQLContext) => {
      const { logger, postgres } = context;

      try {
        if (parent.user) {
          return parent.user;
        }

        const { AuthRepository } = await import('@nervos/database');
        const authRepo = new AuthRepository(postgres, logger);
        const user = await authRepo.findUserById(parent.userId);

        return user;
      } catch (error) {
        logger.error('Failed to resolve company member user', error as Error, {
          userId: parent.userId
        });
        return null;
      }
    },
  },
};