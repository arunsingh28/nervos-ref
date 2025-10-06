export interface DatabaseHealth {
  postgres: boolean;
  mongodb: boolean;
}

export interface PaginationOptions {
  limit: number;
  offset: number;
}

export interface SortOptions {
  field: string;
  direction: 'asc' | 'desc';
}

export interface SearchOptions extends PaginationOptions, SortOptions {
  filters?: Record<string, any>;
  search?: string;
}

// Common response types
export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasNext: boolean;
  hasPrev: boolean;
}
