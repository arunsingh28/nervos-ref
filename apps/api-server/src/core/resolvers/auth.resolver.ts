import type { GraphQLContext } from '@nervos/shared';
import {
    NewUser,
    AuthRepository,
    ConflictError
} from '@nervos/database';
import {
    AuthenticationError,
    ValidationError,
    type KeycloakTokenResponse,
    transformDBUserToGraphQL
} from '@nervos/auth';
import {
    // Import from centralized shared package
    RoleType,
    toRoleType,
    roleToKeycloak,
} from '@nervos/shared';
import { generateSecureToken } from '../../utils/crypto.js';
import { LoginInput, RegisterInput, RefreshTokenInput } from '@nervos/graphql-schema';

export const resolver = {
    Query: {
        authStatus: async (parent: any, args: any, context: GraphQLContext) => {
            const { user, logger, postgres } = context;

            try {
                logger.info('Checking auth status', {
                    userId: user?.id || 'anonymous',
                    operation: 'authStatus'
                });

                let dbUser = null;
                if (user) {
                    const authRepo = new AuthRepository(postgres, logger);
                    dbUser = await authRepo.findUserById(user.id);
                }

                return {
                    isAuthenticated: !!user,
                    user: dbUser,
                    permissions: [],
                    roles: user?.roles || [],
                };
            } catch (error) {
                logger.error('Failed to get auth status', error as Error, {
                    userId: user?.id ?? 'anonymous',
                    operation: 'authStatus'
                });
                throw new Error('Failed to get authentication status');
            }
        },
    },

    Mutation: {
        login: async (parent: any, args: { input: LoginInput }, context: GraphQLContext) => {
            const { logger, postgres, auth } = context;
            const { email, password } = args.input;

            try {
                logger.info('Login attempt', {
                    email,
                    operation: 'login'
                });

                if (!email || !password) {
                    throw new ValidationError('Email and password are required');
                }

                const keycloakClient = auth?.keycloak?.getClient();
                if (!keycloakClient) {
                    throw new Error('Authentication service not available');
                }

                // Authenticate with Keycloak
                const tokenResponse: KeycloakTokenResponse = await keycloakClient.authenticate({
                    username: email,
                    password,
                    grantType: 'password',
                    scope: 'openid profile email'
                });


                const jwtService = auth?.jwt
                if (!jwtService) {
                    throw new Error('JWT service not available');
                }
             
                const keycloakUser = await jwtService.verifyToken(tokenResponse.id_token!);

                // Sync user with local database
                const authRepo = new AuthRepository(postgres, logger);
                let dbUser = await authRepo.findUserById(keycloakUser.id);

                if (!dbUser) {
                    // Convert first Keycloak role to internal RoleType
                    const userRole = keycloakUser.roles.length > 0
                        ? toRoleType(keycloakUser.roles[0], 'keycloak')
                        : RoleType.CANDIDATE;

                    const newUserData: NewUser = {
                        id: keycloakUser.id,
                        email: keycloakUser.email || email,
                        firstName: keycloakUser.firstName || null,
                        lastName: keycloakUser.lastName || null,
                        role: userRole,
                        status: 'active',
                        timezone: 'UTC',
                        locale: 'en',
                        emailVerifiedAt: new Date(),
                    };

                    dbUser = await authRepo.createUser(newUserData);
                } else {
                    await authRepo.updateUser(dbUser.id, {
                        firstName: keycloakUser.firstName || dbUser.firstName,
                        lastName: keycloakUser.lastName || dbUser.lastName,
                    });

                    await authRepo.updateUserLastLogin(dbUser.id);
                    dbUser = await authRepo.findUserById(dbUser.id);
                }

                // Create session
                await authRepo.createSession({
                    userId: dbUser!.id,
                    sessionToken: tokenResponse.access_token,
                    refreshToken: tokenResponse.refresh_token,
                    userAgent: context.request?.headers['user-agent'] || null,
                    ipAddress: context.request?.ip || null,
                    expiresAt: new Date(Date.now() + (tokenResponse.expires_in * 1000)),
                });

                logger.auth('User login successful', email, true, {
                    userId: dbUser!.id,
                    roles: [dbUser!.role],
                    operation: 'login'
                });

                return {
                    success: true,
                    user: transformDBUserToGraphQL(dbUser!),
                    tokens: {
                        accessToken: tokenResponse.id_token,
                        refreshToken: tokenResponse.refresh_token,
                        expiresIn: tokenResponse.expires_in,
                        tokenType: 'Bearer'
                    },
                    message: 'Login successful'
                };

            } catch (error) {
                logger.auth('User login failed', email, false, {
                    error: error instanceof Error ? error.message : String(error),
                    operation: 'login'
                });

                if (error instanceof AuthenticationError || error instanceof ValidationError) {
                    throw error;
                }

                throw new AuthenticationError(error instanceof Error ? error.message : 'Login failed');
            }
        },

        register: async (parent: any, args: { input: RegisterInput }, context: GraphQLContext) => {
            const { logger, postgres, auth } = context;
            const { email, password, firstName, lastName, phoneNumber, timezone, locale } = args.input;

            try {
                logger.info('Registration attempt', {
                    email,
                    operation: 'register'
                });

                if (!email || !password) {
                    throw new ValidationError('Email and password are required');
                }

                const authRepo = new AuthRepository(postgres, logger);
                const existingUser = await authRepo.findUserByEmail(email);

                if (existingUser) {
                    throw new ValidationError('User already exists with this email');
                }

                const keycloakClient = auth?.keycloak?.getClient();
                if (!keycloakClient) {
                    throw new Error('Authentication service not available');
                }

                // Create user in Keycloak
                const keycloakUser = await keycloakClient.createUser({
                    username: email,
                    email,
                    firstName: firstName || '',
                    lastName: lastName || '',
                    enabled: true,
                    emailVerified: false,
                    credentials: [{
                        type: 'password',
                        value: password,
                        temporary: false
                    }],
                });

                if (!keycloakUser.id) {
                    throw new ValidationError('Keycloak user ID is missing');
                }

                // Assign default role in Keycloak (convert to Keycloak format)
                const keycloakRoleName = roleToKeycloak(RoleType.SUPER_ADMIN);
                await keycloakClient.assignRoleToUser(keycloakUser.id, keycloakRoleName as any);

                // Create user in local database
                const newUserData: NewUser = {
                    id: keycloakUser.id,
                    email,
                    firstName: firstName || null,
                    lastName: lastName || null,
                    phoneNumber: phoneNumber || null,
                    role: RoleType.SUPER_ADMIN,
                    status: 'email_unverified',
                    timezone: timezone || 'IST',
                    locale: locale || 'en',
                };

                const dbUser = await authRepo.createUser(newUserData);

                // Create email verification token
                const verificationToken = generateSecureToken();
                await authRepo.createEmailVerification({
                    userId: dbUser.id,
                    token: verificationToken,
                    email: dbUser.email,
                    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
                });

                logger.info('Email verification token created', {
                    userId: dbUser.id,
                });

                logger.auth('User registration successful', email, true, {
                    userId: dbUser.id,
                    operation: 'register'
                });

                // Auto-login
                const tokenResponse = await keycloakClient.authenticate({
                    username: email,
                    password,
                    grantType: 'password',
                    scope: 'openid profile email'
                });

                return {
                    success: true,
                    user: transformDBUserToGraphQL(dbUser!),
                    tokens: {
                        accessToken: tokenResponse.access_token,
                        refreshToken: tokenResponse.refresh_token,
                        expiresIn: tokenResponse.expires_in,
                        tokenType: 'Bearer'
                    },
                    message: 'Registration successful. Please verify your email.'
                };

            } catch (error) {
                logger.auth('User registration failed', email, false, {
                    error: error instanceof Error ? error.message : String(error),
                    operation: 'register'
                });

                if (error instanceof ValidationError || error instanceof AuthenticationError || error instanceof ConflictError) {
                    throw error;
                }

                throw new Error(error instanceof Error ? error.message : 'Registration failed');
            }
        },

        refreshToken: async (parent: any, args: { input: RefreshTokenInput }, context: GraphQLContext) => {
            const { logger, postgres, auth } = context;
            const { refreshToken } = args.input;

            try {
                logger.info('Token refresh attempt', {
                    operation: 'refreshToken'
                });

                if (!refreshToken) {
                    throw new ValidationError('Refresh token is required');
                }

                const authRepo = new AuthRepository(postgres, logger);
                const session = await authRepo.findSessionByRefreshToken(refreshToken);

                if (!session) {
                    throw new AuthenticationError('Invalid refresh token');
                }

                const keycloakClient = auth?.keycloak?.getClient();
                if (!keycloakClient) {
                    throw new Error('Authentication service not available');
                }

                const tokenResponse = await keycloakClient.refreshToken({
                    refreshToken
                });

                // Create new session
                await authRepo.createSession({
                    userId: session.userId,
                    sessionToken: tokenResponse.access_token,
                    refreshToken: tokenResponse.refresh_token,
                    userAgent: session.userAgent,
                    ipAddress: session.ipAddress,
                    expiresAt: new Date(Date.now() + (tokenResponse.expires_in * 1000)),
                });

                await authRepo.deactivateSession(session.sessionToken);

                logger.info('Token refresh successful', {
                    userId: session.userId,
                    operation: 'refreshToken'
                });

                return {
                    accessToken: tokenResponse.access_token,
                    refreshToken: tokenResponse.refresh_token,
                    expiresIn: tokenResponse.expires_in,
                    tokenType: 'Bearer'
                };

            } catch (error) {
                logger.error('Token refresh failed', error as Error, {
                    operation: 'refreshToken'
                });

                if (error instanceof AuthenticationError || error instanceof ValidationError) {
                    throw error;
                }

                throw new AuthenticationError('Token refresh failed');
            }
        },

        logout: async (parent: any, args: any, context: GraphQLContext) => {
            const { user, token, logger, postgres, auth } = context;

            try {
                logger.info('Logout attempt', {
                    userId: user?.id || 'anonymous',
                    operation: 'logout'
                });

                if (!token || !user) {
                    return {
                        success: true,
                        message: 'Already logged out'
                    };
                }

                const authRepo = new AuthRepository(postgres, logger);
                await authRepo.deactivateSession(token);

                const keycloakClient = auth?.keycloak?.getClient();
                if (keycloakClient) {
                    try {
                        await keycloakClient.revokeToken({
                            token,
                            tokenTypeHint: 'access_token'
                        });
                    } catch (error) {
                        logger.warn('Keycloak token revocation failed', {
                            userId: user.id,
                            error: error instanceof Error ? error.message : String(error)
                        });
                    }
                }

                logger.auth('User logout successful', user.id, true, {
                    operation: 'logout'
                });

                return {
                    success: true,
                    message: 'Logout successful'
                };

            } catch (error) {
                logger.error('Logout failed', error as Error, {
                    userId: user?.id ?? 'anonymous',
                    operation: 'logout'
                });

                return {
                    success: true,
                    message: 'Logout completed'
                };
            }
        },

        requestPasswordReset: async (parent: any, args: { email: string }, context: GraphQLContext): Promise<boolean> => {
            const { logger, postgres } = context;
            const { email } = args;

            try {
                logger.info('Password reset request', {
                    email,
                    operation: 'requestPasswordReset'
                });

                const authRepo = new AuthRepository(postgres, logger);
                const user = await authRepo.findUserByEmail(email);

                if (!user) {
                    logger.warn('Password reset requested for non-existent user', { email });
                    return true;
                }

                const resetToken = generateSecureToken();
                await authRepo.createPasswordReset({
                    userId: user.id,
                    token: resetToken,
                    expiresAt: new Date(Date.now() + 1 * 60 * 60 * 1000),
                });

                logger.info('Password reset token created', {
                    userId: user.id,
                    operation: 'requestPasswordReset'
                });

                return true;
            } catch (error) {
                logger.error('Password reset request failed', error as Error, {
                    email,
                    operation: 'requestPasswordReset'
                });
                return false;
            }
        },

        confirmPasswordReset: async (
            parent: any,
            args: { token: string; newPassword: string },
            context: GraphQLContext
        ): Promise<boolean> => {
            const { logger, postgres, auth } = context;
            const { token, newPassword } = args;

            try {
                logger.info('Password reset confirmation', {
                    operation: 'confirmPasswordReset'
                });

                if (!newPassword || newPassword.length < 8) {
                    throw new ValidationError('Password must be at least 8 characters long');
                }

                const authRepo = new AuthRepository(postgres, logger);
                const resetRequest = await authRepo.findPasswordResetByToken(token);

                if (!resetRequest) {
                    throw new ValidationError('Invalid or expired reset token');
                }

                const keycloakClient = auth?.keycloak?.getClient();
                if (keycloakClient) {
                    await keycloakClient.updateUser(resetRequest.userId, {
                        credentials: [{
                            type: 'password',
                            value: newPassword,
                            temporary: false
                        }]
                    });
                }

                await authRepo.markPasswordResetAsUsed(token);
                await authRepo.deactivateAllUserSessions(resetRequest.userId);

                logger.auth('Password reset completed', resetRequest.userId, true, {
                    operation: 'confirmPasswordReset'
                });

                return true;
            } catch (error) {
                logger.error('Password reset confirmation failed', error as Error, {
                    operation: 'confirmPasswordReset'
                });

                if (error instanceof ValidationError) {
                    throw error;
                }

                return false;
            }
        },

        verifyEmail: async (parent: any, args: { token: string }, context: GraphQLContext): Promise<boolean> => {
            const { logger, postgres } = context;
            const { token } = args;

            try {
                logger.info('Email verification attempt', {
                    operation: 'verifyEmail'
                });

                const authRepo = new AuthRepository(postgres, logger);
                const verification = await authRepo.findEmailVerificationByToken(token);

                if (!verification) {
                    throw new ValidationError('Invalid or expired verification token');
                }

                await authRepo.verifyUserEmail(verification.userId);
                await authRepo.markEmailVerificationAsUsed(token);

                logger.auth('Email verification completed', verification.userId, true, {
                    operation: 'verifyEmail'
                });

                return true;
            } catch (error) {
                logger.error('Email verification failed', error as Error, {
                    operation: 'verifyEmail'
                });

                if (error instanceof ValidationError) {
                    throw error;
                }

                return false;
            }
        },

        resendEmailVerification: async (
            parent: any,
            args: { email: string },
            context: GraphQLContext
        ): Promise<boolean> => {
            const { logger, postgres } = context;
            const { email } = args;

            try {
                logger.info('Resend email verification', {
                    email,
                    operation: 'resendEmailVerification'
                });

                const authRepo = new AuthRepository(postgres, logger);
                const user = await authRepo.findUserByEmail(email);

                if (!user) {
                    return true;
                }

                if (user.emailVerifiedAt) {
                    return true;
                }

                const verificationToken = generateSecureToken();
                await authRepo.createEmailVerification({
                    userId: user.id,
                    token: verificationToken,
                    email: user.email,
                    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
                });

                logger.info('Email verification token created', {
                    userId: user.id,
                    operation: 'resendEmailVerification'
                });

                return true;
            } catch (error) {
                logger.error('Resend email verification failed', error as Error, {
                    email,
                    operation: 'resendEmailVerification'
                });
                return false;
            }
        },
    },
};