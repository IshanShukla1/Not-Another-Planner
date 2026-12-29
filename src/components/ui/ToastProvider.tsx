import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, Info, RotateCcw, X } from 'lucide-react';
import { NAP_TOAST_VARIANTS } from '../../lib/motionPresets';

export interface ToastMessage {
  id: string;
  text: string;
  variant?: 'default' | 'success' | 'error' | 'undo';
  onUndo?: () => void | Promise<void>;
  durationMs?: number;
}

interface ToastContextValue {
  pushToast: (msg: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  announce: (text: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [announcement, setAnnouncement] = useState('');
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const t = timersRef.current.get(id);
    if (t) {
      window.clearTimeout(t);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (msg: Omit<ToastMessage, 'id'>) => {
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const duration = msg.durationMs ?? (msg.onUndo ? 6000 : 3200);
      setToasts((prev) => [...prev.slice(-3), { ...msg, id }]);
      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, duration);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  const announce = useCallback((text: string) => {
    setAnnouncement('');
    window.setTimeout(() => setAnnouncement(text), 20);
  }, []);

  const value = useMemo(() => ({ pushToast, dismissToast, announce }), [pushToast, dismissToast, announce]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-20 md:bottom-5 left-3 right-3 md:left-auto md:right-5 z-50 flex flex-col items-end gap-2 md:max-w-sm"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast) => {
            const isUndo = toast.variant === 'undo' || Boolean(toast.onUndo);
            const isError = toast.variant === 'error';
            const isSuccess = toast.variant === 'success';
            return (
              <motion.div
                key={toast.id}
                layout
                variants={NAP_TOAST_VARIANTS}
                initial="initial"
                animate="animate"
                exit="exit"
                role="status"
                className={`pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium shadow-2xl border ${
                  isUndo
                    ? 'bg-[#F3D9DE] text-[#1A1416] border-[#F7E5E8]/80 shadow-[0_8px_28px_rgba(243,217,222,0.28)]'
                    : isError
                      ? 'bg-[#3A161D] text-[#FFD7DE] border-[#F07E92]/40'
                      : isSuccess
                        ? 'bg-[var(--nap-bg-modal)]/95 text-[var(--nap-text-main)] border-[var(--nap-accent-bright)]/45 shadow-[0_8px_24px_rgba(var(--nap-accent-rgb),0.22)] backdrop-blur-md'
                        : 'bg-[var(--nap-bg-modal)]/95 text-[var(--nap-text-main)] border-[var(--nap-card-border-hover)] backdrop-blur-md'
                }`}
              >
                {isUndo ? (
                  <RotateCcw className="w-4 h-4 shrink-0" />
                ) : isError ? (
                  <AlertCircle className="w-4 h-4 shrink-0 text-[#FF94A8]" />
                ) : isSuccess ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--nap-accent)]" />
                ) : (
                  <Info className="w-4 h-4 shrink-0 text-[var(--nap-accent-bright)]" />
                )}
                <span className="leading-snug">{toast.text}</span>
                {toast.onUndo && (
                  <button
                    type="button"
                    onClick={async () => {
                      await toast.onUndo?.();
                      dismissToast(toast.id);
                    }}
                    className="ml-1 rounded-full bg-[#171214] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#F7E5E8] hover:bg-black cursor-pointer transition-colors"
                  >
                    Undo
                  </button>
                )}
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => dismissToast(toast.id)}
                  className="ml-1 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
