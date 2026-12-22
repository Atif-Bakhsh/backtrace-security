'use client';

import { useFormStatus } from 'react-dom';
import { Button } from './Button';

type SubmitButtonProps = { label: string; pendingLabel: string };

export function SubmitButton({ label, pendingLabel }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="primary" disabled={pending}>
      {pending ? pendingLabel : label}
    </Button>
  );
}
