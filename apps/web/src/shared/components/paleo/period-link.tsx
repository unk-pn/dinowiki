import type { ComponentProps } from 'react';

import { Link } from '@/i18n/navigation';
import { TextLink } from '@/shared/components/ui/text-link';

type PeriodLinkProps = Omit<ComponentProps<typeof Link>, 'href'> & { interval: string };

export function PeriodLink({ interval, ...props }: PeriodLinkProps) {
  return (
    <TextLink asChild>
      <Link {...props} href={'/periods#from=genus&layer=' + encodeURIComponent(interval)} />
    </TextLink>
  );
}
