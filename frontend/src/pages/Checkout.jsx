import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { CreditCard, CheckCircle2, ShieldCheck, Zap, Tag } from 'lucide-react';
import { motion } from 'framer-motion';
import { io } from 'socket.io-client';
import { useWallet } from '../contexts/WalletContext';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from '../components/ToastProvider';

const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000');

const Checkout = ({ userInfo, cart, clearCart }) => {
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();

  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('United States');

  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);

  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [placedOrder, setPlacedOrder] = useState(null);

  const { walletAddress, connectWallet } = useWallet();

  useEffect(() => {
    if (!userInfo) {
      navigate('/login?redirect=/checkout');
    } else if (cart.length === 0 && step !== 3) {
      navigate('/cart');
    } else if (userInfo?.name) {
      setName(userInfo.name);
    }
  }, [userInfo, cart, navigate, step]);

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const discountAmount = appliedPromo ? Number((subtotal * appliedPromo.rate).toFixed(2)) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const shipping = discountedSubtotal > 150 || discountedSubtotal === 0 ? 0 : 9.99;
  const total = Number((discountedSubtotal + shipping).toFixed(2));
  const estimatedDelivery = new Date(Date.now() + 2 * 86400000).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric'
  });

  const handleApplyPromo = (e) => {
    e.preventDefault();
    const code = promoCode.trim().toUpperCase();
    if (!code) return;
    if (code === 'SPARK10' || code === 'WELCOME10') {
      setAppliedPromo({ code, rate: 0.1 });
      addToast(`Promo code ${code} applied (10% off)!`, 'success');
    } else {
      addToast('Invalid promo code. Try SPARK10 for 10% off.', 'error');
    }
  };

  const handleShippingSubmit = (e) => {
    e.preventDefault();
    setStep(2);
  };

  const handlePaymentSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setLoading(true);
    setError('');

    const orderItems = cart.map((item) => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity
    }));

    const shippingAddress = { name, address, city, postalCode, country };

    try {
      const { data } = await api.post('/orders', {
        orderItems,
        shippingAddress,
        paymentMethod: 'Card',
        totalPrice: total
      });
      setPlacedOrder(data);

      if (orderItems.length > 0) {
        socket.emit('activity', `Someone in ${city || 'your area'} just bought ${orderItems[0].name}!`);
      }

      clearCart();
      setStep(3);
      addToast('Order placed successfully!', 'success');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to place your order. Check product stock levels.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCryptoPayment = async (e) => {
    e.preventDefault();
    if (!walletAddress) {
      const walletRes = await connectWallet();
      if (!walletRes?.ok) {
        addToast(walletRes?.error || 'Web3 wallet connection canceled.', 'error');
        return;
      }
    }

    setLoading(true);
    setError('');

    setTimeout(async () => {
      try {
        const orderItems = cart.map((item) => ({
          id: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity
        }));

        const shippingAddress = { name, address, city, postalCode, country };

        const { data } = await api.post('/orders', {
          orderItems,
          shippingAddress,
          paymentMethod: 'Crypto (Web3)',
          totalPrice: total
        });

        setPlacedOrder(data);
        if (orderItems.length > 0) {
          socket.emit('activity', `Someone in ${city || 'your area'} just bought ${orderItems[0].name} using Crypto!`);
        }
        clearCart();
        setStep(3);
        addToast('Crypto order confirmed!', 'success');
      } catch (err) {
        const msg = err.response?.data?.message || 'Crypto payment failed.';
        setError(msg);
        addToast(msg, 'error');
      } finally {
        setLoading(false);
      }
    }, 1500);
  };

  if (step === 3 && placedOrder) {
    return (
      <div className="bg-gray-100 dark:bg-[#050505] min-h-screen pt-10 pb-20 px-4 transition-colors duration-300">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="max-w-3xl mx-auto bg-white dark:bg-[#111] p-8 sm:p-10 border border-gray-200 dark:border-white/10 rounded-3xl shadow-xl text-center text-gray-900 dark:text-white"
        >
          <CheckCircle2 size={64} className="text-emerald-600 dark:text-emerald-400 mx-auto mb-4" />
          <h1 className="text-3xl text-emerald-700 dark:text-emerald-400 font-black mb-2">Order placed, thank you!</h1>
          <p className="text-gray-600 dark:text-gray-300 mb-6">Confirmation has been queued for your account.</p>

          <div className="border border-gray-200 dark:border-white/10 rounded-2xl p-6 text-left mb-8 bg-gray-50 dark:bg-white/5 space-y-2.5 text-sm">
            <h3 className="font-black text-gray-900 dark:text-white mb-3 border-b border-gray-200 dark:border-white/10 pb-2">
              Order Details
            </h3>
            <p>
              <span className="text-gray-500 dark:text-gray-400 font-medium w-32 inline-block">Order ID:</span>
              <span className="font-mono font-bold">#{placedOrder.id}</span>
            </p>
            <p>
              <span className="text-gray-500 dark:text-gray-400 font-medium w-32 inline-block">Total:</span>
              <span className="font-black text-indigo-600 dark:text-indigo-400">{formatPrice(placedOrder.total)}</span>
            </p>
            <p>
              <span className="text-gray-500 dark:text-gray-400 font-medium w-32 inline-block">Shipping to:</span>
              <span>
                {placedOrder.name}, {placedOrder.address}, {placedOrder.city}
                {placedOrder.country ? `, ${placedOrder.country}` : ''}
              </span>
            </p>
            <p>
              <span className="text-gray-500 dark:text-gray-400 font-medium w-32 inline-block">Delivery by:</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">{estimatedDelivery}</span>
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/orders"
              className="bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 text-gray-900 dark:text-white border border-gray-300 dark:border-white/10 py-3 px-6 rounded-xl font-bold text-sm"
            >
              View Recent Orders
            </Link>
            <Link
              to="/"
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-3 px-7 rounded-xl font-bold text-sm shadow-lg"
            >
              Continue Shopping
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 dark:bg-[#050505] min-h-screen text-gray-900 dark:text-white transition-colors duration-300 pb-16">
      <header className="bg-white dark:bg-[#111] border-b border-gray-200 dark:border-white/10 py-4 px-6 flex justify-between items-center max-w-[1200px] mx-auto rounded-b-2xl shadow-sm">
        <Link to="/" className="text-2xl font-black text-gray-900 dark:text-white tracking-tighter">
          Spark<span className="text-indigo-600 dark:text-indigo-400">Cart</span>
        </Link>
        <h1 className="text-lg sm:text-xl font-bold text-gray-800 dark:text-gray-200">Secure Checkout</h1>
        <ShieldCheck size={24} className="text-emerald-500" />
      </header>

      <div className="max-w-[1200px] mx-auto py-8 px-4 flex flex-col lg:flex-row gap-8 items-start">
        <div className="w-full lg:w-2/3 flex flex-col gap-5">
          {/* STEP 1: Delivery Address */}
          <div
            className={`border border-gray-200 dark:border-white/10 rounded-2xl bg-white dark:bg-[#111] overflow-hidden transition-all ${
              step === 1 ? 'ring-2 ring-indigo-500/70 shadow-lg' : 'opacity-85'
            }`}
          >
            <div
              className={`flex justify-between items-center p-5 cursor-pointer ${
                step === 1 ? 'bg-indigo-50/70 dark:bg-indigo-500/10' : 'hover:bg-gray-50 dark:hover:bg-white/5'
              }`}
              onClick={() => setStep(1)}
            >
              <h2 className={`text-lg font-bold ${step === 1 ? 'text-indigo-600 dark:text-indigo-400' : ''}`}>
                1 &nbsp;&nbsp; Delivery Address
              </h2>
              {step > 1 && <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">Change</span>}
            </div>

            {step === 1 && (
              <div className="p-6 border-t border-gray-200 dark:border-white/10">
                <form onSubmit={handleShippingSubmit} className="space-y-4 max-w-lg">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                      Full name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      className="w-full bg-gray-50 dark:bg-black/40 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                      Address line
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      required
                      placeholder="Street address, apartment, suite"
                      className="w-full bg-gray-50 dark:bg-black/40 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                        City
                      </label>
                      <input
                        type="text"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        required
                        className="w-full bg-gray-50 dark:bg-black/40 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                        Postal Code
                      </label>
                      <input
                        type="text"
                        value={postalCode}
                        onChange={(e) => setPostalCode(e.target.value)}
                        required
                        className="w-full bg-gray-50 dark:bg-black/40 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                        Country
                      </label>
                      <input
                        type="text"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        required
                        className="w-full bg-gray-50 dark:bg-black/40 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>
                  <motion.button
                    type="submit"
                    whileTap={{ scale: 0.97 }}
                    className="mt-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-3 px-7 rounded-xl font-bold text-sm shadow-lg"
                  >
                    Use This Address
                  </motion.button>
                </form>
              </div>
            )}

            {step > 1 && (
              <div className="px-10 pb-4 text-sm text-gray-600 dark:text-gray-300">
                <p className="font-semibold text-gray-900 dark:text-white">{name}</p>
                <p>{address}</p>
                <p>
                  {city}, {postalCode} &bull; {country}
                </p>
              </div>
            )}
          </div>

          {/* STEP 2: Payment Method */}
          <div
            className={`border border-gray-200 dark:border-white/10 rounded-2xl bg-white dark:bg-[#111] overflow-hidden transition-all ${
              step === 2 ? 'ring-2 ring-indigo-500/70 shadow-lg' : 'opacity-85'
            }`}
          >
            <div
              className={`flex justify-between items-center p-5 ${
                step === 2
                  ? 'bg-indigo-50/70 dark:bg-indigo-500/10'
                  : step > 2
                  ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-white/5'
                  : 'cursor-not-allowed'
              }`}
              onClick={() => step > 2 && setStep(2)}
            >
              <h2 className={`text-lg font-bold ${step === 2 ? 'text-indigo-600 dark:text-indigo-400' : ''}`}>
                2 &nbsp;&nbsp; Payment Method
              </h2>
              {step > 2 && <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline">Change</span>}
            </div>

            {step === 2 && (
              <div className="p-6 border-t border-gray-200 dark:border-white/10">
                <form onSubmit={handlePaymentSubmit} className="space-y-4 max-w-md">
                  <div className="flex items-center gap-2 mb-4 p-3 bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/25 rounded-xl">
                    <ShieldCheck size={18} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                    <span className="text-xs font-semibold text-indigo-800 dark:text-indigo-200">
                      End-to-end encrypted checkout session
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                      Card number
                    </label>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value.replace(/\s?/g, '').replace(/(\d{4})/g, '$1 ').trim())}
                      maxLength="19"
                      required
                      placeholder="0000 0000 0000 0000"
                      className="w-full bg-gray-50 dark:bg-black/40 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                        Expiration
                      </label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        maxLength="5"
                        required
                        placeholder="MM/YY"
                        className="w-full bg-gray-50 dark:bg-black/40 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                    <div className="w-32">
                      <label className="block text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300 mb-1.5">
                        CVV
                      </label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        maxLength="4"
                        required
                        className="w-full bg-gray-50 dark:bg-black/40 border border-gray-300 dark:border-white/15 text-gray-900 dark:text-white rounded-xl px-3.5 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-200 dark:border-white/10 mt-6">
                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.97 }}
                      disabled={loading}
                      className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-3 px-6 rounded-xl font-bold text-sm shadow-lg disabled:opacity-50"
                    >
                      {loading ? 'Processing...' : 'Complete Card Order'}
                    </motion.button>
                    <button
                      type="button"
                      onClick={handleCryptoPayment}
                      disabled={loading}
                      className="bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 text-gray-800 dark:text-white border border-gray-300 dark:border-white/15 py-3 px-5 rounded-xl font-bold text-sm flex items-center gap-2 disabled:opacity-50"
                    >
                      <Zap size={15} className="text-indigo-500" />
                      {loading ? 'Confirming...' : 'Pay with Web3'}
                    </button>
                  </div>
                </form>
              </div>
            )}

            {step > 2 && (
              <div className="px-10 pb-4 text-sm text-gray-700 dark:text-gray-300 flex items-center gap-2">
                <CreditCard size={18} className="text-gray-500 dark:text-gray-400" />
                <span>Card ending in {cardNumber.slice(-4) || '****'}</span>
              </div>
            )}
          </div>
        </div>

        {/* Order Summary */}
        <div className="w-full lg:w-1/3">
          <div className="border border-gray-200 dark:border-white/10 rounded-2xl bg-white dark:bg-[#111] p-6 shadow-xl sticky top-24">
            <h3 className="font-black text-lg text-gray-900 dark:text-white mb-4">Order Summary</h3>

            {/* Promo Code Input */}
            <form onSubmit={handleApplyPromo} className="flex gap-2 mb-5">
              <div className="relative flex-1">
                <Tag size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value)}
                  placeholder="Promo code (try SPARK10)"
                  className="w-full bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl pl-8 pr-3 py-2 text-xs font-semibold outline-none focus:border-indigo-500"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-gray-900 dark:bg-white/10 hover:bg-indigo-600 text-white text-xs font-bold transition-colors"
              >
                Apply
              </button>
            </form>

            <div className="text-sm text-gray-700 dark:text-gray-300 space-y-2.5 mb-4 border-b border-gray-200 dark:border-white/10 pb-4">
              <div className="flex justify-between">
                <span>Items ({cart.length}):</span>
                <span className="font-semibold">{formatPrice(subtotal)}</span>
              </div>
              {appliedPromo && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
                  <span>Promo ({appliedPromo.code}):</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping & handling:</span>
                <span className={shipping === 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'font-semibold'}>
                  {shipping === 0 ? 'Free' : formatPrice(shipping)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Delivery estimate:</span>
                <span className="font-semibold text-indigo-600 dark:text-indigo-400">{estimatedDelivery}</span>
              </div>
            </div>

            <div className="flex justify-between items-center mb-5">
              <span className="text-lg font-black text-gray-900 dark:text-white">Order total:</span>
              <span className="text-2xl font-black text-indigo-600 dark:text-indigo-400">{formatPrice(total)}</span>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={handlePaymentSubmit}
              disabled={step !== 2 || loading || !cardNumber || !cardExpiry || !cardCvv}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-3.5 rounded-xl font-black shadow-lg text-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all"
            >
              {loading ? 'Processing...' : step === 1 ? 'Complete Step 1 First' : 'Place Your Order'}
            </motion.button>

            {error && (
              <div className="mt-4 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-700 dark:text-red-300 text-xs rounded-xl">
                <span className="font-bold block mb-0.5">There was a problem</span>
                {error}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;
