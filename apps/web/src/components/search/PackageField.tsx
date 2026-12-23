'use client';

import { useEffect, useId, useState } from 'react';
import styles from './SearchForm.module.css';

const DEBOUNCE_MS = 150;

async function fetchSuggestions(prefix: string, signal: AbortSignal): Promise<string[]> {
  const response = await fetch(`/api/packages?${new URLSearchParams({ prefix })}`, { signal });
  const { items } = (await response.json()) as { items: string[] };
  return items;
}

type PackageFieldProps = { label: string; defaultValue: string };

export function PackageField({ label, defaultValue }: PackageFieldProps) {
  const listId = useId();
  const [prefix, setPrefix] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);

  useEffect(() => {
    if (!prefix) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      // Suggestions are a convenience. Without them the field is still a plain text field.
      fetchSuggestions(prefix, controller.signal).then(setSuggestions, () => {});
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [prefix]);

  return (
    <label className={styles.field}>
      <span className={styles.label}>{label}</span>
      <input
        className={styles.input}
        name="package"
        dir="ltr"
        list={listId}
        defaultValue={defaultValue}
        onChange={(event) => {
          const value = event.target.value.trim();
          setPrefix(value);
          if (!value) setSuggestions([]);
        }}
        placeholder="debug"
        required
        maxLength={214}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
      />
      <datalist id={listId}>
        {suggestions.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </label>
  );
}
