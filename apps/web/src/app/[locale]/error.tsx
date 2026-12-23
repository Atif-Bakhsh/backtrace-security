'use client';

import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/Button';

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('common.failed');
  return (
    <div className="container page" role="alert">
      <h1 className="pageTitle">{t('title')}</h1>
      <p className="pageIntro">{t('body')}</p>
      <p style={{ marginTop: 24 }}>
        <Button onClick={reset}>{t('action')}</Button>
      </p>
    </div>
  );
}
