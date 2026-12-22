'use client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog';
import {
  TooltipProvider,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from '@/components/ui/tooltip';
import { Eraser } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

export function Controls() {
  const t = useTranslations('Design');
  const [valid, setValid] = useState<boolean | null>(null);
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <form
        noValidate
        onReset={() => setValid(null)}
        onSubmit={(event) => {
          event.preventDefault();
          setValid(
            Boolean(
              String(new FormData(event.currentTarget).get('name')).trim()
            )
          );
        }}
      >
        <Label htmlFor="genus">{t('name')}</Label>
        <Input
          className="mt-2"
          required
          name="name"
          id="genus"
          aria-describedby="result"
          aria-invalid={valid === false}
          onChange={() => setValid(null)}
        />
        <p id="result" role="status" className="caption my-2 min-h-5">
          {valid === null ? '' : valid ? t('ok') : t('invalid')}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button>{t('check')}</Button>
          <Button disabled variant="secondary">
            {t('disabled')}
          </Button>
          <TooltipProvider delayDuration={450}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  type="reset"
                  aria-label={t('reset')}
                >
                  <Eraser aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('reset')}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </form>
      <div>
        <Label htmlFor="readonly">{t('read')}</Label>
        <Input
          id="readonly"
          className="mt-2 mb-9"
          readOnly
          value="Tyrannosaurus"
        />
        <div className="flex flex-wrap gap-2">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline">{t('open')}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle className="heading-m">{t('about')}</DialogTitle>
              <DialogDescription className="body-s my-4">
                {t('description')}
              </DialogDescription>
              <DialogClose asChild>
                <Button>{t('close')}</Button>
              </DialogClose>
            </DialogContent>
          </Dialog>
        </div>
        <p className="caption mt-3 text-muted-foreground">{t('hint')}</p>
      </div>
    </div>
  );
}
