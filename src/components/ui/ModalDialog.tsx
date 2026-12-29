import type { ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'motion/react';
import { X } from 'lucide-react';
import { NAP_SPRING_BOUNCY } from '../../lib/motionPresets';

interface ModalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  maxWidthClass?: string;
  hideHeader?: boolean;
  children: ReactNode;
}

/**
 * Reusable accessible dialog built on @radix-ui/react-dialog.
 * Provides focus trapping, focus restoration on close, Escape dismissal,
 * proper ARIA labelling, and subtle Motion transitions respecting reduced motion.
 */
export function ModalDialog({
  open,
  onOpenChange,
  title,
  description,
  maxWidthClass = 'max-w-md',
  hideHeader = false,
  children,
}: ModalDialogProps) {
  const desktopMaxW =
    maxWidthClass === 'max-w-sm'
      ? 'sm:max-w-sm'
      : maxWidthClass === 'max-w-lg'
        ? 'sm:max-w-lg'
        : maxWidthClass === 'max-w-xl'
          ? 'sm:max-w-xl'
          : maxWidthClass === 'max-w-2xl'
            ? 'sm:max-w-2xl'
            : maxWidthClass === 'max-w-3xl'
              ? 'sm:max-w-3xl'
              : 'sm:max-w-md';

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs"
          />
        </Dialog.Overlay>
        <Dialog.Content
          aria-describedby={description ? undefined : undefined}
          className={`fixed inset-x-0 bottom-0 z-50 w-full max-h-[90dvh] overflow-y-auto focus:outline-none sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-1/2 sm:w-[calc(100vw-2rem)] ${desktopMaxW} sm:max-h-[88vh] sm:-translate-x-1/2 sm:-translate-y-1/2`}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={NAP_SPRING_BOUNCY}
            className="nap-modal rounded-t-3xl rounded-b-none sm:rounded-2xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
          >
            {/* Subtle drag-sheet handle cue on mobile */}
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" aria-hidden="true" />
            {hideHeader ? (
              <>
                <Dialog.Title className="sr-only">{title}</Dialog.Title>
                {description && (
                  <Dialog.Description className="sr-only">{description}</Dialog.Description>
                )}
              </>
            ) : (
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Dialog.Title className="font-display text-xl font-bold uppercase tracking-wide text-[var(--nap-text-main)] leading-tight">
                    {title}
                  </Dialog.Title>
                  {description && (
                    <Dialog.Description className="mt-1 text-xs leading-relaxed text-[var(--nap-text-secondary)]">
                      {description}
                    </Dialog.Description>
                  )}
                </div>
                <Dialog.Close
                  aria-label="Close dialog"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[var(--nap-text-secondary)] hover:bg-white/5 hover:text-[var(--nap-text-main)] cursor-pointer transition-colors"
                >
                  <X className="h-4 w-4" />
                </Dialog.Close>
              </div>
            )}
            {children}
          </motion.div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
