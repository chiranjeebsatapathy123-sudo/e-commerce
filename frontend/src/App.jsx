import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useSpring } from 'framer-motion';
import { Compass, ArrowLeft } from 'lucide-react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import BackgroundEngine from './components/background/BackgroundEngine';
import SparkAIFab from './components/SparkAIFab';
import CommandPalette from './components/CommandPalette';
import CompareTrayBar from './components/CompareTrayBar';
import { ToastProvider, useToast } from './components/ToastProvider';
import api from './services/api';
import { io } from 'socket.io-client';
import './index.css';

const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const LoginRegister = lazy(() => import('./pages/LoginRegister'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Orders = lazy(() => import('./pages/Orders'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AiCopilot = lazy(() => import('./pages/AiCopilot'));
const Compare = lazy(() => import('./pages/Compare'));
const PersonalizationCenter = lazy(() => import('./pages/PersonalizationCenter'));
const DecisionWorkspace = lazy(() => import('./pages/DecisionWorkspace'));
const ShoppingRadar = lazy(() => import('./pages/ShoppingRadar'));
const CreatorStudio = lazy(() => import('./pages/CreatorStudio'));
const SocialFeed = lazy(() => import('./pages/SocialFeed'));
const SpatialGallery = lazy(() => import('./pages/SpatialGallery'));
const SparkPrime = lazy(() => import('./pages/SparkPrime'));
const LiveCommerce = lazy(() => import('./pages/LiveCommerce'));
const GroupBuy = lazy(() => import('./pages/GroupBuy'));
const Auctions = lazy(() => import('./pages/Auctions'));
const MysteryBox = lazy(() => import('./pages/MysteryBox'));
const Wallet = lazy(() => import('./pages/Wallet'));
const RewardsHub = lazy(() => import('./pages/RewardsHub'));
const EcoHub = lazy(() => import('./pages/EcoHub'));
const WholesaleB2B = lazy(() => import('./pages/WholesaleB2B'));
const Subscriptions = lazy(() => import('./pages/Subscriptions'));
const VirtualTryOn = lazy(() => import('./pages/VirtualTryOn'));
const GiftCards = lazy(() => import('./pages/GiftCards'));

// Initialize socket connection outside component so it doesn't reconnect on every render
const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000');

const RouteFallback = () => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
    <div className="relative w-12 h-12">
      <div className="absolute inset-0 rounded-full border-4 border-indigo-500/20" />
      <div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin" />
    </div>
    <p className="text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-gray-400">Loading Experience</p>
  </div>
);

const NotFoundPage = () => (
  <div className="min-h-[70vh] flex items-center justify-center px-6 py-20">
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-lg w-full text-center bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-10 sm:p-12 shadow-2xl backdrop-blur-xl"
    >
      <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
        <Compass size={32} />
      </div>
      <p className="text-xs font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-2">404 • Route Not Found</p>
      <h1 className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-white mb-4">Lost in the Universe</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-8">The page you are looking for does not exist or may have moved.</p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold px-7 py-3.5 rounded-full shadow-lg transition-all"
      >
        <ArrowLeft size={18} /> Back to Storefront
      </Link>
    </motion.div>
  </div>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
};

const ScrollProgressBar = () => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001
  });

  return (
    <motion.div
      style={{ scaleX }}
      className="fixed top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 origin-left z-[60] pointer-events-none"
    />
  );
};

const AnimatedRoutes = ({
  addToCart,
  wishlist,
  toggleWishlist,
  searchKeyword,
  setSearchKeyword,
  userInfo,
  setUserInfo,
  cart,
  removeFromCart,
  updateCartQty,
  clearCart
}) => {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <Suspense fallback={<RouteFallback />}>
          <Routes location={location}>
            <Route
              path="/"
              element={
                <Home
                  addToCart={addToCart}
                  wishlist={wishlist}
                  toggleWishlist={toggleWishlist}
                  searchKeyword={searchKeyword}
                  setSearchKeyword={setSearchKeyword}
                />
              }
            />
            <Route
              path="/product/:id"
              element={
                <ProductDetails
                  addToCart={addToCart}
                  wishlist={wishlist}
                  toggleWishlist={toggleWishlist}
                  userInfo={userInfo}
                />
              }
            />
            <Route
              path="/cart"
              element={
                <Cart
                  cart={cart}
                  removeFromCart={removeFromCart}
                  updateCartQty={updateCartQty}
                  addToCart={addToCart}
                />
              }
            />
            <Route
              path="/wishlist"
              element={
                <Wishlist
                  wishlist={wishlist}
                  toggleWishlist={toggleWishlist}
                  addToCart={addToCart}
                />
              }
            />
            <Route
              path="/compare"
              element={
                <Compare
                  addToCart={addToCart}
                  wishlist={wishlist}
                  toggleWishlist={toggleWishlist}
                />
              }
            />
            <Route
              path="/login"
              element={
                <LoginRegister userInfo={userInfo} setUserInfo={setUserInfo} />
              }
            />
            <Route
              path="/checkout"
              element={
                <Checkout
                  userInfo={userInfo}
                  cart={cart}
                  clearCart={clearCart}
                />
              }
            />
            <Route path="/orders" element={<Orders userInfo={userInfo} />} />
            <Route
              path="/admin"
              element={<AdminDashboard userInfo={userInfo} />}
            />
            <Route
              path="/ai"
              element={
                <AiCopilot
                  addToCart={addToCart}
                  wishlist={wishlist}
                  toggleWishlist={toggleWishlist}
                />
              }
            />
            <Route path="/personalization" element={<PersonalizationCenter userInfo={userInfo} />} />
            <Route path="/workspace" element={<DecisionWorkspace userInfo={userInfo} addToCart={addToCart} />} />
            <Route path="/radar" element={<ShoppingRadar userInfo={userInfo} />} />
            <Route path="/creator" element={<CreatorStudio userInfo={userInfo} />} />
            <Route path="/social" element={<SocialFeed addToCart={addToCart} />} />
            <Route path="/spatial" element={<SpatialGallery addToCart={addToCart} />} />
            <Route path="/prime" element={<SparkPrime userInfo={userInfo} addToCart={addToCart} />} />
            <Route path="/live" element={<LiveCommerce addToCart={addToCart} />} />
            <Route path="/group-buy" element={<GroupBuy addToCart={addToCart} />} />
            <Route path="/auctions" element={<Auctions userInfo={userInfo} />} />
            <Route path="/mystery-box" element={<MysteryBox userInfo={userInfo} />} />
            <Route path="/wallet" element={<Wallet userInfo={userInfo} />} />
            <Route path="/rewards" element={<RewardsHub userInfo={userInfo} />} />
            <Route path="/eco" element={<EcoHub userInfo={userInfo} addToCart={addToCart} />} />
            <Route path="/wholesale" element={<WholesaleB2B userInfo={userInfo} addToCart={addToCart} />} />
            <Route path="/subscriptions" element={<Subscriptions userInfo={userInfo} />} />
            <Route path="/virtual-try-on" element={<VirtualTryOn />} />
            <Route path="/gift-cards" element={<GiftCards userInfo={userInfo} />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </motion.div>
    </AnimatePresence>
  );
};

function AppContent() {
  const { addToast } = useToast();
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('theme') || 'dark';
  });

  const [userInfo, setUserInfo] = useState(() => {
    const saved = localStorage.getItem('userInfo');
    return saved ? JSON.parse(saved) : null;
  });

  const [cart, setCart] = useState(() => {
    const saved = localStorage.getItem('cart');
    return saved ? JSON.parse(saved) : [];
  });

  const [wishlist, setWishlist] = useState(() => {
    const saved = localStorage.getItem('wishlist');
    return saved ? JSON.parse(saved) : [];
  });

  const [searchKeyword, setSearchKeyword] = useState('');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [liveActivity, setLiveActivity] = useState(null);
  const hydratedUserRef = useRef(null);

  useEffect(() => {
    socket.on('live_activity', (data) => {
      setLiveActivity(data);
      setTimeout(() => setLiveActivity(null), 5000);
    });

    return () => {
      socket.off('live_activity');
    };
  }, []);

  useEffect(() => {
    const handleOpen = () => setIsCommandPaletteOpen(true);
    document.addEventListener('open-command-palette', handleOpen);
    return () => document.removeEventListener('open-command-palette', handleOpen);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!userInfo || !userInfo.token) {
      hydratedUserRef.current = null;
      return;
    }

    let cancelled = false;
    const hydrateUserLists = async () => {
      try {
        const [cartRes, wishlistRes] = await Promise.all([
          api.get('/users/cart'),
          api.get('/users/wishlist')
        ]);
        if (cancelled) return;

        const remoteCart = Array.isArray(cartRes.data) ? cartRes.data : [];
        const remoteWishlist = Array.isArray(wishlistRes.data) ? wishlistRes.data : [];

        setCart((localCart) => {
          const merged = new Map();
          remoteCart.forEach((item) => merged.set(item.id, item));
          localCart.forEach((item) => {
            if (!merged.has(item.id)) merged.set(item.id, item);
          });
          return Array.from(merged.values());
        });

        setWishlist((localWishlist) => {
          const merged = new Map();
          remoteWishlist.forEach((item) => merged.set(item.id, item));
          localWishlist.forEach((item) => {
            if (!merged.has(item.id)) merged.set(item.id, item);
          });
          return Array.from(merged.values());
        });
      } catch {
        // Keep local cart/wishlist if sync endpoint is unavailable
      } finally {
        if (!cancelled) {
          hydratedUserRef.current = userInfo.id || userInfo.email;
        }
      }
    };

    hydrateUserLists();
    return () => {
      cancelled = true;
    };
  }, [userInfo]);

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
    const userKey = userInfo ? userInfo.id || userInfo.email : null;
    if (userKey && hydratedUserRef.current === userKey) {
      api.post('/users/cart/sync', { cart }).catch(() => {});
    }
  }, [cart, userInfo]);

  useEffect(() => {
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
    const userKey = userInfo ? userInfo.id || userInfo.email : null;
    if (userKey && hydratedUserRef.current === userKey) {
      api.post('/users/wishlist/sync', { wishlist }).catch(() => {});
    }
  }, [wishlist, userInfo]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const logout = () => {
    setUserInfo(null);
    localStorage.removeItem('userInfo');
  };

  const addToCart = (product, quantity = 1) => {
    const qty = Math.max(1, Number(quantity) || 1);
    const maxStock = product.stock ?? 99;
    const existing = cart.find((item) => item.id === product.id);
    const currentQty = existing ? existing.quantity : 0;

    if (currentQty + qty > maxStock) {
      addToast(`Cannot add more items. Only ${maxStock} units available for ${product.name}.`, 'error');
      return;
    }

    setCart((prevCart) => {
      const exists = prevCart.find((item) => item.id === product.id);
      if (exists) {
        const newQty = Math.min(maxStock, exists.quantity + qty);
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, quantity: newQty } : item
        );
      }
      return [...prevCart, { ...product, quantity: Math.min(qty, maxStock) }];
    });
    addToast(`Added ${qty > 1 ? `${qty}× ` : ''}${product.name} to cart.`, 'success');
  };

  const removeFromCart = (id) => {
    const removed = cart.find((item) => item.id === id);
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
    if (removed) {
      addToast(`Removed ${removed.name} from cart.`, 'info');
    }
  };

  const updateCartQty = (id, quantity) => {
    setCart((prevCart) =>
      prevCart.map((item) =>
        item.id === id ? { ...item, quantity: Math.max(1, quantity) } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const toggleWishlist = (product) => {
    const exists = wishlist.some((item) => item.id === product.id);
    setWishlist((prevWishlist) => {
      if (prevWishlist.some((item) => item.id === product.id)) {
        return prevWishlist.filter((item) => item.id !== product.id);
      }
      return [...prevWishlist, product];
    });
    addToast(
      exists ? `Removed ${product.name} from wishlist.` : `Saved ${product.name} to wishlist.`,
      exists ? 'info' : 'success'
    );
  };

  return (
    <Router>
      <ScrollToTop />
      <ScrollProgressBar />
      <BackgroundEngine theme={theme} />
      <div className="app-layout">
        <Navbar
          userInfo={userInfo}
          logout={logout}
          cart={cart}
          wishlist={wishlist}
          theme={theme}
          toggleTheme={toggleTheme}
          onSearch={setSearchKeyword}
        />

        <AnimatePresence>
          {liveActivity && (
            <motion.div
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              className="live-activity-ticker bg-gradient-to-r from-indigo-600 to-purple-600 text-white py-2 px-4 text-center text-xs sm:text-sm font-semibold flex justify-center items-center gap-2 shadow-md"
            >
              <span className="w-2 h-2 rounded-full bg-white animate-pulse inline-block" />
              {liveActivity}
            </motion.div>
          )}
        </AnimatePresence>

        <main className="main-content-area">
          <AnimatedRoutes
            addToCart={addToCart}
            wishlist={wishlist}
            toggleWishlist={toggleWishlist}
            searchKeyword={searchKeyword}
            setSearchKeyword={setSearchKeyword}
            userInfo={userInfo}
            setUserInfo={setUserInfo}
            cart={cart}
            removeFromCart={removeFromCart}
            updateCartQty={updateCartQty}
            clearCart={clearCart}
          />
        </main>
        <Footer />
        <CompareTrayBar />
        <SparkAIFab />
        <CommandPalette isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} userInfo={userInfo} />
      </div>
    </Router>
  );
}

function App() {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
}

export default App;
