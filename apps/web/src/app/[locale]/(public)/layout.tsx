import { AppShell } from '../shell/app-shell';

export default async function PublicLayout({ children, params }: LayoutProps<'/[locale]'>) {
  const { locale } = await params;
  return <AppShell locale={locale}>{children}</AppShell>;
}
