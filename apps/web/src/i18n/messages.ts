import type en from '../../messages/en';
import type { Locale } from './routing';

export type Messages = typeof en;

const LOADERS: Record<Locale, () => Promise<{ default: Messages }>> = {
  en: () => import('../../messages/en'),
  ar: () => import('../../messages/ar'),
};

export async function loadMessages(locale: Locale): Promise<Messages> {
  return (await LOADERS[locale]()).default;
}

/** Only what client components say. The rest is rendered on the server and never sent as data. */
export function forBrowser({ alerts, common, repositories, search, timeline }: Messages) {
  return {
    alerts: { scan: alerts.scan },
    common,
    repositories: { add: repositories.add },
    search: { report: search.report },
    timeline,
  };
}
