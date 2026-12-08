import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import ProductCard from '../components/ProductCard';
import {
  ArrowRight, ArrowLeft, SlidersHorizontal, Sparkles, Zap, Star, ShieldCheck,
  Search, RefreshCw, Flame, Layers, ShoppingCart, Scale, Clock, ChevronLeft, ChevronRight,
  Cpu, Headphones, Gamepad2, Watch, Shirt, Home as HomeIcon, Sparkle, LayoutGrid, Truck
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from '../components/ToastProvider';

const CATEGORY_TILES = [
  { id: 'All', label: 'All Deals', icon: LayoutGrid, accent: 'from-indigo-500 to-purple-600' },
  { id: 'Electronics', label: 'Electronics', icon: Cpu, accent: 'from-blue-500 to-cyan-500' },
  { id: 'Audio', label: 'Audio', icon: Headphones, accent: 'from-violet-500 to-fuchsia-500' },
  { id: 'Gaming', label: 'Gaming', icon: Gamepad2, accent: 'from-rose-500 to-orange-500' },
  { id: 'Wearables', label: 'Wearables', icon: Watch, accent: 'from-emerald-500 to-teal-500' },
  { id: 'Fashion', label: 'Fashion', icon: Shirt, accent: 'from-amber-500 to-pink-500' },
  { id: 'Home', label: 'Home & Living', icon: HomeIcon, accent: 'from-sky-500 to-indigo-500' },
  { id: 'Beauty', label: 'Beauty', icon: Sparkle, accent: 'from-pink-500 to-rose-500' },
];

const BUNDLE_PRESETS = [
  { label: 'WFH Setup', goal: 'Work from home ergonomic desk & laptop workstation', budget: 900 },
  { label: 'Pro Gaming Rig', goal: 'Competitive OLED gaming keyboard mouse spatial rig', budget: 800 },
  { label: 'Creator & Audio', goal: 'Studio lossless audio earbuds & headphones', budget: 600 },
  { label: 'Morning Espresso & Home', goal: 'Smart home purifier espresso station lighting', budget: 750 },
];

const formatCountdown = (seconds) => {
  const hrs = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, '0');
  const secs = String(seconds % 60).padStart(2, '0');
  return { hrs, mins, secs };
};

const Home = ({ addToCart, wishlist, toggleWishlist, searchKeyword, setSearchKeyword }) => {
  const catalogRef = useRef(null);
  const arrivalsRef = useRef(null);
  const flashTrackRef = useRef(null);
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();

  const [products, setProducts] = useState([]);
  const [totalProducts, setTotalProducts] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sort, setSort] = useState('latest');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [useAI, setUseAI] = useState(false);

  const [under150, setUnder150] = useState(false);
  const [topRatedOnly, setTopRatedOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);

  const [arrivals, setArrivals] = useState([]);
  const [loadingArrivals, setLoadingArrivals] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );

  // Hero Spotlight Carousel + Lightning Deal Countdown
  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const [dealSeconds, setDealSeconds] = useState(14265); // ~03:57:45

  const [recommendations, setRecommendations] = useState([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  const [bundleGoal, setBundleGoal] = useState('Work from home ergonomic desk & laptop workstation');
  const [bundleBudget, setBundleBudget] = useState(900);
  const [bundleData, setBundleData] = useState(null);
  const [loadingBundle, setLoadingBundle] = useState(false);

  // Sync compare count reactively via compare-updated event
  const [compareCount, setCompareCount] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('compareIds') || '[]').length;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    const syncCompare = () => {
      try {
        setCompareCount(JSON.parse(localStorage.getItem('compareIds') || '[]').length);
      } catch {
        setCompareCount(0);
      }
    };
    window.addEventListener('compare-updated', syncCompare);
    return () => window.removeEventListener('compare-updated', syncCompare);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setDealSeconds((prev) => (prev > 0 ? prev - 1 : 14400));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (arrivals.length <= 1) return;
    const autoSlide = setInterval(() => {
      setSpotlightIndex((prev) => (prev + 1) % Math.min(arrivals.length, 5));
    }, 5000);
    return () => clearInterval(autoSlide);
  }, [arrivals]);

  const fetchFreshArrivals = useCallback(
    async (showToast = false) => {
      setLoadingArrivals(true);
      try {
        const { data } = await api.get('/products', {
          params: { sort: 'latest', limit: 10, page: 1 }
        });
        const list = data.products || [];
        setArrivals(showToast ? [...list].sort(() => Math.random() - 0.5) : list);
        setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        if (showToast) {
          addToast(`Fresh arrivals refreshed (${list.length} newest drops synced).`, 'success');
        }
      } catch {
        if (showToast) addToast('Could not refresh arrivals right now.', 'error');
      } finally {
        setLoadingArrivals(false);
      }
    },
    [addToast]
  );

  const generateAIBundle = useCallback(
    async (goalArg = bundleGoal, budgetArg = bundleBudget) => {
      setLoadingBundle(true);
      try {
        const { data } = await api.post('/ai/bundle-builder', {
          goal: goalArg,
          maxBudget: budgetArg
        });
        if (data?.success) {
          setBundleData(data);
        }
      } catch {
        addToast('AI Bundle Concierge could not build a bundle right now.', 'error');
      } finally {
        setLoadingBundle(false);
      }
    },
    [bundleGoal, bundleBudget, addToast]
  );

  useEffect(() => {
    fetchFreshArrivals(false);
    generateAIBundle('Work from home ergonomic desk & laptop workstation', 900);
  }, [fetchFreshArrivals, generateAIBundle]);

  useEffect(() => {
    const fetchRecommendations = async () => {
      setLoadingRecs(true);
      try {
        const { data } = await api.get('/search/recommendations?limit=4');
        if (data.success) {
          setRecommendations(data.recommendations);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoadingRecs(false);
      }
    };
    fetchRecommendations();
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      setError('');
      try {
        if (searchKeyword) {
          const { data } = await api.get('/search', {
            params: {
              q: searchKeyword,
              category: selectedCategory,
              sort,
              useAI,
              maxPrice: under150 ? 150 : undefined
            }
          });
          let list = data.products || [];
          if (topRatedOnly) list = list.filter((p) => (p.rating || 0) >= 4.7);
          if (inStockOnly) list = list.filter((p) => (p.stock || 0) > 0);
          setProducts(list);
          setTotalProducts(list.length);
          setPages(1);
        } else {
          const { data } = await api.get('/products', {
            params: {
              keyword: searchKeyword,
              category: selectedCategory,
              sort,
              page,
              limit: 12,
              maxPrice: under150 ? 150 : undefined,
              minRating: topRatedOnly ? 4.7 : undefined,
              inStock: inStockOnly ? 'true' : undefined
            }
          });
          setProducts(data.products || []);
          setTotalProducts(data.totalProducts ?? (data.products || []).length);
          setPages(data.pages || 1);
        }
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load products');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [searchKeyword, selectedCategory, sort, page, useAI, under150, topRatedOnly, inStockOnly]);

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, searchKeyword, under150, topRatedOnly, inStockOnly]);

  const spotlightList = arrivals.slice(0, 5);
  const currentSpotlight = spotlightList[spotlightIndex % Math.max(1, spotlightList.length)];
  const { hrs, mins, secs } = formatCountdown(dealSeconds);

  const handleSelectDepartment = (catId) => {
    setSelectedCategory(catId);
    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-white dark:bg-[#050505] text-gray-900 dark:text-white font-sans selection:bg-indigo-500/30 overflow-hidden transition-colors duration-300">
      {/* Flipkart-Style Department Quick-Dock */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 pt-6 pb-4 relative z-20">
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5 sm:gap-3 bg-gray-50/90 dark:bg-white/[0.03] border border-gray-200/80 dark:border-white/10 rounded-3xl p-3 sm:p-4 backdrop-blur-md shadow-sm">
          {CATEGORY_TILES.map((tile) => {
            const Icon = tile.icon;
            const active = selectedCategory === tile.id;
            return (
              <motion.button
                type="button"
                key={tile.id}
                whileHover={{ y: -3 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => handleSelectDepartment(tile.id)}
                className={`flex flex-col items-center justify-center gap-2 py-2.5 px-2 rounded-2xl transition-all ${
                  active
                    ? 'bg-white dark:bg-white/10 shadow-md ring-2 ring-indigo-500/60'
                    : 'hover:bg-white/70 dark:hover:bg-white/5'
                }`}
              >
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tile.accent} text-white flex items-center justify-center shadow-sm`}>
                  <Icon size={18} />
                </div>
                <span className="text-[11px] sm:text-xs font-bold text-gray-800 dark:text-gray-200 truncate w-full text-center">
                  {tile.label}
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      {/* Dual-Column Aligned Hero Showcase + Spotlight Carousel */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 py-8 lg:py-12 relative z-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center rounded-[2rem] p-6 sm:p-10 lg:p-12 bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-[#0c1020] dark:via-[#08090f] dark:to-[#130d21] border border-gray-200/80 dark:border-white/10 shadow-xl relative overflow-hidden">
          <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

          {/* Left Hero Copy */}
          <div className="lg:col-span-7 relative z-10 text-center lg:text-left flex flex-col items-center lg:items-start">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="inline-flex items-center gap-2 bg-white/80 dark:bg-white/5 backdrop-blur-xl border border-indigo-200 dark:border-white/10 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-300 mb-6 shadow-sm"
            >
              <Sparkles size={14} className="animate-pulse" /> Next-Gen AI Flagship Commerce
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-5xl sm:text-6xl xl:text-7xl font-black tracking-tighter leading-[0.95] mb-6 text-transparent bg-clip-text bg-gradient-to-r from-gray-900 via-indigo-700 to-gray-700 dark:from-white dark:via-indigo-200 dark:to-white/60 animate-gradient-text"
            >
              Elevate Your <br /> Everyday Gear.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-base sm:text-lg text-gray-600 dark:text-gray-300 max-w-xl mb-8 font-medium leading-relaxed"
            >
              24+ flagship releases across Electronics, Audio, Gaming, Wearables, Fashion & Beauty — backed by AI bundle pricing and real-time arrival drops.
            </motion.p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 mb-8">
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => arrivalsRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-gray-900 dark:bg-white !text-white dark:!text-black px-8 py-4 rounded-full font-black text-base flex items-center gap-2.5 shadow-lg hover:shadow-xl transition-all"
              >
                Explore Drops <Flame size={18} className="text-amber-400 dark:text-orange-500" />
              </motion.button>
              <motion.button
                type="button"
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
                className="bg-white dark:bg-white/10 border border-gray-200 dark:border-white/15 px-8 py-4 rounded-full font-bold text-base flex items-center gap-2 hover:border-indigo-400 transition-all shadow-sm"
              >
                Shop Collection <ArrowRight size={18} />
              </motion.button>
            </div>

            <div className="grid grid-cols-3 gap-4 w-full max-w-lg pt-5 border-t border-gray-200/80 dark:border-white/10 text-xs font-bold text-gray-600 dark:text-gray-400">
              <div className="flex items-center justify-center lg:justify-start gap-2">
                <Truck size={15} className="text-indigo-500 shrink-0" /> 2-Day Express
              </div>
              <div className="flex items-center justify-center lg:justify-start gap-2">
                <Sparkles size={15} className="text-purple-500 shrink-0" /> 10% AI Bundles
              </div>
              <div className="flex items-center justify-center lg:justify-start gap-2">
                <ShieldCheck size={15} className="text-emerald-500 shrink-0" /> Verified Gear
              </div>
            </div>
          </div>

          {/* Right Column: Auto-Rotating Spotlight Carousel */}
          <div className="lg:col-span-5 relative z-10">
            {currentSpotlight ? (
              <div className="bg-white/90 dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 rounded-3xl p-5 sm:p-6 shadow-xl backdrop-blur-xl relative">
                <div className="flex items-center justify-between mb-4">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-indigo-600 text-white">
                    <Sparkles size={11} /> Featured Drop
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous spotlight item"
                      onClick={() =>
                        setSpotlightIndex((prev) => (prev - 1 + spotlightList.length) % spotlightList.length)
                      }
                      className="p-1.5 rounded-full bg-gray-100 dark:bg-white/10 hover:bg-indigo-600 hover:text-white transition-colors"
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next spotlight item"
                      onClick={() => setSpotlightIndex((prev) => (prev + 1) % spotlightList.length)}
                      className="p-1.5 rounded-full bg-gray-100 dark:bg-white/10 hover:bg-indigo-600 hover:text-white transition-colors"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentSpotlight.id}
                    initial={{ opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -18 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    <Link to={`/product/${currentSpotlight.id}`} className="block aspect-[16/10] rounded-2xl overflow-hidden bg-gray-100 dark:bg-black/40">
                      <img
                        src={currentSpotlight.image}
                        alt={currentSpotlight.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                      />
                    </Link>

                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                          {currentSpotlight.category}
                        </p>
                        <Link to={`/product/${currentSpotlight.id}`}>
                          <h3 className="text-lg font-black text-gray-900 dark:text-white truncate hover:text-indigo-600 dark:hover:text-indigo-300">
                            {currentSpotlight.name}
                          </h3>
                        </Link>
                      </div>
                      <span className="text-xl font-black text-gray-900 dark:text-white shrink-0">
                        {formatPrice(currentSpotlight.price)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-500">
                        <Star size={14} fill="currentColor" /> {currentSpotlight.rating} ({currentSpotlight.reviewsCount} reviews)
                      </span>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => addToCart(currentSpotlight)}
                        className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md"
                      >
                        <ShoppingCart size={14} /> Add to Cart
                      </motion.button>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="flex items-center justify-center gap-1.5 mt-4">
                  {spotlightList.map((item, i) => (
                    <button
                      type="button"
                      key={item.id}
                      aria-label={`Spotlight ${i + 1}`}
                      onClick={() => setSpotlightIndex(i)}
                      className={`h-1.5 rounded-full transition-all ${
                        i === spotlightIndex % spotlightList.length
                          ? 'w-6 bg-indigo-600 dark:bg-indigo-400'
                          : 'w-2 bg-gray-300 dark:bg-white/20'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="aspect-[4/3] rounded-3xl skeleton-shimmer" />
            )}
          </div>
        </div>
      </section>

      {/* Amazon / Flipkart Lightning Flash Deals Carousel */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 py-10 relative z-20">
        <div className="rounded-3xl p-6 sm:p-8 bg-gradient-to-r from-amber-500/10 via-rose-500/5 to-indigo-500/10 border border-amber-300/60 dark:border-amber-500/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-500 text-white text-xs font-black uppercase tracking-wider shadow-md">
                <Zap size={14} fill="currentColor" /> Lightning Deals
              </div>
              <div className="flex items-center gap-1.5 font-mono text-sm font-black text-gray-900 dark:text-white bg-white/80 dark:bg-black/40 px-3.5 py-1.5 rounded-xl border border-gray-200 dark:border-white/10">
                <Clock size={14} className="text-rose-500" />
                <span>{hrs}h</span>:<span>{mins}m</span>:<span>{secs}s</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Scroll deals left"
                onClick={() => flashTrackRef.current?.scrollBy({ left: -320, behavior: 'smooth' })}
                className="p-2.5 rounded-full bg-white dark:bg-white/10 border border-gray-200 dark:border-white/10 hover:bg-indigo-600 hover:text-white transition-colors shadow-sm"
              >
                <ArrowLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Scroll deals right"
                onClick={() => flashTrackRef.current?.scrollBy({ left: 320, behavior: 'smooth' })}
                className="p-2.5 rounded-full bg-white dark:bg-white/10 border border-gray-200 dark:border-white/10 hover:bg-indigo-600 hover:text-white transition-colors shadow-sm"
              >
                <ArrowRight size={16} />
              </button>
            </div>
          </div>

          <div
            ref={flashTrackRef}
            className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory hide-scrollbar"
          >
            {(arrivals.length > 0 ? arrivals : products).slice(0, 8).map((deal) => {
              const claimedPct = Math.min(94, Math.max(45, 100 - (deal.stock || 5) * 2));
              return (
                <div
                  key={`deal-${deal.id}`}
                  className="snap-start shrink-0 w-64 bg-white dark:bg-[#11131d] border border-gray-200 dark:border-white/10 rounded-2xl p-4 flex flex-col justify-between shadow-sm hover:shadow-lg transition-all"
                >
                  <div>
                    <Link to={`/product/${deal.id}`} className="block relative aspect-[4/3] rounded-xl overflow-hidden bg-gray-100 dark:bg-black/40 mb-3">
                      <img src={deal.image} alt={deal.name} loading="lazy" className="w-full h-full object-cover" />
                      <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white">
                        17% OFF
                      </span>
                    </Link>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {deal.category}
                    </p>
                    <Link to={`/product/${deal.id}`}>
                      <h4 className="font-bold text-sm text-gray-900 dark:text-white line-clamp-2 min-h-[2.5rem] mb-2 hover:text-indigo-500">
                        {deal.name}
                      </h4>
                    </Link>
                  </div>

                  <div className="space-y-2.5 mt-auto">
                    <div>
                      <div className="flex justify-between text-[10px] font-bold text-gray-500 dark:text-gray-400 mb-1">
                        <span>{claimedPct}% Claimed</span>
                        <span className="text-amber-600 dark:text-amber-400">{deal.stock} left</span>
                      </div>
                      <div className="h-1.5 bg-gray-200 dark:bg-white/10 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-amber-500 to-rose-500 rounded-full"
                          style={{ width: `${claimedPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <span className="font-black text-base text-gray-900 dark:text-white block leading-none">
                          {formatPrice(deal.price)}
                        </span>
                        <span className="text-[11px] text-gray-400 line-through">
                          {formatPrice(parseFloat(deal.price) * 1.2)}
                        </span>
                      </div>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.92 }}
                        disabled={deal.stock <= 0}
                        onClick={() => addToCart(deal)}
                        className="px-3 py-2 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-black font-bold text-xs hover:bg-indigo-600 hover:text-white dark:hover:bg-indigo-500 dark:hover:text-white transition-colors"
                      >
                        Grab Deal
                      </motion.button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Newest Refresh Arrivals - Live Drop Bar */}
      <section ref={arrivalsRef} className="max-w-[1600px] mx-auto px-4 sm:px-6 py-14 relative z-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-500/15 border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-black uppercase tracking-widest mb-3">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              Newest Refresh Arrivals
            </div>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight">Just Dropped</h2>
            <p className="text-gray-600 dark:text-gray-400 mt-2">
              Real-time release feed across 7 departments &bull; Synced at{' '}
              <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">{lastRefreshed}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            {compareCount > 0 && (
              <Link
                to="/compare"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-indigo-50 dark:bg-indigo-500/15 border border-indigo-200 dark:border-indigo-500/30 text-indigo-700 dark:text-indigo-300 text-sm font-bold hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
              >
                <Scale size={16} /> Compare ({compareCount})
              </Link>
            )}
            <motion.button
              type="button"
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => fetchFreshArrivals(true)}
              disabled={loadingArrivals}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gray-900 dark:bg-white text-white dark:text-black font-bold text-sm shadow-lg hover:shadow-xl transition-all disabled:opacity-60"
            >
              <RefreshCw size={16} className={loadingArrivals ? 'animate-spin' : ''} />
              {loadingArrivals ? 'Refreshing Drops...' : 'Refresh Arrivals'}
            </motion.button>
          </div>
        </div>

        {loadingArrivals && arrivals.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="rounded-3xl p-4 border border-gray-200 dark:border-white/10">
                <div className="w-full aspect-square rounded-2xl skeleton-shimmer mb-4" />
                <div className="h-4 w-2/3 rounded-full skeleton-shimmer mb-2" />
                <div className="h-8 w-full rounded-xl skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {arrivals.slice(0, 4).map((product, idx) => (
              <motion.div
                key={`arrival-${product.id}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
                className="h-full"
              >
                <ProductCard
                  product={product}
                  addToCart={addToCart}
                  wishlist={wishlist}
                  toggleWishlist={toggleWishlist}
                />
              </motion.div>
            ))}
          </div>
        )}
      </section>

      {/* AI Smart Bundle Concierge */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 py-12 relative z-20">
        <div className="rounded-3xl p-6 sm:p-10 bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-indigo-950/50 dark:via-[#0b0d17] dark:to-purple-950/40 border border-indigo-200/80 dark:border-indigo-500/25 shadow-xl relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-80 h-80 bg-indigo-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 flex flex-col lg:flex-row justify-between gap-8 items-start lg:items-center mb-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2">
                <Layers size={14} /> Built Different &bull; AI Architecture
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight mb-2">
                Spark AI Smart Bundle Concierge
              </h2>
              <p className="text-gray-600 dark:text-gray-300 text-sm sm:text-base">
                Describe your setup or goal and budget — Spark AI selects compatible flagship products and applies an automatic{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">10% bundle savings</strong>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {BUNDLE_PRESETS.map((preset) => (
                <button
                  type="button"
                  key={preset.label}
                  onClick={() => {
                    setBundleGoal(preset.goal);
                    setBundleBudget(preset.budget);
                    generateAIBundle(preset.goal, preset.budget);
                  }}
                  className="px-4 py-2 rounded-full text-xs font-bold bg-white dark:bg-white/10 border border-gray-200 dark:border-white/15 hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors shadow-sm"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              generateAIBundle(bundleGoal, bundleBudget);
            }}
            className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-white/80 dark:bg-black/40 p-4 rounded-2xl border border-gray-200 dark:border-white/10 mb-8"
          >
            <div className="lg:col-span-6 flex items-center gap-3 px-2">
              <Sparkles size={18} className="text-indigo-500 shrink-0" />
              <input
                type="text"
                value={bundleGoal}
                onChange={(e) => setBundleGoal(e.target.value)}
                placeholder="e.g. Ergonomic coding & gaming desk setup..."
                className="w-full bg-transparent outline-none text-sm sm:text-base font-medium text-gray-900 dark:text-white"
              />
            </div>

            <div className="lg:col-span-4 flex items-center gap-3 px-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-500 whitespace-nowrap">
                Budget: <span className="text-indigo-600 dark:text-indigo-400">{formatPrice(bundleBudget)}</span>
              </span>
              <input
                type="range"
                min="150"
                max="2200"
                step="50"
                value={bundleBudget}
                onChange={(e) => setBundleBudget(Number(e.target.value))}
                className="w-full accent-indigo-600 cursor-pointer"
              />
            </div>

            <div className="lg:col-span-2">
              <motion.button
                type="submit"
                whileTap={{ scale: 0.96 }}
                disabled={loadingBundle}
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold py-3 px-5 rounded-xl text-sm shadow-lg disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Zap size={15} /> {loadingBundle ? 'Curating...' : 'Build Bundle'}
              </motion.button>
            </div>
          </form>

          {loadingBundle ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-28 rounded-2xl skeleton-shimmer" />
              ))}
            </div>
          ) : bundleData && bundleData.products?.length > 0 ? (
            <div className="relative z-10 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {bundleData.products.map((item) => (
                  <Link
                    key={`bundle-${item.id}`}
                    to={`/product/${item.id}`}
                    className="flex items-center gap-4 p-4 rounded-2xl bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:border-indigo-400 transition-all group"
                  >
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 bg-gray-100 dark:bg-black/40"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block">
                        {item.category}
                      </span>
                      <h4 className="font-bold text-sm text-gray-900 dark:text-white truncate group-hover:text-indigo-600 dark:group-hover:text-indigo-300">
                        {item.name}
                      </h4>
                      <span className="text-sm font-black text-gray-900 dark:text-white">
                        {formatPrice(item.price)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-white/90 dark:bg-black/40 border border-indigo-200 dark:border-indigo-500/25">
                <div>
                  <p className="text-sm text-gray-700 dark:text-gray-200 font-medium mb-1">
                    <Sparkles size={14} className="inline mr-1.5 text-indigo-500" />
                    {bundleData.rationale}
                  </p>
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs uppercase font-bold text-gray-500">Smart Bundle Total:</span>
                    <span className="text-2xl font-black text-gray-900 dark:text-white">
                      {formatPrice(bundleData.bundlePrice)}
                    </span>
                    {bundleData.savings > 0 && (
                      <>
                        <span className="text-sm text-gray-400 line-through">{formatPrice(bundleData.subtotal)}</span>
                        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                          Save {formatPrice(bundleData.savings)} ({bundleData.discountPct}% off)
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <motion.button
                  type="button"
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    bundleData.products.forEach((p) => addToCart(p, 1));
                    addToast(`Added all ${bundleData.products.length} AI bundle items to cart!`, 'success');
                  }}
                  className="bg-gray-900 dark:bg-white text-white dark:text-black font-black px-7 py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-lg shrink-0"
                >
                  <ShoppingCart size={18} /> Add Complete Bundle ({bundleData.products.length})
                </motion.button>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Recommended For You / Trending */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 py-14 relative z-20">
        <div className="flex items-end justify-between mb-10">
          <div>
            <h2 className="text-4xl md:text-5xl font-black tracking-tight mb-3">
              {localStorage.getItem('userInfo') ? 'Curated For You' : 'Trending Now'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400 text-lg">Handpicked selections based on global trends and AI analytics.</p>
          </div>
          <button
            type="button"
            onClick={() => catalogRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="hidden md:flex items-center gap-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300 font-bold transition-colors"
          >
            View All <ArrowRight size={16} />
          </button>
        </div>

        {loadingRecs ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="rounded-3xl p-4 border border-gray-200 dark:border-white/10 bg-white dark:bg-white/[0.02]">
                <div className="w-full aspect-square rounded-2xl skeleton-shimmer mb-4" />
                <div className="h-4 w-1/3 rounded-full skeleton-shimmer mb-2" />
                <div className="h-5 w-3/4 rounded-full skeleton-shimmer mb-4" />
                <div className="h-10 w-full rounded-xl skeleton-shimmer" />
              </div>
            ))}
          </div>
        ) : recommendations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
            {recommendations.map((rec) => (
              <motion.div
                key={`rec-${rec.product.id}`}
                whileHover={{ y: -6 }}
                className="relative h-full flex flex-col justify-between bg-white dark:bg-white/[0.02] border border-gray-200 dark:border-white/10 rounded-3xl p-4 transition-all hover:border-indigo-200 dark:hover:bg-white/[0.04] dark:hover:border-white/20 shadow-sm hover:shadow-xl dark:hover:shadow-[0_20px_40px_rgba(0,0,0,0.4)]"
              >
                <div className="flex-1 flex flex-col">
                  <ProductCard
                    product={rec.product}
                    addToCart={addToCart}
                    wishlist={wishlist}
                    toggleWishlist={toggleWishlist}
                  />
                </div>
                <div className="mt-4 p-3 bg-indigo-50 dark:bg-indigo-500/10 rounded-xl border border-indigo-100 dark:border-indigo-500/20 text-xs text-indigo-700 dark:text-indigo-200 font-medium flex items-center gap-1.5">
                  <Sparkles size={12} className="shrink-0 text-indigo-500" />
                  <span className="line-clamp-1">{rec.reason}</span>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="h-64 flex items-center justify-center bg-gray-50 dark:bg-white/5 rounded-3xl border border-gray-200 dark:border-white/10 backdrop-blur-md">
            <p className="text-gray-500 dark:text-gray-400">Sign in for personalized AI recommendations.</p>
          </div>
        )}
      </section>

      {/* Main Catalog - Full Multi-Department Collection */}
      <section ref={catalogRef} id="catalog" className="max-w-[1600px] mx-auto px-4 sm:px-6 py-20 border-t border-gray-200 dark:border-white/10 relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-px bg-gradient-to-r from-transparent via-indigo-300 dark:via-indigo-500/50 to-transparent"></div>

        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center mb-8 gap-6">
          <div>
            <h2 className="text-4xl sm:text-5xl font-black tracking-tight">The Collection</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              Showing {products.length} of {totalProducts} curated products
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-gray-100 dark:bg-white/5 p-1.5 rounded-3xl sm:rounded-full border border-gray-200 dark:border-white/10 backdrop-blur-md">
            {CATEGORY_TILES.map((cat) => {
              const isSelected = selectedCategory === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`relative px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-bold transition-colors ${
                    isSelected
                      ? 'text-gray-900 dark:text-black'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="homeCategoryPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      className="absolute inset-0 bg-white rounded-full shadow-md"
                    />
                  )}
                  <span className="relative z-10">{cat.id === 'Home' ? 'Home & Living' : cat.id}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 bg-gray-100 dark:bg-white/5 px-4 py-2.5 rounded-full border border-gray-200 dark:border-white/10 backdrop-blur-md">
            <SlidersHorizontal size={16} className="text-gray-500 dark:text-gray-400" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="bg-transparent text-sm font-bold text-gray-900 dark:text-white focus:outline-none appearance-none cursor-pointer pr-4"
            >
              <option value="latest" className="dark:bg-gray-900">Newest Arrivals</option>
              <option value="priceAsc" className="dark:bg-gray-900">Price: Low to High</option>
              <option value="priceDesc" className="dark:bg-gray-900">Price: High to Low</option>
              <option value="rating" className="dark:bg-gray-900">Highest Rated</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 mb-12">
          <button
            type="button"
            onClick={() => setUnder150((v) => !v)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${
              under150
                ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm'
                : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-indigo-400'
            }`}
          >
            Under {formatPrice(150)}
          </button>
          <button
            type="button"
            onClick={() => setTopRatedOnly((v) => !v)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${
              topRatedOnly
                ? 'bg-amber-500 border-amber-500 text-white shadow-sm'
                : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-amber-400'
            }`}
          >
            Top Rated (4.7★+)
          </button>
          <button
            type="button"
            onClick={() => setInStockOnly((v) => !v)}
            className={`px-4 py-1.5 rounded-full text-xs font-bold border transition-all ${
              inStockOnly
                ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                : 'bg-white dark:bg-white/5 border-gray-200 dark:border-white/10 text-gray-600 dark:text-gray-300 hover:border-emerald-400'
            }`}
          >
            In Stock & Ready
          </button>
          {(under150 || topRatedOnly || inStockOnly || selectedCategory !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setUnder150(false);
                setTopRatedOnly(false);
                setInStockOnly(false);
                setSelectedCategory('All');
              }}
              className="px-3 py-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              Reset Filters
            </button>
          )}
        </div>

        {searchKeyword && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="flex flex-col md:flex-row justify-between items-center bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-500/30 p-6 rounded-3xl mb-12 backdrop-blur-md"
          >
            <div>
              <p className="text-gray-600 dark:text-gray-300 text-lg">
                Results for: <strong className="text-indigo-600 dark:text-white text-xl">"{searchKeyword}"</strong>
              </p>
              <button
                type="button"
                onClick={() => setSearchKeyword('')}
                className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 text-sm font-bold mt-2 hover:underline"
              >
                Clear Search
              </button>
            </div>

            <div className="flex items-center gap-4 bg-white/50 dark:bg-black/40 px-6 py-3 rounded-2xl border border-indigo-200 dark:border-white/10 mt-4 md:mt-0 shadow-sm">
              <span className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-600 dark:text-indigo-400" /> AI Semantic Search
              </span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input type="checkbox" className="sr-only peer" checked={useAI} onChange={() => setUseAI(!useAI)} />
                <div className="w-11 h-6 bg-gray-300 dark:bg-gray-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-500"></div>
              </label>
            </div>
          </motion.div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 gap-y-12">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
              <div key={n} className="space-y-4">
                <div className="w-full aspect-[4/5] rounded-3xl skeleton-shimmer" />
                <div className="flex justify-between gap-4 px-1">
                  <div className="space-y-2 flex-1">
                    <div className="h-3 w-1/3 rounded-full skeleton-shimmer" />
                    <div className="h-4 w-3/4 rounded-full skeleton-shimmer" />
                  </div>
                  <div className="h-4 w-14 rounded-full skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="p-12 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 rounded-3xl text-center backdrop-blur-md">
            <h3 className="text-2xl font-bold mb-2">Error Loading Products</h3>
            <p>{error}</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-24 text-center border border-gray-200 dark:border-white/5 rounded-3xl bg-gray-50 dark:bg-white/[0.01]">
            <Search className="mx-auto text-gray-400 dark:text-gray-600 mb-6 w-16 h-16" />
            <h3 className="text-3xl font-black mb-4">No Matches Found</h3>
            <p className="text-gray-500 dark:text-gray-400 text-lg">Try adjusting your filters or search criteria.</p>
          </div>
        ) : (
          <AnimatePresence>
            <motion.div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 gap-y-10 items-stretch">
              {products.map((product, idx) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(idx * 0.04, 0.35) }}
                  className="group h-full flex flex-col"
                >
                  <div className="flex-1 flex flex-col">
                    <ProductCard
                      product={product}
                      addToCart={addToCart}
                      wishlist={wishlist}
                      toggleWishlist={toggleWishlist}
                      isMinimal={true}
                    />
                  </div>
                  {product._explanation && (
                    <div className="mt-3 p-3 bg-gray-50 dark:bg-white/5 rounded-xl border border-gray-200 dark:border-white/10 text-xs text-gray-600 dark:text-gray-400 font-medium leading-relaxed group-hover:border-indigo-300 dark:group-hover:border-indigo-500/30 transition-colors">
                      <Sparkles size={12} className="inline mr-2 text-indigo-600 dark:text-indigo-400" />
                      {product._explanation}
                    </div>
                  )}
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        )}

        {pages > 1 && (
          <div className="mt-20 flex justify-center items-center gap-6">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setPage((prev) => prev - 1)}
              className="px-6 py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-full hover:bg-gray-50 dark:hover:bg-white/10 text-gray-900 dark:text-white font-bold disabled:opacity-30 disabled:cursor-not-allowed backdrop-blur-md transition-all shadow-sm"
            >
              Prev
            </button>
            <span className="font-mono text-gray-500 dark:text-gray-400">
              {page} / {pages}
            </span>
            <button
              type="button"
              disabled={page === pages}
              onClick={() => setPage((prev) => prev + 1)}
              className="px-6 py-3 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-full hover:bg-gray-50 dark:hover:bg-white/10 text-gray-900 dark:text-white font-bold disabled:opacity-30 disabled:cursor-not-allowed backdrop-blur-md transition-all shadow-sm"
            >
              Next
            </button>
          </div>
        )}
      </section>

      {/* Feature Showcase Grid */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 py-20 mb-16 border-t border-gray-200 dark:border-white/10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Zap,
              title: 'Lightning Fast',
              desc: 'Powered by Next-Gen Edge Infrastructure for zero-latency browsing.',
              cardClass: 'bg-indigo-50 dark:bg-gradient-to-br dark:from-indigo-900/40 dark:to-black border-indigo-100 dark:border-indigo-500/20',
              iconClass: 'text-indigo-600 dark:text-indigo-400'
            },
            {
              icon: ShieldCheck,
              title: 'Military Grade Security',
              desc: 'Your data and transactions are encrypted via advanced blockchain protocols.',
              cardClass: 'bg-purple-50 dark:bg-gradient-to-br dark:from-purple-900/40 dark:to-black border-purple-100 dark:border-purple-500/20',
              iconClass: 'text-purple-600 dark:text-purple-400'
            },
            {
              icon: Star,
              title: 'Premium Quality',
              desc: 'Every product is verified for authenticity and superior craftsmanship.',
              cardClass: 'bg-blue-50 dark:bg-gradient-to-br dark:from-blue-900/40 dark:to-black border-blue-100 dark:border-blue-500/20',
              iconClass: 'text-blue-600 dark:text-blue-400'
            }
          ].map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <motion.div
                key={feat.title}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.1 }}
                whileHover={{ y: -6, scale: 1.01 }}
                className={`${feat.cardClass} border rounded-3xl p-10 text-center transition-shadow hover:shadow-xl`}
              >
                <Icon className={`mx-auto ${feat.iconClass} mb-6 animate-float-slow`} size={48} />
                <h3 className="text-2xl font-black mb-3">{feat.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 font-medium">{feat.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export default Home;
