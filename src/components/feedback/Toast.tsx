import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

export type ToastInput = Omit<Toast, 'id'>;

export interface ToastContextValue {
  toasts: Toast[];
  addToast: {
    (message: string, type?: ToastType): void;
    (toast: ToastInput): void;
  };
  removeToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | undefined>(
  undefined,
);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
}

interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback(
    (messageOrToast: string | ToastInput, type: ToastType = 'info') => {
      const toast =
        typeof messageOrToast === 'string'
          ? { message: messageOrToast, type }
          : messageOrToast;
      const id = crypto.randomUUID();
      const duration = toast.duration ?? 5000;

      setToasts((prev) => [...prev, { id, ...toast }]);
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((current) => current.id !== id));
        }, duration);
      }
    },
    [],
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <div className="fixed right-4 bottom-4 z-50 flex max-w-sm flex-col gap-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 20, scale: 0.95 }}
              className={`flex items-center justify-between rounded-xl border p-4 shadow-lg ${
                toast.type === 'success'
                  ? 'border-success/30 bg-success/10'
                  : toast.type === 'error'
                    ? 'border-destructive/30 bg-destructive/10'
                    : toast.type === 'warning'
                      ? 'border-warning/30 bg-warning/10'
                      : 'border-border bg-card'
              }`}
            >
              <p
                className={`text-sm font-medium ${
                  toast.type === 'success'
                    ? 'text-success'
                    : toast.type === 'error'
                      ? 'text-destructive'
                      : toast.type === 'warning'
                        ? 'text-warning'
                        : 'text-foreground'
                }`}
              >
                {toast.message}
              </p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-muted-foreground hover:text-foreground ml-4 flex-shrink-0 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
