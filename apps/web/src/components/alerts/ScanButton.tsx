'use client';

import { useEffect, useState, useTransition } from 'react';
import { AutoRefresh } from '@/components/ui/AutoRefresh';
import { Button } from '@/components/ui/Button';
import { startScanAction } from '@/lib/actions';
import styles from './ScanButton.module.css';

const GIVE_UP_MS = 120_000;

type ScanState =
  | { name: 'idle' }
  | { name: 'started'; previousScan: string | null }
  | { name: 'timed_out' }
  | { name: 'failed'; message: string };

function getMessage(state: ScanState, isRunning: boolean): string {
  switch (state.name) {
    case 'idle':
      return '';
    case 'started':
      return isRunning ? 'Checking current lockfiles against OSV.' : 'Scan finished.';
    case 'timed_out':
      return 'The scan is taking longer than usual. Reload this page later.';
    case 'failed':
      return state.message;
  }
}

/** The API answers before the scan ends, so completion shows up as a newer `lastScannedAt`. */
export function ScanButton({ lastScannedAt }: { lastScannedAt: string | null }) {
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
          : { name: 'failed', message: result.message },
      );
    });
  }

  return (
    <div className={styles.scan}>
      <Button disabled={isStarting || isRunning} onClick={handleClick}>
        {isStarting || isRunning ? 'Scanning' : 'Run scan now'}
      </Button>
      <p className={styles.message} role="status">
        {getMessage(state, isRunning)}
      </p>
      {isRunning && <AutoRefresh />}
    </div>
  );
}
