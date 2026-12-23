'use client';

import { useActionState, type ReactNode } from 'react';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { useCopy } from '@/i18n/copy';
import { addRepositoryAction, type AddRepositoryState } from '@/lib/actions';
import styles from './AddRepositoryForm.module.css';

function FormMessage({ state }: { state: AddRepositoryState }) {
  const { t } = useCopy();
  switch (state.status) {
    case 'idle':
      return t('repositories.add.hint');
    case 'error':
      return t('repositories.add.failed', { reason: t(`common.errors.${state.code}.body`) });
    default:
      return t.rich(`repositories.add.${state.status}`, {
        repository: state.fullName,
        name: (chunks: ReactNode) => <bdi>{chunks}</bdi>,
      });
  }
}

export function AddRepositoryForm() {
  const { t } = useCopy();
  const [state, formAction] = useActionState(addRepositoryAction, { status: 'idle' });
  const hasError = state.status === 'error';

  return (
    <form action={formAction} noValidate>
      <label className={styles.label} htmlFor="repository-url">
        {t('repositories.add.label')}
      </label>
      <div className={styles.row}>
        <input
          key={hasError ? state.url : ''}
          className={styles.input}
          id="repository-url"
          name="url"
          type="url"
          dir="ltr"
          defaultValue={hasError ? state.url : ''}
          placeholder="https://github.com/owner/name"
          aria-invalid={hasError}
          aria-describedby="repository-url-message"
          autoComplete="off"
          spellCheck={false}
        />
        <SubmitButton
          label={t('repositories.add.submit')}
          pendingLabel={t('repositories.add.pending')}
        />
      </div>
      <p className={styles.message} id="repository-url-message" role="status">
        <FormMessage state={state} />
      </p>
    </form>
  );
}
