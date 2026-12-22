import Form from 'next/form';
import { SubmitButton } from '@/components/ui/SubmitButton';
import type { IncidentQuery } from '@/lib/query';
import styles from './SearchForm.module.css';

type SearchFormProps = { defaultQuery?: IncidentQuery };

export function SearchForm({ defaultQuery }: SearchFormProps) {
  const { packageName = '', version = '' } = defaultQuery ?? {};
  return (
    // Remounts on a new search so that the fields follow the URL, including back and forward.
    <Form key={`${packageName}@${version}`} className={styles.form} action="/search" role="search">
      <label className={styles.field}>
        <span className={styles.label}>Package</span>
        <input
          className={styles.input}
          name="package"
          defaultValue={packageName}
          placeholder="debug"
          required
          maxLength={214}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </label>
      <label className={styles.field}>
        <span className={styles.label}>Version or range (optional)</span>
        <input
          className={styles.input}
          name="version"
          defaultValue={version}
          placeholder="4.4.2 or >=4.4.0 <4.4.3"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
        />
      </label>
      <SubmitButton label="Search history" pendingLabel="Searching" />
    </Form>
  );
}
