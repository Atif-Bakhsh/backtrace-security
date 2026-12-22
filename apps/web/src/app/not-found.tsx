import type { Metadata } from 'next';
import { ButtonLink } from '@/components/ui/Button';

export const metadata: Metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="container page">
      <h1 className="pageTitle">There is nothing at this address</h1>
      <p className="pageIntro">
        The page may have moved, or the repository may have been removed from Backtrace.
      </p>
      <p style={{ marginTop: 24 }}>
        <ButtonLink href="/search">Go to search</ButtonLink>
      </p>
    </div>
  );
}
