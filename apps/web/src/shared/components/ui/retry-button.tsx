import type { ReactNode } from 'react';

import { Button } from './button';

interface RetryButtonProps {
  onRetry: () => void;
  disabled?: boolean;
  children: ReactNode;
}

export function RetryButton({ onRetry, disabled, children }: RetryButtonProps) {
  return (
    <Button type="button" variant="outline" disabled={disabled} onClick={onRetry}>
      {children}
    </Button>
  );
}
