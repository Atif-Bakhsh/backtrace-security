import type { PaginationQueryDto } from './pagination-query.dto';

export type Page<T> = {
  items: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
};

export function pageOf<T>(items: T[], total: number, { page, limit }: PaginationQueryDto): Page<T> {
  return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}
