import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './pages/Home';
import BackgroundEngine from './components/background/BackgroundEngine';
import SparkAIFab from './components/SparkAIFab';
import CommandPalette from './components/CommandPalette';
import { ToastProvider } from './components/ToastProvider';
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
  <div className="min-h-[60vh] flex items-center justify-center">
    <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

function App() {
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
    setCart((prevCart) => {
      const exists = prevCart.find((item) => item.id === product.id);
      if (exists) {
        const newQty = exists.quantity + qty;
        if (newQty > maxStock) {
          alert(`Cannot add more items. Only ${maxStock} items remaining in stock.`);
          return prevCart;
        }
        return prevCart.map((item) =>
          item.id === product.id ? { ...item, quantity: newQty } : item
        );
      }
      return [...prevCart, { ...product, quantity: Math.min(qty, maxStock) }];
    });
  };

  const removeFromCart = (id) => {
    setCart((prevCart) => prevCart.filter((item) => item.id !== id));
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
    setWishlist((prevWishlist) => {
      const exists = prevWishlist.find((item) => item.id === product.id);
      if (exists) {
        return prevWishlist.filter((item) => item.id !== product.id);
      }
      return [...prevWishlist, product];
    });
  };

  return (
    <ToastProvider>
      <Router>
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

          {liveActivity && (
            <div
              className="live-activity-ticker animate-fade-in"
              style={{
                background: 'var(--accent)',
                color: 'white',
                padding: '8px 16px',
                textAlign: 'center',
                fontSize: '0.85rem',
                fontWeight: 500,
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span
                className="pulse-dot"
                style={{
                  background: 'white',
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  display: 'inline-block',
                  animation: 'pulse 1.5s infinite'
                }}
              ></span>
              {liveActivity}
            </div>
          )}

          <main className="main-content-area">
            <Suspense fallback={<RouteFallback />}>
              <Routes>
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
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <SparkAIFab />
          <CommandPalette isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} userInfo={userInfo} />
        </div>
      </Router>
    </ToastProvider>
  );
}

export default App;
