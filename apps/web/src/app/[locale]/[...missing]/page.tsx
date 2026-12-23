import { notFound } from 'next/navigation';

/** Unknown addresses reach the translated not-found page instead of the framework's own. */
export default function MissingPage() {
  notFound();
}
