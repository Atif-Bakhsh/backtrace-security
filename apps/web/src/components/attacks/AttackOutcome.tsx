import { StatusText } from '@/components/ui/StatusText';
import { useCopy } from '@/i18n/copy';
import type { Verdict } from '@/lib/api/types';

const TONES = { exposed: 'present', previously_exposed: 'neutral' } as const;

/** `isCertain` is false when part of the history could not be searched. */
type AttackOutcomeProps = { verdict: Verdict; isCertain?: boolean };

export function AttackOutcome({ verdict, isCertain = false }: AttackOutcomeProps) {
  const { t } = useCopy();
  const tone = verdict === 'no_match' ? (isCertain ? 'resolved' : 'neutral') : TONES[verdict];
  return <StatusText tone={tone}>{t(`overview.attacks.${verdict}`)}</StatusText>;
}
