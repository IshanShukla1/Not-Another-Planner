import { ModalDialog } from '../ui/ModalDialog';

interface ShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SHORTCUTS = [
  { keys: ['Ctrl', 'K'], mac: '⌘K', label: 'Open Quick Find & Command Palette' },
  { keys: ['?'], mac: '?', label: 'Show keyboard shortcuts reference' },
  { keys: ['Esc'], mac: 'Esc', label: 'Close open dialog or palette' },
  { keys: ['↑', '↓'], mac: '↑ ↓', label: 'Navigate Quick Find results' },
  { keys: ['Enter'], mac: 'Enter', label: 'Open selected result or save form' },
  { keys: ['Shift', 'Enter'], mac: '⇧ Enter', label: 'New line in Quick Note capture' },
];

export function ShortcutsDialog({ open, onOpenChange }: ShortcutsDialogProps) {
  return (
    <ModalDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Keyboard Shortcuts"
      description="Fast navigation keys available throughout Not Another Planner."
      maxWidthClass="max-w-sm"
    >
      <ul className="divide-y divide-white/[0.07]">
        {SHORTCUTS.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-3 py-2.5 text-xs">
            <span className="text-[var(--nap-text-secondary)]">{s.label}</span>
            <div className="flex items-center gap-1 shrink-0">
              {s.keys.map((k) => (
                <kbd
                  key={k}
                  className="rounded-md border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--nap-text-main)]"
                >
                  {k}
                </kbd>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </ModalDialog>
  );
}
