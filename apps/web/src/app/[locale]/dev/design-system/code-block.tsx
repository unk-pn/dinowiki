import { Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Disclosure } from '@/shared/components/ui/disclosure';
import { IconButton } from '@/shared/components/ui/icon-button';

interface CodeBlockProps {
  code: string;
  name: string;
}

export function CodeBlock({ code, name }: CodeBlockProps) {
  const t = useTranslations('Design');
  const [message, setMessage] = useState<'copied' | 'copyFailed' | null>(null);
  async function copy() {
    setMessage(null);
    try {
      await navigator.clipboard.writeText(code);
      setMessage('copied');
    } catch {
      setMessage('copyFailed');
    }
  }
  return (
    <Disclosure
      title={
        <span className="ui-s text-brand-text">
          {t('code')}
          <span className="sr-only"> {name}</span>
        </span>
      }
    >
      <div className="rounded-lg bg-muted">
        <div className="flex items-center justify-between gap-2 ps-4">
          <span className="caption text-muted-foreground" role="status">
            {message ? t(message) : 'JSX'}
          </span>
          <IconButton label={t('copy', { name })} onClick={copy}>
            <Copy aria-hidden="true" />
          </IconButton>
        </div>
        <pre className="overflow-x-auto px-4 pb-4 font-mono text-sm leading-6" tabIndex={0}>
          <code>{code}</code>
        </pre>
      </div>
    </Disclosure>
  );
}
