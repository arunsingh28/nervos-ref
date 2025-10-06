export interface WhitelistConfig {
  queries: string[];
  mutations: string[];
  fragments?: string[];
}

/**
 * Default whitelist configuration
 * Operations that don't require authentication
 */
export const DEFAULT_AUTH_WHITELIST: WhitelistConfig = {
  queries: [
    'health',           // Health check
    'authStatus',       // Check auth status (returns public info)
    '__schema',         // GraphQL introspection
    '__type',           // GraphQL introspection
  ],
  mutations: [
    "refreshToken",    // Token refresh
    'login',                     // User login
    'register',                  // User registration
    'requestPasswordReset',      // Password reset request
    'confirmPasswordReset',      // Password reset confirmation
    'verifyEmail',               // Email verification
    'resendEmailVerification',   // Resend email verification
  ],
  fragments: [
    // Add any public fragments if needed
  ]
};

/**
 * Custom whitelist for different environments
 */
export const DEVELOPMENT_WHITELIST: WhitelistConfig = {
  ...DEFAULT_AUTH_WHITELIST,
  queries: [
    ...DEFAULT_AUTH_WHITELIST.queries,
    'users',            // Allow user listing in development
    'user',             // Allow user fetching in development
  ],
  mutations: [
    ...DEFAULT_AUTH_WHITELIST.mutations,
    // Add development-only mutations if needed
  ]
};

/**
 * Check if a GraphQL operation should bypass authentication
 */
export function isOperationWhitelisted(
  operationName: string | undefined,
  operationType: 'query' | 'mutation' | 'subscription',
  fieldName?: string,
  whitelist: WhitelistConfig = DEFAULT_AUTH_WHITELIST
): boolean {
  // Allow introspection queries
  if (operationName?.startsWith('IntrospectionQuery') ||
    fieldName?.startsWith('__')) {
    return true;
  }

  // Check by field name (most common case)
  if (fieldName) {
    switch (operationType) {
      case 'query':
        return whitelist.queries.includes(fieldName);
      case 'mutation':
        return whitelist.mutations.includes(fieldName);
      case 'subscription':
        // Add subscription whitelist if needed
        return false;
      default:
        return false;
    }
  }

  // Check by operation name as fallback
  if (operationName) {
    return [...whitelist.queries, ...whitelist.mutations].includes(operationName);
  }

  return false;
}

/**
 * Parse GraphQL document to extract operation info
 */
export function parseGraphQLOperation(source: string): {
  operationType: 'query' | 'mutation' | 'subscription' | null;
  operationName?: string;
  fieldNames: string[];
} {
  try {
    // Simple regex-based parsing for operation type and name
    const operationMatch = source.match(/(query|mutation|subscription)\s+(\w+)?/);
    const operationType = operationMatch?.[1] as 'query' | 'mutation' | 'subscription' || null;
    const operationName = operationMatch?.[2];

    // Extract field names (simple extraction)
    const fieldMatches = source.match(/{\s*(\w+)/g);
    const fieldNames = fieldMatches?.map(match => match.replace(/[{}]/g, '').trim()) || [];

    return {
      operationType,
      ...(operationName !== undefined ? { operationName } : {}),
      fieldNames,
    };
  } catch (error) {
    return {
      operationType: null,
      fieldNames: [],
    };
  }
}

/**
 * Environment-based whitelist selector
 */
export function getWhitelistForEnvironment(): WhitelistConfig {
  const env = process.env.NODE_ENV || 'development';

  switch (env) {
    case 'development':
      return DEVELOPMENT_WHITELIST;
    case 'test':
      return {
        ...DEFAULT_AUTH_WHITELIST,
        queries: [...DEFAULT_AUTH_WHITELIST.queries, 'testQuery'],
        mutations: [...DEFAULT_AUTH_WHITELIST.mutations, 'testMutation']
      };
    case 'production':
    default:
      return DEFAULT_AUTH_WHITELIST;
  }
}

/**
 * Custom whitelist builder
 */
export class WhitelistBuilder {
  private config: WhitelistConfig;

  constructor(baseConfig: WhitelistConfig = DEFAULT_AUTH_WHITELIST) {
    this.config = {
      queries: [...baseConfig.queries],
      mutations: [...baseConfig.mutations],
      fragments: [...(baseConfig.fragments || [])],
    };
  }

  addQuery(queryName: string): this {
    if (!this.config.queries.includes(queryName)) {
      this.config.queries.push(queryName);
    }
    return this;
  }

  addMutation(mutationName: string): this {
    if (!this.config.mutations.includes(mutationName)) {
      this.config.mutations.push(mutationName);
    }
    return this;
  }

  addQueries(queryNames: string[]): this {
    queryNames.forEach(name => this.addQuery(name));
    return this;
  }

  addMutations(mutationNames: string[]): this {
    mutationNames.forEach(name => this.addMutation(name));
    return this;
  }

  removeQuery(queryName: string): this {
    this.config.queries = this.config.queries.filter(name => name !== queryName);
    return this;
  }

  removeMutation(mutationName: string): this {
    this.config.mutations = this.config.mutations.filter(name => name !== mutationName);
    return this;
  }

  build(): WhitelistConfig {
    return { ...this.config };
  }
}

/**
 * Whitelist validation utilities
 */
export const WhitelistUtils = {
  /**
   * Validate whitelist configuration
   */
  validate(config: WhitelistConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!Array.isArray(config.queries)) {
      errors.push('queries must be an array');
    }

    if (!Array.isArray(config.mutations)) {
      errors.push('mutations must be an array');
    }

    // Check for duplicates
    const allOperations = [...config.queries, ...config.mutations];
    const duplicates = allOperations.filter((item, index) => allOperations.indexOf(item) !== index);

    if (duplicates.length > 0) {
      errors.push(`Duplicate operations found: ${duplicates.join(', ')}`);
    }

    return {
      valid: errors.length === 0,
      errors
    };
  },

  /**
   * Merge multiple whitelist configurations
   */
  merge(...configs: WhitelistConfig[]): WhitelistConfig {
    return configs.reduce((merged, config) => ({
      queries: [...new Set([...merged.queries, ...config.queries])],
      mutations: [...new Set([...merged.mutations, ...config.mutations])],
      fragments: [...new Set([...(merged.fragments || []), ...(config.fragments || [])])],
    }), { queries: [], mutations: [], fragments: [] });
  },

  /**
   * Log whitelist configuration
   */
  logConfig(config: WhitelistConfig, logger: any) {
    logger.info('Auth whitelist configuration', {
      queries: config.queries,
      mutations: config.mutations,
      fragments: config.fragments || [],
      total: config.queries.length + config.mutations.length + (config.fragments?.length || 0)
    });
  }
};
