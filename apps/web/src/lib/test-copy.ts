import { createTranslator } from 'next-intl';
import type { Copy } from '@/i18n/copy';
import arabic from '../../messages/ar';
import english from '../../messages/en';

/** The real messages, so tests also notice a sentence that no longer reads well. */
export const en: Copy = {
  t: createTranslator({ locale: 'en', messages: english }) as Copy['t'],
  locale: 'en',
};
export const ar: Copy = {
  t: createTranslator({ locale: 'ar', messages: arabic }) as Copy['t'],
  locale: 'ar',
};
