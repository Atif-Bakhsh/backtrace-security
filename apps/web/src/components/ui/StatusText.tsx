import type { ReactNode } from 'react';
import styles from './StatusText.module.css';

type StatusTextProps = {
  tone: 'neutral' | 'present' | 'resolved' | 'pending';
  children: ReactNode;
};

export function StatusText({ tone, children }: StatusTextProps) {
  return <span className={`${styles.status} ${styles[tone] ?? ''}`}>{children}</span>;
}
