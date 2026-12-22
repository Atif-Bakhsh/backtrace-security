import { searchIncidents } from '@/lib/api/client';
import type { Exposure } from '@/lib/api/types';
import { SAMPLE_INCIDENT, SAMPLE_STAYS } from '@/lib/sample-exposures';
import { toStay } from '@/lib/timeline/scale';

const MAX_STAYS = 5;

export type LandingExample = {
  incident: Exposure[];
  incidentTime: number;
  stays: Exposure[];
  now: number;
};

const byIntroduction = (a: Exposure, b: Exposure) =>
  Date.parse(a.introduced.committedAt) - Date.parse(b.introduced.committedAt);

/** The middle of the window in which every exposure was present, or the latest arrival. */
function getSharedMoment(exposures: Exposure[]): number {
  const stays = exposures.map(toStay);
  const start = Math.max(...stays.map((stay) => stay.start));
  const end = Math.min(...stays.map((stay) => stay.end ?? Infinity));
  return Number.isFinite(end) && end > start ? (start + end) / 2 : start;
}

/** Two sample repositories that met the September 2025 npm incident, read from the live API. */
export async function getLandingExample(): Promise<LandingExample> {
  const [debug, chalk] = await Promise.all([
    searchIncidents('debug'),
    searchIncidents('chalk', '5.6.1'),
  ]);
  const inRepository = (name: string) => (exposure: Exposure) =>
    exposure.repository.fullName === name;

  const storefront = debug.ok ? debug.data.matches.filter(inRepository('demo/storefront')) : [];
  const bookingApi = chalk.ok ? chalk.data.matches.filter(inRepository('demo/booking-api')) : [];
  const compromised = storefront.filter(({ version }) => version === '4.4.2');
  const isComplete = compromised.length > 0 && bookingApi.length > 0;

  const incident = isComplete
    ? [...bookingApi, ...compromised].sort(byIntroduction)
    : SAMPLE_INCIDENT;
  const stays = isComplete ? storefront.sort(byIntroduction).slice(-MAX_STAYS) : SAMPLE_STAYS;

  return { incident, incidentTime: getSharedMoment(incident), stays, now: Date.now() };
}
