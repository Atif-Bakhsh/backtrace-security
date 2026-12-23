import Form from 'next/form';
import { ButtonLink } from '@/components/ui/Button';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { useCopy } from '@/i18n/copy';
import { getPathname } from '@/i18n/navigation';
import { buildRepositoryHref } from '@/lib/repository';
import styles from './PackageSearch.module.css';

type PackageSearchProps = { repositoryId: string; search: string };

export function PackageSearch({ repositoryId, search }: PackageSearchProps) {
  const { t, locale } = useCopy();
  const action = getPathname({ href: buildRepositoryHref(repositoryId), locale });
  return (
    <Form key={search} className={styles.form} action={action} role="search" scroll={false}>
      <input type="hidden" name="view" value="packages" />
      <input
        className={styles.input}
        name="search"
        dir="ltr"
        defaultValue={search}
        placeholder="debug"
        aria-label={t('repositories.packages.searchLabel')}
        maxLength={214}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      <SubmitButton
        label={t('repositories.packages.search')}
        pendingLabel={t('repositories.packages.searching')}
      />
      {search && (
        <ButtonLink href={buildRepositoryHref(repositoryId, { view: 'packages' })} scroll={false}>
          {t('repositories.packages.clear')}
        </ButtonLink>
      )}
    </Form>
  );
}
