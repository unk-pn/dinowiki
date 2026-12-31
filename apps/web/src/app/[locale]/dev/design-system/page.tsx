import { notFound } from 'next/navigation';

// Load the client references before Next.js validates the route in development.
const guide = process.env.NODE_ENV === 'development' ? import('./design-guide') : null;

export default async function DesignSystem({ params }: PageProps<'/[locale]/dev/design-system'>) {
  if (!guide) notFound();
  const [{ locale }, { DesignGuide }] = await Promise.all([params, guide]);
  return <DesignGuide locale={locale} />;
}
