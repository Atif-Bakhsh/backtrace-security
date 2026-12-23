import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

/** Use these instead of next/link and next/navigation, so that links keep the language. */
export const { Link, getPathname, redirect, usePathname, useRouter } = createNavigation(routing);
