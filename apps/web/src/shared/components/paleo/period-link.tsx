import type { ComponentProps } from 'react';

import { TextLink } from '@/shared/components/ui/text-link';

type PeriodLinkProps = Omit<ComponentProps<typeof TextLink>, 'href'> & { interval: string };

export function PeriodLink({ interval, ...props }: PeriodLinkProps) {
  return <TextLink {...props} href={'/periods#from=genus&layer=' + encodeURIComponent(interval)} />;
}
