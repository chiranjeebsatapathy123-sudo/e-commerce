import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Search, ShoppingCart, Heart, User, Menu, X, Mic, Camera, LogOut, Sparkles, ChevronDown, Activity, FolderKanban, Settings, LayoutDashboard, Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import ImageSearchModal from './ImageSearchModal';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from './ToastProvider';

const Navbar = ({ userInfo, logout, cart, wishlist = [], theme, toggleTheme, onSearch }) => {
  const { currency, setCurrency, availableCurrencies } = useCurrency();
  const { addToast } = useToast();
  const [keyword, setKeyword] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [isImageSearchOpen, setIsImageSearchOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleVoiceSearch = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      addToast("Voice search isn't supported in this browser.", 'error');
      return;
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript.toLowerCase();
      setKeyword(transcript);
      if (onSearch) onSearch(transcript);
      navigate('/');
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  useEffect(() => {
    if (keyword.length > 2) {
      const timer = setTimeout(async () => {
        try {
          const { data } = await api.get(`/search/suggestions?q=${keyword}`);
          setSuggestions(data.suggestions || []);
        } catch (e) {
          console.error('Failed to fetch suggestions', e);
        }
      }, 300);
      return () => clearTimeout(timer);
    } else {
      setSuggestions([]);
    }
  }, [keyword]);

  const handleSearchSubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (keyword.trim()) {
      if (onSearch) onSearch(keyword);
      navigate('/');
    }
  };

  const cartCount = cart.reduce((acc, item) => acc + item.quantity, 0);
  const isCheckout = location.pathname.includes('/checkout');

  if (isCheckout) {
    return (
      <header className="bg-white dark:bg-[#050505] border-b border-gray-200 dark:border-white/10 py-6 sticky top-0 z-50 transition-colors">
        <div className="max-w-7xl mx-auto px-6 flex justify-center">
          <Link to="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center group-hover:scale-105 transition-transform">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">SparkCart Secure Checkout</span>
          </Link>
        </div>
      </header>
    );
  }

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/80 dark:bg-[#050505]/80 backdrop-blur-xl border-b border-gray-200 dark:border-white/10 py-3 shadow-xl dark:shadow-2xl' : 'bg-transparent py-5'}`}>
        <div className="max-w-[1600px] mx-auto flex items-center justify-between px-6 gap-8">
          
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group" onClick={() => { setKeyword(''); if(onSearch) onSearch(''); }}>
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <span className={`text-2xl font-black tracking-tight hidden md:block ${scrolled ? 'text-gray-900 dark:text-white' : 'text-gray-900 dark:text-white'}`}>SparkCart</span>
          </Link>

          {/* Search Bar - Sleek Style */}
          <div className="flex-1 max-w-2xl hidden md:flex items-center rounded-2xl bg-gray-100/80 dark:bg-white/5 border border-gray-200 dark:border-white/10 backdrop-blur-md focus-within:bg-white focus-within:dark:bg-white/10 focus-within:border-indigo-500/50 transition-all group relative">
            <form onSubmit={handleSearchSubmit} className="flex-1 flex items-center h-12 relative pl-4">
              <Search size={18} className={`transition-colors ${scrolled ? 'text-gray-500 dark:text-gray-400 group-focus-within:text-indigo-500' : 'text-gray-500 dark:text-white/70 group-focus-within:text-indigo-600 dark:group-focus-within:text-white'}`} />
              <input
                type="text"
                placeholder="Search products, brands and categories..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className={`w-full bg-transparent px-3 py-2 outline-none font-medium text-sm ${scrolled ? 'text-gray-900 dark:text-white placeholder-gray-500' : 'text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-white/60'}`}
              />
              {/* Intelligent Suggestions Dropdown */}
              {suggestions.length > 0 && (
                <div className="absolute top-[calc(100%+8px)] left-0 w-full bg-white dark:bg-[#111] border border-gray-200 dark:border-white/10 shadow-2xl rounded-2xl z-50 text-gray-900 dark:text-white overflow-hidden backdrop-blur-xl">
                  {suggestions.map((s, i) => (
                    <div
                      key={i}
                      onClick={() => {
                        setKeyword(s);
                        if (onSearch) onSearch(s);
                        setSuggestions([]);
                        navigate('/');
                      }}
                      className="px-5 py-3 hover:bg-gray-100 dark:hover:bg-white/10 cursor-pointer text-sm font-medium transition-colors border-b border-gray-100 dark:border-white/5 last:border-0 flex items-center gap-3"
                    >
                      <Search size={14} className="text-gray-400 dark:text-gray-500" /> {s}
                    </div>
                  ))}
                </div>
              )}
            </form>
            <div className={`flex items-center px-2 border-l h-8 gap-1 ${scrolled ? 'border-gray-200 dark:border-white/10' : 'border-gray-200 dark:border-white/20'}`}>
              <button onClick={handleVoiceSearch} aria-label="Voice Search" className={`w-8 h-8 flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors ${isListening ? 'text-rose-500 animate-pulse' : 'text-gray-500 dark:text-gray-400'}`}>
                <Mic size={16} />
              </button>
              <button onClick={() => setIsImageSearchOpen(true)} aria-label="Image Search" className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10 transition-colors text-gray-500 dark:text-gray-400">
                <Camera size={16} />
              </button>
            </div>
          </div>

          {/* Right Navigation */}
          <div className="flex items-center gap-2">
            
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="hidden sm:block bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-800 dark:text-gray-200 text-xs font-bold rounded-xl px-2.5 py-2 outline-none cursor-pointer hover:border-indigo-500/50 transition-colors"
            >
              {availableCurrencies.map((code) => (
                <option key={code} value={code} className="bg-white dark:bg-[#111] text-gray-900 dark:text-white">
                  {code}
                </option>
              ))}
            </select>

            <button onClick={toggleTheme} aria-label="Toggle Theme" className="p-3 rounded-xl transition-colors hover:bg-black/5 dark:hover:bg-white/5 text-gray-700 dark:text-gray-300">
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Account & Lists */}
            <div className="relative group p-2 rounded-xl cursor-pointer hidden md:flex items-center gap-3 transition-colors hover:bg-black/5 dark:hover:bg-white/10">
              <div className="w-9 h-9 bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-full flex items-center justify-center border border-indigo-500/20 dark:border-indigo-500/30">
                <User size={16} />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider leading-none mb-1 text-gray-500 dark:text-gray-400">{userInfo ? 'Account' : 'Sign In'}</span>
                <span className="text-sm font-bold leading-none flex items-center gap-1 text-gray-900 dark:text-white">{userInfo ? userInfo.name.split(' ')[0] : 'Guest'} <ChevronDown size={14} /></span>
              </div>
              
              {/* Mega Dropdown menu */}
              <div className="absolute top-full right-0 w-72 bg-white dark:bg-[#111] border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white shadow-2xl rounded-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all mt-4 p-6 backdrop-blur-xl">
                {!userInfo ? (
                  <div className="text-center pb-6 border-b border-gray-200 dark:border-white/10 mb-6">
                    <button onClick={() => navigate('/login')} className="w-full bg-gray-900 dark:bg-white text-white dark:text-black font-black py-3 rounded-xl mb-3 hover:scale-105 transition-transform shadow-lg">Sign In</button>
                    <p className="text-xs text-gray-500 dark:text-gray-400">New customer? <Link to="/login" className="text-indigo-600 dark:text-indigo-400 hover:underline">Start here</Link></p>
                  </div>
                ) : (
                  <div className="pb-6 border-b border-gray-200 dark:border-white/10 mb-6 flex justify-between items-center">
                    <div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-widest font-bold mb-1">Signed In As</p>
                      <p className="font-bold">{userInfo.name}</p>
                    </div>
                    <button onClick={logout} className="w-8 h-8 bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-500 flex items-center justify-center rounded-lg hover:bg-rose-500 hover:text-white transition-colors">
                      <LogOut size={14}/>
                    </button>
                  </div>
                )}
                
                <div className="space-y-6">
                  <div>
                    <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-3">Your Services</h4>
                    <ul className="text-sm font-medium space-y-3 text-gray-600 dark:text-gray-300">
                      <li><Link to="/orders" className="hover:text-gray-900 dark:hover:text-white flex items-center gap-2"><FolderKanban size={16}/> Your Orders</Link></li>
                      <li><Link to="/wishlist" className="hover:text-gray-900 dark:hover:text-white flex items-center gap-2"><Heart size={16}/> Wishlist</Link></li>
                      <li><Link to="/wallet" className="hover:text-indigo-600 dark:hover:text-indigo-400 text-indigo-500 dark:text-indigo-300 flex items-center gap-2"><Activity size={16}/> Spark Wallet</Link></li>
                      <li><Link to="/rewards" className="hover:text-yellow-600 dark:hover:text-yellow-400 text-yellow-500 flex items-center gap-2"><Sparkles size={16}/> Rewards Hub</Link></li>
                      <li><Link to="/subscriptions" className="hover:text-rose-600 dark:hover:text-rose-400 text-rose-500 flex items-center gap-2"><Settings size={16}/> Subscriptions</Link></li>
                    </ul>
                  </div>
                  
                  {userInfo?.role === 'admin' && (
                    <div className="pt-6 border-t border-gray-200 dark:border-white/10">
                      <Link to="/admin" className="w-full bg-indigo-50 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-400 hover:bg-indigo-600 hover:text-white border border-indigo-200 dark:border-indigo-500/30 py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all">
                        <LayoutDashboard size={16}/> Admin Panel
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Wishlist */}
            <Link to="/wishlist" aria-label="Wishlist" className="relative p-3 rounded-xl transition-colors hidden sm:flex items-center hover:bg-black/5 dark:hover:bg-white/10">
              <Heart size={20} className="text-gray-700 dark:text-gray-300" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-rose-500 text-white text-[9px] font-black w-4 h-4 flex items-center justify-center rounded-full">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Cart */}
            <Link to="/cart" aria-label="Cart" className="relative p-3 rounded-xl transition-colors flex items-center gap-3 hover:bg-black/5 dark:hover:bg-white/10">
              <div className="relative">
                <ShoppingCart size={24} className="text-gray-900 dark:text-white" />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      key={cartCount}
                      initial={{ scale: 0.6 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                      className="absolute -top-2 -right-2 bg-indigo-600 text-white text-[10px] font-black w-5 h-5 flex items-center justify-center rounded-full border-2 border-white dark:border-[#050505]"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </Link>

            {/* Mobile Menu Toggle */}
            <button
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Menu"
              className="md:hidden p-2.5 rounded-xl text-gray-900 dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
            >
              {isMobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              className="md:hidden overflow-hidden bg-white/95 dark:bg-[#0a0a0f]/95 backdrop-blur-xl border-t border-gray-200 dark:border-white/10 px-6 py-5 space-y-5"
            >
              <form onSubmit={(e) => { handleSearchSubmit(e); setIsMobileMenuOpen(false); }} className="flex items-center gap-2 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl px-3 py-2">
                <Search size={16} className="text-gray-500" />
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="Search products..."
                  className="flex-1 bg-transparent text-sm text-gray-900 dark:text-white outline-none"
                />
                <button type="button" onClick={handleVoiceSearch} className="p-1.5 text-gray-500 hover:text-indigo-500"><Mic size={16} /></button>
                <button type="button" onClick={() => setIsImageSearchOpen(true)} className="p-1.5 text-gray-500 hover:text-indigo-500"><Camera size={16} /></button>
              </form>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-500">Currency</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white text-xs font-bold rounded-lg px-3 py-1.5"
                >
                  {availableCurrencies.map((code) => (
                    <option key={code} value={code} className="bg-white dark:bg-[#111]">{code}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm font-semibold text-gray-700 dark:text-gray-200">
                <Link to="/orders" className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center gap-2"><FolderKanban size={15} /> Orders</Link>
                <Link to="/wishlist" className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center gap-2"><Heart size={15} /> Wishlist ({wishlist.length})</Link>
                <Link to="/wallet" className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center gap-2"><Activity size={15} /> Wallet</Link>
                <Link to="/rewards" className="p-2.5 rounded-xl bg-gray-50 dark:bg-white/5 flex items-center gap-2"><Sparkles size={15} /> Rewards</Link>
              </div>

              {!userInfo ? (
                <button onClick={() => navigate('/login')} className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl">
                  Sign In / Register
                </button>
              ) : (
                <div className="flex items-center justify-between pt-2 border-t border-gray-200 dark:border-white/10">
                  <span className="text-sm font-bold text-gray-900 dark:text-white">{userInfo.name}</span>
                  <button onClick={logout} className="text-xs font-bold text-rose-500 flex items-center gap-1"><LogOut size={14} /> Sign Out</button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Secondary Sub-Nav */}
        <div className={`w-full border-t mt-4 md:mt-3 overflow-x-auto hide-scrollbar ${scrolled ? 'border-gray-200 dark:border-white/5 bg-gray-50/50 dark:bg-black/20' : 'border-gray-200/70 dark:border-white/20 bg-white/70 dark:bg-black/20 backdrop-blur-md'}`}>
          <div className="max-w-[1600px] mx-auto flex items-center gap-6 px-6 py-3 text-xs font-black uppercase tracking-widest whitespace-nowrap text-gray-500 dark:text-gray-400">
            <Link to="/ai" className="text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5 hover:text-indigo-500 dark:hover:text-indigo-300 transition-colors">
              <Sparkles size={14} /> Spark AI
            </Link>
            <Link to="/prime" className="text-yellow-600 dark:text-yellow-400 hover:text-yellow-500 dark:hover:text-yellow-300 transition-colors">Spark Prime</Link>
            <Link to="/live" className="text-red-500 dark:text-red-400 hover:text-red-400 dark:hover:text-red-300 transition-colors">Live Commerce</Link>
            <Link to="/auctions" className="hover:text-gray-900 dark:hover:text-white transition-colors">Auctions</Link>
            <Link to="/mystery-box" className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 dark:hover:text-emerald-300 transition-colors">Mystery Boxes</Link>
            <Link to="/eco" className="hover:text-gray-900 dark:hover:text-white transition-colors">Eco Hub</Link>
            <Link to="/wholesale" className="hover:text-gray-900 dark:hover:text-white transition-colors">B2B</Link>
            <Link to="/gift-cards" className="text-pink-500 dark:text-pink-400 hover:text-pink-400 dark:hover:text-pink-300 transition-colors">Gift Cards</Link>
            <Link to="/social" className="hover:text-gray-900 dark:hover:text-white transition-colors">Social Feed</Link>
            <Link to="/spatial" className="text-fuchsia-600 dark:text-fuchsia-400 hover:text-fuchsia-500 dark:hover:text-fuchsia-300 transition-colors">3D Spatial</Link>
            <Link to="/virtual-try-on" className="text-cyan-600 dark:text-cyan-400 hover:text-cyan-500 dark:hover:text-cyan-300 transition-colors">AR Try-On</Link>
          </div>
        </div>
      </header>
      
      {/* Spacer to prevent content from going under fixed navbar */}
      <div className="h-32 md:h-28"></div>
      
      <ImageSearchModal isOpen={isImageSearchOpen} onClose={() => setIsImageSearchOpen(false)} />
    </>
  );
};

export default Navbar;
