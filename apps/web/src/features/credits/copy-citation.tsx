'use client';
import { Copy } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';

import { Button } from '@/shared/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/shared/components/ui/dialog';

import { citation } from './citation';
import { styles as s } from './styles';

export function CopyCitation() {
  const t = useTranslations('Credits');
  const button = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const attempt = useRef(0);
  const [copied, setCopied] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1750);
    return () => clearTimeout(timer);
  }, [copied]);
  useEffect(() => {
    function close() {
      attempt.current++;
      setOpen(false);
    }
    window.addEventListener('popstate', close);
    window.addEventListener('hashchange', close);
    return () => {
      window.removeEventListener('popstate', close);
      window.removeEventListener('hashchange', close);
    };
  }, []);
  async function handleCopy() {
    const target = button.current;
    if (!target) return;
    const id = ++attempt.current;
    function isCurrent() {
      return id === attempt.current && target?.isConnected && !target.closest('[inert]');
    }
    try {
      await navigator.clipboard.writeText(citation);
      if (isCurrent()) setCopied(true);
    } catch {
      if (isCurrent()) setOpen(true);
    }
  }
  function selectCitation(event: Event) {
    event.preventDefault();
    field.current?.focus();
    field.current?.select();
  }
  function restoreFocus(event: Event) {
    event.preventDefault();
    button.current?.focus({ preventScroll: true });
  }
  return (
    <>
      <Button
        ref={button}
        className={s.copy}
        variant="link"
        data-copied={copied || undefined}
        onClick={handleCopy}
      >
        <span
          className={
            copied
              ? 'invisible inline-flex items-center gap-1.5'
              : 'inline-flex items-center gap-1.5'
          }
        >
          <Copy aria-hidden="true" />
          {t('copy')}
        </span>
        <span role="status" className="absolute left-0">
          {copied ? t('copied') : ''}
        </span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          className="grid gap-3.5 overscroll-contain rounded-sm border bg-card"
          onOpenAutoFocus={selectCitation}
          onCloseAutoFocus={restoreFocus}
        >
          <DialogTitle className="heading-s">{t('citation')}</DialogTitle>
          <DialogDescription className="body-s text-muted-foreground">
            {t('hint')}
          </DialogDescription>
          <textarea
            ref={field}
            aria-label={t('citation')}
            readOnly
            rows={6}
            value={citation}
            className="w-full resize-y border bg-background p-2.5"
          />
          <DialogClose asChild>
            <Button variant="link" className="justify-self-start">
              {t('close')}
            </Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </>
  );
}
