import type { ComponentProps } from 'react';
import { Link } from '@/i18n/navigation';
import styles from './Button.module.css';

type Variant = 'primary' | 'secondary';

const getClassName = (variant: Variant) =>
  variant === 'primary' ? `${styles.button} ${styles.primary}` : styles.button;

type ButtonProps = Omit<ComponentProps<'button'>, 'className'> & { variant?: Variant };

export function Button({ variant = 'secondary', type = 'button', ...props }: ButtonProps) {
  return <button {...props} type={type} className={getClassName(variant)} />;
}

type ButtonLinkProps = Omit<ComponentProps<typeof Link>, 'className'> & { variant?: Variant };

export function ButtonLink({ variant = 'secondary', ...props }: ButtonLinkProps) {
  return <Link {...props} className={getClassName(variant)} />;
}
