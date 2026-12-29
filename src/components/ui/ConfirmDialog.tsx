import { AlertTriangle } from 'lucide-react';
import { ModalDialog } from './ModalDialog';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <ModalDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
      title={title}
      description={description}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
            destructive
              ? 'bg-[#EAB4BF]/20 text-[#F2A6B5]'
              : 'bg-[var(--nap-accent)]/20 text-[var(--nap-accent-bright)]'
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
        </div>
        <p className="text-xs leading-relaxed text-[var(--nap-text-secondary)]">
          This action can be reviewed before applying. Confirm to continue.
        </p>
      </div>
      <div className="mt-5 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-white/12 bg-white/5 px-4 py-2 text-xs font-medium text-[var(--nap-text-main)] hover:bg-white/10 cursor-pointer"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer transition-colors ${
            destructive
              ? 'bg-[#EAB4BF] text-[#1A0D10] hover:bg-[#F5C6D0]'
              : 'nap-glow-btn'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </ModalDialog>
  );
}
