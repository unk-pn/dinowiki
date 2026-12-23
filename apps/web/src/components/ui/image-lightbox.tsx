'use client';

import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button } from './button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from './dialog';

export function ImageLightbox({
  title,
  triggerLabel,
  closeLabel,
  thumbnail,
  children,
}: {
  title: ReactNode;
  triggerLabel: string;
  closeLabel: string;
  thumbnail: ReactNode;
  children: ReactNode;
}) {
  return (
    <Dialog>
      <DialogTrigger
        aria-label={triggerLabel}
        className="block w-full cursor-zoom-in rounded-sm"
      >
        {thumbnail}
      </DialogTrigger>
      <DialogContent
        overlayClassName="bg-black/50"
        className="image-lightbox w-[min(64rem,calc(100vw-2rem))] p-3 sm:p-4"
        aria-describedby={undefined}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <DialogTitle className="ui-m min-w-0 font-semibold">
            {title}
          </DialogTitle>
          <DialogClose asChild>
            <Button
              variant="ghost"
              size="icon"
              className="shrink-0"
              aria-label={closeLabel}
            >
              <X aria-hidden="true" />
            </Button>
          </DialogClose>
        </div>
        {children}
      </DialogContent>
    </Dialog>
  );
}
