import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext();

export const useToast = () => useContext(ToastContext);

const TOAST_STYLES = {
  success: {
    classes: 'bg-emerald-600/95 text-white border-emerald-400/50 shadow-emerald-500/25',
    Icon: CheckCircle2
  },
  error: {
    classes: 'bg-rose-600/95 text-white border-rose-400/50 shadow-rose-500/25',
    Icon: AlertCircle
  },
  info: {
    classes: 'bg-white/95 dark:bg-[#141824]/95 text-gray-900 dark:text-white border-gray-200 dark:border-white/15 shadow-black/15',
    Icon: Info
  }
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'info', duration = 3200) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div
        className="fixed bottom-20 left-1/2 -translate-x-1/2 z-[9999] flex flex-col items-center gap-2.5 pointer-events-none px-4 w-full max-w-md"
        aria-live="polite"
      >
        <AnimatePresence>
          {toasts.map((toast) => {
            const variant = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
            const Icon = variant.Icon;
            return (
              <motion.div
                key={toast.id}
                layout
                initial={{ opacity: 0, y: 20, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.94 }}
                transition={{ type: 'spring', stiffness: 420, damping: 28 }}
                className={`pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-2xl border backdrop-blur-xl shadow-2xl text-sm font-semibold ${variant.classes}`}
              >
                <Icon size={18} className="shrink-0" />
                <span className="leading-snug">{toast.message}</span>
                <button
                  onClick={() => removeToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="ml-1 p-1 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <X size={14} />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};
