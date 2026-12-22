'use client';

import { useActionState } from 'react';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { addRepositoryAction } from '@/lib/actions';
import styles from './AddRepositoryForm.module.css';

export function AddRepositoryForm() {
  const [state, formAction] = useActionState(addRepositoryAction, { status: 'idle' });
  const hasError = state.status === 'error';

  return (
    <form action={formAction} noValidate>
      <label className={styles.label} htmlFor="repository-url">
        Add a public GitHub repository
      </label>
      <div className={styles.row}>
        <input
          key={hasError ? state.url : ''}
          className={styles.input}
          id="repository-url"
          name="url"
          type="url"
          defaultValue={hasError ? state.url : ''}
          placeholder="https://github.com/owner/name"
          aria-invalid={hasError}
          aria-describedby="repository-url-message"
          autoComplete="off"
          spellCheck={false}
        />
        <SubmitButton label="Add repository" pendingLabel="Adding" />
      </div>
      <p className={styles.message} id="repository-url-message" role="status">
        {state.status === 'idle'
          ? 'Read-only. Lockfiles are parsed as data and nothing is installed.'
          : `${hasError ? 'Not added. ' : ''}${state.message}`}
      </p>
    </form>
  );
}
