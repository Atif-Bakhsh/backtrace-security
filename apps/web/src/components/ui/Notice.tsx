import type { ReactNode } from 'react';
import { useTranslations } from 'next-intl';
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

export function ErrorNotice({ error }: { error: ApiError }) {
  const t = useTranslations(`common.errors.${error.code}`);
  return (
    <Notice title={t('title')} role="alert">
      <p>{t('body')}</p>
    </Notice>
  );
}
