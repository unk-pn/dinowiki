import type { ComponentProps } from 'react';

import { Link } from '@/i18n/navigation';
import { cn } from '@/shared/lib/utils';

type TextLinkProps = ComponentProps<'a'> &
  Pick<ComponentProps<typeof Link>, 'prefetch' | 'onNavigate'> & { href: string };

export function TextLink({ href, className, prefetch, onNavigate, ...props }: TextLinkProps) {
  const classes = cn('text-link', className);
  if (href.startsWith('/') && !href.startsWith('//')) {
    return (
      <Link
        {...props}
        href={href}
        className={classes}
        {...(prefetch !== undefined && { prefetch })}
        {...(onNavigate && { onNavigate })}
      />
    );
  }
  return <a {...props} href={href} className={classes} />;
}
