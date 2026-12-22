import type { ReactNode } from 'react';
import type { ApiError } from '@/lib/api/client';
import styles from './Notice.module.css';

type NoticeProps = { title: string; children: ReactNode; role?: 'alert' };

export function Notice({ title, children, role }: NoticeProps) {
  return (
    <div className={styles.notice} role={role}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.body}>{children}</div>
    </div>
  );
}

const ERROR_TITLES: Partial<Record<ApiError['code'], string>> = {
  API_UNAVAILABLE: 'Backtrace is offline',
  INVALID_VERSION_RANGE: 'That version cannot be read',
  VALIDATION_FAILED: 'That search cannot be run',
  RATE_LIMITED: 'Too many requests',
  SERVICE_UNAVAILABLE: 'Backtrace is temporarily unavailable',
};

export function ErrorNotice({ error }: { error: ApiError }) {
  return (
    <Notice title={ERROR_TITLES[error.code] ?? 'Something went wrong'} role="alert">
      <p>{error.message}</p>
    </Notice>
  );
}
