import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing';

/** Picks the language from the address, then the cookie, then the browser's preference. */
export default createMiddleware(routing);

export const config = { matcher: '/((?!api|_next|.*\\..*).*)' };
