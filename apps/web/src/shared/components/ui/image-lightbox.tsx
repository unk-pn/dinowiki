'use client';

import { X } from 'lucide-react';
import type { ReactNode } from 'react';

import { Button } from './button';
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from './dialog';

interface ImageLightboxProps {
  title: ReactNode;
  triggerLabel: string;
  closeLabel: string;
  thumbnail: ReactNode;
  children: ReactNode;
}

export function ImageLightbox({
  title,
  triggerLabel,
  closeLabel,
  thumbnail,
  children,
}: ImageLightboxProps) {
  return (
    <Dialog>
      <DialogTrigger aria-label={triggerLabel} className="block w-full cursor-zoom-in rounded-sm">
        {thumbnail}
      </DialogTrigger>
      <DialogContent
        overlayClassName="bg-black/50"
        className="image-lightbox w-[min(64rem,calc(100vw-2rem))] p-3 sm:p-4"
        aria-describedby={undefined}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <DialogTitle className="ui-m min-w-0 font-semibold">{title}</DialogTitle>
          <DialogClose asChild>
            <Button variant="ghost" size="icon" className="shrink-0" aria-label={closeLabel}>
              <X aria-hidden="true" />
            </Button>
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
