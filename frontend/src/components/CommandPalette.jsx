import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ShoppingCart, Heart, User, Sparkles, LayoutDashboard,
  Home, X, Settings, Activity, FolderKanban, Trophy, Wallet,
  Leaf, Box, Glasses, Video, Gift, Crown, ArrowRight
} from 'lucide-react';

const CommandPalette = ({ isOpen, onClose, userInfo }) => {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();

  const commands = useMemo(() => {
    const base = [
      { id: 'home', name: 'Storefront Home', category: 'Shop', icon: <Home size={16} />, path: '/' },
      { id: 'cart', name: 'Open Shopping Cart', category: 'Shop', icon: <ShoppingCart size={16} />, path: '/cart' },
      { id: 'wishlist', name: 'Saved Wishlist', category: 'Shop', icon: <Heart size={16} />, path: '/wishlist' },
      { id: 'orders', name: 'Track Orders', category: 'Account', icon: <User size={16} />, path: '/orders' },
      { id: 'ai', name: 'Spark AI Copilot', category: 'AI', icon: <Sparkles size={16} />, path: '/ai' },
      { id: 'radar', name: 'Shopping Radar', category: 'AI', icon: <Activity size={16} />, path: '/radar' },
      { id: 'workspace', name: 'Decision Workspace', category: 'AI', icon: <FolderKanban size={16} />, path: '/workspace' },
      { id: 'personalization', name: 'Personalization Center', category: 'Account', icon: <Settings size={16} />, path: '/personalization' },
      { id: 'rewards', name: 'Spark Rewards Hub', category: 'Perks', icon: <Trophy size={16} />, path: '/rewards' },
      { id: 'wallet', name: 'Spark Wallet', category: 'Perks', icon: <Wallet size={16} />, path: '/wallet' },
      { id: 'prime', name: 'Spark Prime Membership', category: 'Perks', icon: <Crown size={16} />, path: '/prime' },
      { id: 'gift-cards', name: 'Gift Cards', category: 'Perks', icon: <Gift size={16} />, path: '/gift-cards' },
      { id: 'spatial', name: '3D Spatial Gallery', category: 'Immersive', icon: <Box size={16} />, path: '/spatial' },
      { id: 'try-on', name: 'AR Virtual Try-On', category: 'Immersive', icon: <Glasses size={16} />, path: '/virtual-try-on' },
      { id: 'live', name: 'Live Commerce Streams', category: 'Social', icon: <Video size={16} />, path: '/live' },
      { id: 'eco', name: 'Eco Sustainability Hub', category: 'Impact', icon: <Leaf size={16} />, path: '/eco' },
    ];

    if (userInfo && (userInfo.role === 'admin' || userInfo.role === 'Super Admin')) {
      base.push({ id: 'admin', name: 'Admin Dashboard', category: 'Admin', icon: <LayoutDashboard size={16} />, path: '/admin' });
    }
    return base;
  }, [userInfo]);

  const filteredCommands = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (c) => c.name.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)
    );
  }, [commands, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          document.dispatchEvent(new CustomEvent('open-command-palette'));
        }
        return;
      }

      if (!isOpen) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filteredCommands.length ? (prev + 1) % filteredCommands.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filteredCommands.length ? (prev - 1 + filteredCommands.length) % filteredCommands.length : 0
        );
      } else if (e.key === 'Enter' && filteredCommands[selectedIndex]) {
        e.preventDefault();
        navigate(filteredCommands[selectedIndex].path);
        setQuery('');
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, filteredCommands, selectedIndex, navigate]);

  const handleSelect = (path) => {
    navigate(path);
    setQuery('');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-start justify-center pt-[10vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-white/95 dark:bg-[#11131d]/95 border border-gray-200 dark:border-white/15 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl text-gray-900 dark:text-white"
          >
            <div className="px-4 py-3.5 flex items-center gap-3 border-b border-gray-200 dark:border-white/10">
              <Search size={18} className="text-indigo-500 shrink-0" />
              <input
                autoFocus
                type="text"
                placeholder="Type a destination, feature, or page..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none text-base text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-2 max-h-80 overflow-y-auto space-y-1">
              {filteredCommands.length === 0 ? (
                <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                  No matching destinations for "{query}".
                </div>
              ) : (
                filteredCommands.map((cmd, idx) => {
                  const isActive = idx === selectedIndex;
                  return (
                    <button
                      type="button"
                      key={cmd.id}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      onClick={() => handleSelect(cmd.path)}
                      className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-left transition-colors ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5'
                      }`}
                    >
                      <span className="flex items-center gap-3 font-medium text-sm">
                        <span className={isActive ? 'text-white' : 'text-indigo-500 dark:text-indigo-400'}>
                          {cmd.icon}
                        </span>
                        {cmd.name}
                      </span>
                      <span className="flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400'
                          }`}
                        >
                          {cmd.category}
                        </span>
                        {isActive && <ArrowRight size={14} />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-4 py-2.5 border-t border-gray-200 dark:border-white/10 bg-gray-50/80 dark:bg-black/30 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-white/10 border border-gray-200 dark:border-white/10 font-mono text-[11px]">↑</kbd>
                <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-white/10 border border-gray-200 dark:border-white/10 font-mono text-[11px]">↓</kbd>
                to navigate
              </span>
              <span className="flex items-center gap-2">
                <span className="flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-white/10 border border-gray-200 dark:border-white/10 font-mono text-[11px]">enter</kbd>
                  select
                </span>
                <span className="hidden sm:flex items-center gap-1">
                  <kbd className="px-1.5 py-0.5 rounded bg-white dark:bg-white/10 border border-gray-200 dark:border-white/10 font-mono text-[11px]">esc</kbd>
                  close
                </span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default CommandPalette;
