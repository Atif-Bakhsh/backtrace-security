import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import styles from './ExternalLink.module.css';

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className={styles.link} href={href} rel="noreferrer">
      {children}
      <ArrowUpRight className={styles.icon} size={13} aria-hidden />
    </a>
  );
}
