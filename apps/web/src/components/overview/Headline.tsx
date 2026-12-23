import type { OverviewSummary } from '@/lib/overview';
import styles from './Headline.module.css';

export function Headline({ summary }: { summary: OverviewSummary }) {
  return (
    <>
      <h1 className={`pageTitle ${styles.headline}`} data-verdict={summary.verdict}>
        {summary.headline}
      </h1>
      <p className="pageIntro">{summary.note}</p>
    </>
  );
}
