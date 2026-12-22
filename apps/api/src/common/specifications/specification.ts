import type { ObjectLiteral, SelectQueryBuilder } from 'typeorm';

/** One reusable filter or ordering rule for a list query. */
export interface Specification<T extends ObjectLiteral> {
  apply(query: SelectQueryBuilder<T>): void;
}

export function applySpecifications<T extends ObjectLiteral>(
  query: SelectQueryBuilder<T>,
  specifications: Specification<T>[],
): SelectQueryBuilder<T> {
  for (const specification of specifications) specification.apply(query);
  return query;
}
