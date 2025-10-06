import { ResolverContext } from '@nervos/shared';
import { AuthRepository } from '@nervos/database';
import {
  RoleType,
  toRoleType,
  toUserStatus,
  roleToGraphQL,
  userStatusToGraphQL,
  graphQLToRole,
  graphQLToUserStatus,
  hasAnyRoleInArray,
} from '@nervos/shared';
import {
  User,
  CreateUserInput,
  UpdateUserInput,
  UserConnection,
  QueryUsersArgs,
} from '@nervos/graphql-schema';

// ============================================
// Auth Helper Functions
// ============================================

function requireAuth(context: ResolverContext): void {
  if (!context.user) {
    throw new Error('Authentication required');
  }
}

function getUserId(context: ResolverContext): string | null {
  return context.user?.id || null;
}

function getUserRole(context: ResolverContext): RoleType | null {
  if (!context.user?.roles || context.user.roles.length === 0) {
    return null;
  }
  return toRoleType(context.user.roles[0]);
}

function requireAnyRole(context: ResolverContext, roles: RoleType[]): void {
  requireAuth(context);
  
  const userRoles = context.user?.roles || [];
  if (!hasAnyRoleInArray(userRoles, roles)) {
    throw new Error(`Required role not found. Need one of: ${roles.join(', ')}`);
  }
}

function requireSelfOrAdmin(context: ResolverContext, targetUserId: string): void {
  requireAuth(context);

  const currentUserId = getUserId(context);

  if (currentUserId === targetUserId) {
    return;
  }

  const userRoles = context.user?.roles || [];
  if (hasAnyRoleInArray(userRoles, [RoleType.SUPER_ADMIN, RoleType.COMPANY_ADMIN])) {
    return;
  }

  throw new Error('Access denied: Can only access own data or requires admin role');
}

// ============================================
// Helper to transform DB user to GraphQL User
// ============================================

function transformDBUserToGraphQL(dbUser: any): User {
  return {
    id: dbUser.id,
    email: dbUser.email,
    firstName: dbUser.firstName ?? undefined,
    lastName: dbUser.lastName ?? undefined,
    phoneNumber: dbUser.phoneNumber ?? undefined,
    role: roleToGraphQL(toRoleType(dbUser.role)) as any,
    status: userStatusToGraphQL(toUserStatus(dbUser.status)) as any,
    timezone: dbUser.timezone || 'UTC',
    locale: dbUser.locale || 'en',
    avatarUrl: dbUser.avatarUrl ?? undefined,
    createdAt: dbUser.createdAt,
    updatedAt: dbUser.updatedAt,
    lastLoginAt: dbUser.lastLoginAt ?? undefined,
    emailVerifiedAt: dbUser.emailVerifiedAt ?? undefined,
  };
}

// ============================================
// Resolvers
// ============================================

export const resolvers = {
  Query: {
    me: async (
      _parent: any,
      _args: any,
      context: ResolverContext,
    ): Promise<User | null> => {
      try {
        requireAuth(context);

        const userId = getUserId(context);
        if (!userId) {
          return null;
        }

        const authRepository = new AuthRepository(context.postgres, context.logger);
        const dbUser = await authRepository.findUserById(userId);

        if (!dbUser) {
          throw new Error('User not found in database');
        }

        context.logger.info('Retrieved current user profile', {
          userId,
          requestId: context.requestId,
        });

        return transformDBUserToGraphQL(dbUser);
      } catch (error) {
        const userIdForLog = getUserId(context);
        context.logger.error(
          'Error retrieving user profile',
          error as Error,
          userIdForLog
            ? { userId: userIdForLog, requestId: context.requestId }
            : { requestId: context.requestId }
        );
        throw error;
      }
    },

    user: async (
      _parent: any,
      args: { id: string },
      context: ResolverContext,
    ): Promise<User | null> => {
      try {
        requireSelfOrAdmin(context, args.id);

        const authRepository = new AuthRepository(context.postgres, context.logger);
        const dbUser = await authRepository.findUserById(args.id);

        if (!dbUser) {
          return null;
        }

        context.logger.info('Retrieved user by ID', {
          targetUserId: args.id,
          requesterId: getUserId(context),
          requestId: context.requestId,
        });

        return transformDBUserToGraphQL(dbUser);
      } catch (error) {
        context.logger.error('Error retrieving user by ID', error as Error, {
          targetUserId: args.id,
          requesterId: getUserId(context),
          requestId: context.requestId,
        });
        throw error;
      }
    },

    users: async (
      _parent: any,
      args: QueryUsersArgs,
      context: ResolverContext,
    ): Promise<UserConnection> => {
      try {
        requireAnyRole(context, [RoleType.SUPER_ADMIN, RoleType.COMPANY_ADMIN]);

        const { limit = 20, offset = 0 } = args;
        const authRepository = new AuthRepository(context.postgres, context.logger);

        const users = await authRepository.listUsers(limit as number, offset as number);
        const totalCount = users.length;

        context.logger.info('Retrieved users list', {
          count: users.length,
          args,
          requesterId: getUserId(context),
          requestId: context.requestId,
        });

        return {
          nodes: users.map(transformDBUserToGraphQL),
          totalCount,
          hasNextPage: (Number(offset) + Number(limit)) < totalCount,
          hasPreviousPage: Number(offset) > 0,
        };
      } catch (error) {
        context.logger.error('Error retrieving users list', error as Error, {
          args,
          requesterId: getUserId(context),
          requestId: context.requestId,
        });
        throw error;
      }
    },
  },

  Mutation: {
    createUser: async (
      _parent: any,
      args: { input: CreateUserInput },
      context: ResolverContext,
    ): Promise<User> => {
      try {
        requireAnyRole(context, [RoleType.SUPER_ADMIN, RoleType.COMPANY_ADMIN]);

        const { input } = args;
        const authRepository = new AuthRepository(context.postgres, context.logger);

        // Convert GraphQL role enum to database RoleType
        const dbRole = input.role ? graphQLToRole(input.role) : RoleType.CANDIDATE;

        const dbUser = await authRepository.createUser({
          email: input.email,
          firstName: input.firstName || null,
          lastName: input.lastName || null,
          phoneNumber: input.phoneNumber || null,
          role: dbRole,
          status: 'email_unverified',
          timezone: input.timezone || 'IST',
          locale: input.locale || 'en',
        });

        context.logger.info('Created new user', {
          newUserId: dbUser.id,
          email: input.email,
          role: input.role,
          createdBy: getUserId(context),
          requestId: context.requestId,
        });

        return transformDBUserToGraphQL(dbUser);
      } catch (error) {
        context.logger.error('Error creating user', error as Error, {
          email: args.input.email,
          createdBy: getUserId(context),
          requestId: context.requestId,
        });
        throw error;
      }
    },

    updateUser: async (
      _parent: any,
      args: { id: string; input: UpdateUserInput },
      context: ResolverContext,
    ): Promise<User> => {
      try {
        requireSelfOrAdmin(context, args.id);

        const authRepository = new AuthRepository(context.postgres, context.logger);
        const updatedUser = await authRepository.updateUser(args.id, args.input);

        if (!updatedUser) {
          throw new Error('User not found');
        }

        context.logger.info('Updated user', {
          targetUserId: args.id,
          changes: Object.keys(args.input),
          updatedBy: getUserId(context),
          requestId: context.requestId,
        });

        return transformDBUserToGraphQL(updatedUser);
      } catch (error) {
        context.logger.error('Error updating user', error as Error, {
          targetUserId: args.id,
          updatedBy: getUserId(context),
          requestId: context.requestId,
        });
        throw error;
      }
    },

    updateUserStatus: async (
      _parent: any,
      args: { id: string; status: any },
      context: ResolverContext,
    ): Promise<User> => {
      try {
        requireAnyRole(context, [RoleType.SUPER_ADMIN, RoleType.COMPANY_ADMIN]);

        const authRepository = new AuthRepository(context.postgres, context.logger);
        
        // Convert GraphQL status enum to database format
        const dbStatus = graphQLToUserStatus(args.status);

        const updatedUser = await authRepository.updateUser(args.id, {
          status: dbStatus,
        });

        if (!updatedUser) {
          throw new Error('User not found');
        }

        context.logger.info('Updated user status', {
          targetUserId: args.id,
          newStatus: args.status,
          updatedBy: getUserId(context),
          requestId: context.requestId,
        });

        return transformDBUserToGraphQL(updatedUser);
      } catch (error) {
        context.logger.error('Error updating user status', error as Error, {
          targetUserId: args.id,
          status: args.status,
          updatedBy: getUserId(context),
          requestId: context.requestId,
        });
        throw error;
      }
    },
  },
};