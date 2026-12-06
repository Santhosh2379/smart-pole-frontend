import { useCallback, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Siren,
  X,
} from 'lucide-react';
import { ToastContext } from '../context/toastContextValue';

const VARIANT_STYLES = {
  success: {
    container: 'border-[#22C55E]/60 bg-[#0A1A14]/95',
    iconColor: 'text-[#22C55E]',
    Icon: CheckCircle2,
  },
  error: {
    container: 'border-[#EF4444]/70 bg-[#1F0B10]/95',
    iconColor: 'text-[#EF4444]',
    Icon: AlertTriangle,
  },
  warning: {
    container: 'border-[#F59E0B]/70 bg-[#1C1508]/95',
    iconColor: 'text-[#F59E0B]',
    Icon: AlertTriangle,
  },
  emergency: {
    container: 'border-[#EF4444] bg-[#26090F]/95 shadow-[0_0_24px_rgba(239,68,68,0.35)]',
    iconColor: 'text-[#EF4444]',
    Icon: Siren,
  },
  info: {
    container: 'border-[#3B82F6]/60 bg-[#0D1729]/95',
    iconColor: 'text-[#3B82F6]',
    Icon: Info,
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    ({ title, message, variant = 'info', duration = 4500 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, title, message, variant }]);

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  const value = useMemo(
    () => ({ addToast, removeToast }),
    [addToast, removeToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="fixed bottom-4 right-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-3 pointer-events-none"
      >
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant] || VARIANT_STYLES.info;
          const IconComponent = style.Icon;
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-4 backdrop-blur-md shadow-xl transition-all duration-200 ${style.container}`}
            >
              <IconComponent className={`h-5 w-5 shrink-0 mt-0.5 ${style.iconColor}`} />
              <div className="flex-1 min-w-0">
                {toast.title && (
                  <p className="font-heading text-base font-bold text-white leading-tight">
                    {toast.title}
                  </p>
                )}
                {toast.message && (
                  <p className="mt-1 text-sm font-medium text-[#CBD5E1] leading-snug">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1 text-[#CBD5E1] hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

