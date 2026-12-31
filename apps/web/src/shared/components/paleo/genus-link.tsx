import type { ComponentProps } from 'react';

import { Link } from '@/i18n/navigation';
import { TextLink } from '@/shared/components/ui/text-link';

type GenusLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & {
  genus: string;
  variant?: 'text' | 'unstyled';
} & ({ tab?: 'taxonomy'; stage?: never } | { tab: 'time'; stage: string });

export function GenusLink({ genus, tab, stage, variant = 'text', ...props }: GenusLinkProps) {
  let href = '/catalog/' + encodeURIComponent(genus);
  if (tab) href += '?tab=' + tab;
  if (tab === 'time') href += '&stage=' + encodeURIComponent(stage);
  const link = <Link {...props} href={href} />;
  return variant === 'text' ? <TextLink asChild>{link}</TextLink> : link;
}
