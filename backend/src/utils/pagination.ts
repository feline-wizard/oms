const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const FILTER_OPERATORS = [
  'contains',
  'startsWith',
  'endsWith',
  'gt',
  'gte',
  'lt',
  'lte',
  'in',
  'not',
] as const;

type FilterOperator = (typeof FILTER_OPERATORS)[number] | 'equals';

export interface OffsetPaginationParams {
  page?: number;
  limit?: number;
}

export interface CursorPaginationParams<CursorType = string> {
  cursor?: CursorType;
  limit?: number;
}

export interface OffsetPaginatedResult<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface CursorPaginatedResult<T, CursorType = string> {
  data: T[];
  meta: {
    nextCursor: CursorType | null;
    hasNextPage: boolean;
    limit: number;
  };
}

export function applyOffsetPagination(params: OffsetPaginationParams = {}) {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, params.limit ?? DEFAULT_LIMIT));

  return {
    skip: (page - 1) * limit,
    take: limit,
  };
}

export function applyCursorPagination<CursorType = string>(
  params: CursorPaginationParams<CursorType> = {}
) {
  const limit = Math.min(MAX_LIMIT, Math.max(1, params.limit ?? DEFAULT_LIMIT));

  if (params.cursor) {
    return {
      cursor: { id: params.cursor },
      skip: 1,
      take: limit,
    };
  }

  return { take: limit };
}

export function buildOffsetResult<T>(
  data: T[],
  total: number,
  params: OffsetPaginationParams = {}
): OffsetPaginatedResult<T> {
  const page = Math.max(1, params.page ?? 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, params.limit ?? DEFAULT_LIMIT));
  const totalPages = Math.ceil(total / limit);

  return {
    data,
    meta: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
}

export function buildCursorResult<T extends { id: CursorType }, CursorType = string>(
  data: T[],
  params: CursorPaginationParams<CursorType> = {}
): CursorPaginatedResult<T, CursorType> {
  const limit = Math.min(MAX_LIMIT, Math.max(1, params.limit ?? DEFAULT_LIMIT));
  const hasNextPage = data.length === limit;
  const nextCursor = hasNextPage && data.length > 0 ? data[data.length - 1].id : null;

  return {
    data,
    meta: {
      nextCursor,
      hasNextPage,
      limit,
    },
  };
}

function parseFieldAndOperator(key: string): { field: string; operator: FilterOperator } {
  for (const op of FILTER_OPERATORS) {
    const suffix = `_${op}`;
    if (key.endsWith(suffix)) {
      return { field: key.slice(0, -suffix.length), operator: op };
    }
  }
  return { field: key, operator: 'equals' };
}

function coerceValue(value: string, operator: FilterOperator): unknown {
  if (value === 'true') return true;
  if (value === 'false') return false;

  if (operator === 'in') {
    return value.split(',').map((v) => coerceValue(v.trim(), 'equals'));
  }

  const num = Number(value);
  if (!Number.isNaN(num) && value.trim() !== '') {
    return num;
  }

  return value;
}

export function buildWhereClause<T extends Record<string, unknown>>(
  query: Record<string, string | string[] | undefined>,
  allowedFields: string[]
): T {
  const where: Record<string, unknown> = {};

  for (const [key, rawValue] of Object.entries(query)) {
    if (rawValue === undefined) continue;

    const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;
    if (!value) continue;

    const { field, operator } = parseFieldAndOperator(key);

    if (!allowedFields.includes(field)) continue;

    const coercedValue = coerceValue(value, operator);

    if (!where[field]) {
      where[field] = {};
    }

    (where[field] as Record<string, unknown>)[operator] = coercedValue;
  }

  return where as T;
}

export interface SearchOptions {
  contains?: string[];
  fullText?: string[];
}

export function buildSearch(
  query: string | undefined,
  options: SearchOptions
): Record<string, unknown> | null {
  if (!query || !query.trim()) {
    return null;
  }

  const term = query.trim();
  const conditions: Record<string, unknown>[] = [];

  if (options.contains) {
    for (const field of options.contains) {
      conditions.push({
        [field]: { contains: term, mode: 'insensitive' },
      });
    }
  }

  if (options.fullText) {
    const fullTextTerms = term
      .split(/\s+/)
      .filter((t) => t.length > 0)
      .join(' & ');

    for (const field of options.fullText) {
      conditions.push({
        [field]: { search: fullTextTerms },
      });
    }
  }

  if (conditions.length === 0) {
    return null;
  }

  return { OR: conditions };
}
