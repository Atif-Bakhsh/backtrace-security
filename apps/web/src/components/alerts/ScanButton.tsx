'use client';

import { useEffect, useState, useTransition } from 'react';
import { AutoRefresh } from '@/components/ui/AutoRefresh';
import { Button } from '@/components/ui/Button';
import { useCopy, type Copy } from '@/i18n/copy';
import type { ApiError } from '@/lib/api/client';
import { startScanAction } from '@/lib/actions';
import styles from './ScanButton.module.css';

const GIVE_UP_MS = 120_000;

type ScanState =
  | { name: 'idle' }
  | { name: 'started'; previousScan: string | null }
  | { name: 'timed_out' }
  | { name: 'failed'; code: ApiError['code'] };

function getMessage(state: ScanState, isRunning: boolean, { t }: Copy): string {
  switch (state.name) {
    case 'idle':
      return '';
    case 'started':
      return t(`alerts.scan.${isRunning ? 'checking' : 'finished'}`);
    case 'timed_out':
      return t('alerts.scan.slow');
    case 'failed':
      return t(`common.errors.${state.code}.body`);
  }
}

/** The API answers before the scan ends, so completion shows up as a newer `lastScannedAt`. */
export function ScanButton({ lastScannedAt }: { lastScannedAt: string | null }) {
  const copy = useCopy();
  const { t } = copy;
  const [state, setState] = useState<ScanState>({ name: 'idle' });
  const [isStarting, startTransition] = useTransition();
  const isRunning = state.name === 'started' && state.previousScan === lastScannedAt;

  useEffect(() => {
    if (!isRunning) return;
    const timer = setTimeout(() => setState({ name: 'timed_out' }), GIVE_UP_MS);
    return () => clearTimeout(timer);
  }, [isRunning]);

  function handleClick() {
    startTransition(async () => {
      const result = await startScanAction();
      setState(
        result.ok
          ? { name: 'started', previousScan: lastScannedAt }
          : { name: 'failed', code: result.code },
      );
    });
  }

  return (
    <div className={styles.scan}>
      <Button disabled={isStarting || isRunning} onClick={handleClick}>
        {isStarting || isRunning ? t('alerts.scan.running') : t('alerts.scan.run')}
      </Button>
      <p className={styles.message} role="status">
        {getMessage(state, isRunning, copy)}
      </p>
      {isRunning && <AutoRefresh />}
    </div>
  );
}
