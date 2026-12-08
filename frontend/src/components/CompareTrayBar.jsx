import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Scale, ArrowRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const CompareTrayBar = () => {
  const location = useLocation();
  const [compareIds, setCompareIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('compareIds') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const refresh = () => {
      try {
        setCompareIds(JSON.parse(localStorage.getItem('compareIds') || '[]'));
      } catch {
        setCompareIds([]);
      }
    };
    window.addEventListener('compare-updated', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('compare-updated', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const clearCompare = () => {
    localStorage.setItem('compareIds', '[]');
    setCompareIds([]);
    window.dispatchEvent(new Event('compare-updated'));
  };

  const hiddenRoute = location.pathname.startsWith('/compare') || location.pathname.startsWith('/checkout');

  return (
    <AnimatePresence>
      {compareIds.length > 0 && !hiddenRoute && (
        <motion.div
          initial={{ opacity: 0, y: 40, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[950] flex items-center gap-3 px-4 py-2.5 rounded-full bg-white/95 dark:bg-[#141724]/95 border border-indigo-200 dark:border-indigo-500/40 shadow-2xl backdrop-blur-xl text-gray-900 dark:text-white max-w-[calc(100vw-6rem)]"
        >
          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Scale size={15} />
          </div>
          <span className="text-xs sm:text-sm font-bold whitespace-nowrap">
            {compareIds.length}/4 Ready to Compare
          </span>
          <Link
            to="/compare"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs shadow-md whitespace-nowrap"
          >
            Compare <ArrowRight size={13} />
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear compare list"
            className="p-1.5 rounded-full text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
          >
            <X size={15} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CompareTrayBar;
