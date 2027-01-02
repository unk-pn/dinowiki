import { getTranslations } from 'next-intl/server';

import { Credits } from '@/features/credits';

export async function generateMetadata({ params }: PageProps<'/[locale]/credits'>) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Credits' });
  return { title: t('title') + ' · DinoWiki', description: t('description') };
}
export default function CreditsPage() {
  return <Credits />;
}
