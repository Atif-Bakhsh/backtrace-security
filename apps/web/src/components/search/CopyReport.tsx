'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useCopy } from '@/i18n/copy';
import styles from './CopyReport.module.css';

/** Takes the finished text, so the browser does not need the code that writes it. */
export function CopyReport({ report }: { report: string }) {
  const { t } = useCopy();
  const [outcome, setOutcome] = useState<'copied' | 'refused'>();

  async function handleClick() {
    try {
      await navigator.clipboard.writeText(report);
      setOutcome('copied');
    } catch {
      setOutcome('refused');
    }
  }

  return (
    <div className={styles.copy}>
      <div className={styles.action}>
        <Button onClick={handleClick}>{t('search.report.copy')}</Button>
        <p className={styles.outcome} role="status">
          {outcome && t(`search.report.${outcome}`)}
        </p>
      </div>
      {outcome === 'refused' && (
        <textarea
          className={styles.text}
          dir="auto"
          readOnly
          rows={10}
          value={report}
          aria-label={t('search.report.text')}
          onFocus={(event) => event.target.select()}
        />
      )}
    </div>
  );
}
