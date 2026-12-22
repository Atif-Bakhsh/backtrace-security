'use client';

import { Button } from '@/components/ui/Button';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container page" role="alert">
      <h1 className="pageTitle">This page failed to load</h1>
      <p className="pageIntro">Nothing was changed. Try again, or come back in a few minutes.</p>
      <p style={{ marginTop: 24 }}>
        <Button onClick={reset}>Try again</Button>
      </p>
    </div>
  );
}
