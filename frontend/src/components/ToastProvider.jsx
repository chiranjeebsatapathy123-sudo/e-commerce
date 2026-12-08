import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext();

export const useToast = () => useContext(ToastContext);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 3000) => {
    const id = Date.now() + Math.random().toString();
    setToasts(prev => [...prev, { id, message, type }]);
    
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="toast-container" style={{ position: 'fixed', bottom: '90px', left: '50%', transform: 'translateX(-50%)', zIndex: 9999, display: 'flex', flexDirection: 'column', gap: '8px', pointerEvents: 'none', alignItems: 'center' }}>
        {toasts.map(toast => (
          <div key={toast.id} className={`toast animate-fade-in rounded-full px-6 py-3 shadow-xl pointer-events-auto flex items-center gap-2 text-sm font-semibold border backdrop-blur-xl ${toast.type === 'error' ? 'bg-red-600 text-white border-red-500' : toast.type === 'success' ? 'bg-emerald-600 text-white border-emerald-500' : 'bg-white dark:bg-[#111] text-gray-900 dark:text-white border-gray-200 dark:border-white/10'}`}>
            {toast.message}
            <button onClick={() => removeToast(toast.id)} style={{ background: 'transparent', border: 'none', color: 'inherit', cursor: 'pointer', marginLeft: '8px' }}>&times;</button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
