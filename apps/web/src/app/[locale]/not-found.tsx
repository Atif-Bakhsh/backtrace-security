import { ButtonLink } from '@/components/ui/Button';
import { useCopy } from '@/i18n/copy';

export default function NotFound() {
  const { t } = useCopy();
  return (
    <div className="container page">
      <h1 className="pageTitle">{t('common.notFound.title')}</h1>
      <p className="pageIntro">{t('common.notFound.body')}</p>
      <p style={{ marginTop: 24 }}>
        <ButtonLink href="/search">{t('common.notFound.action')}</ButtonLink>
      </p>
    </div>
  );
}
