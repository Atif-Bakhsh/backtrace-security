import Form from 'next/form';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { useCopy } from '@/i18n/copy';
import { getPathname } from '@/i18n/navigation';
import { isolate } from '@/lib/bidi';
import type { IncidentQuery } from '@/lib/query';
import { PackageField } from './PackageField';
import styles from './SearchForm.module.css';

type SearchFormProps = { defaultQuery?: IncidentQuery };

export function SearchForm({ defaultQuery }: SearchFormProps) {
  const { t, locale } = useCopy();
  const { packageName = '', version = '' } = defaultQuery ?? {};
  return (
    // Remounts on a new search so that the fields follow the URL, including back and forward.
    <Form
      key={`${packageName}@${version}`}
      className={styles.form}
      action={getPathname({ href: '/search', locale })}
      role="search"
    >
      <PackageField label={t('search.form.package')} defaultValue={packageName} />
      <label className={styles.field}>
        <span className={styles.label}>{t('search.form.version')}</span>
        <input
          className={styles.input}
          name="version"
          dir="ltr"
          defaultValue={version}
          placeholder={t('search.form.versionExample', {
            version: '4.4.2',
            range: isolate('>=4.4.0 <4.4.3', locale),
          })}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </label>
      <SubmitButton label={t('search.form.submit')} pendingLabel={t('search.form.pending')} />
    </Form>
  );
}
