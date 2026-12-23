'use client';

import { useTransition } from 'react';
import { useRouter } from '@/i18n/navigation';
import styles from './FindingsFilters.module.css';

type Option = { value: string; label: string; href: string };
type FilterSelectProps = { label: string; value: string; options: Option[] };

export function FilterSelect({ label, value, options }: FilterSelectProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleChange(selected: string) {
    const option = options.find((candidate) => candidate.value === selected);
    if (option) startTransition(() => router.push(option.href, { scroll: false }));
  }

  return (
    <label className={styles.filter} aria-busy={isPending}>
      <span>{label}</span>
      <select
        className={styles.select}
        value={value}
        onChange={(event) => handleChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
