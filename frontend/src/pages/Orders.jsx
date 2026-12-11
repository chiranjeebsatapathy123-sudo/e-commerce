import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { Package, ChevronDown, ChevronUp, Truck, CheckCircle2, Clock, FileText, Star } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from '../components/ToastProvider';

const TIMELINE_STEPS = ['Order Placed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];

const getStepIndex = (status) => {
  const s = (status || '').toLowerCase();
  if (s.includes('deliver')) return 4;
  if (s.includes('out')) return 3;
  if (s.includes('ship') || s.includes('transit')) return 2;
  if (s.includes('process') || s.includes('pack') || s.includes('confirm')) return 1;
  return 0;
};

const Orders = ({ userInfo }) => {
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [expandedOrderId, setExpandedOrderId] = useState(null);
  const [trackingOrderId, setTrackingOrderId] = useState(null);
  const [orderDetailsMap, setOrderDetailsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [detailsLoadingId, setDetailsLoadingId] = useState(null);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [timeframe, setTimeframe] = useState('all');

  useEffect(() => {
    if (!userInfo) {
      navigate('/login?redirect=/orders');
      return;
    }

    const fetchMyOrders = async () => {
      setLoading(true);
      setError('');
      try {
        const { data } = await api.get('/orders/myorders');
        setOrders(Array.isArray(data) ? data : []);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to load order history');
      } finally {
        setLoading(false);
      }
    };

    fetchMyOrders();
  }, [userInfo, navigate]);

  const loadOrderDetails = async (orderId) => {
    if (orderDetailsMap[orderId]) return orderDetailsMap[orderId];
    setDetailsLoadingId(orderId);
    try {
      const { data } = await api.get(`/orders/${orderId}`);
      setOrderDetailsMap((prev) => ({ ...prev, [orderId]: data }));
      return data;
    } catch {
      addToast('Failed to load order item details.', 'error');
      return null;
    } finally {
      setDetailsLoadingId(null);
    }
  };

  const toggleOrderDetails = async (orderId) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }
    setExpandedOrderId(orderId);
    await loadOrderDetails(orderId);
  };

  const handleDownloadInvoice = async (order) => {
    const details = await loadOrderDetails(order.id);
    const items = details?.OrderItems || [];
    const lines = [
      `SPARKCART OFFICIAL INVOICE — ORDER #${order.id}`,
      `Date: ${new Date(order.createdAt).toLocaleString()}`,
      `Customer: ${order.name}`,
      `Shipping: ${order.address || ''}, ${order.city || ''}, ${order.country || ''}`,
      `Payment: ${order.paymentMethod || 'Card'} (${order.paymentStatus || 'Paid'})`,
      `Status: ${order.status}`,
      '----------------------------------------',
      ...items.map(
        (it) =>
          `${it.Product ? it.Product.name : 'Item'} x${it.quantity} — ${formatPrice(it.price * it.quantity)}`
      ),
      '----------------------------------------',
      `TOTAL: ${formatPrice(order.total)}`
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sparkcart-invoice-${order.id}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    addToast(`Downloaded invoice for Order #${order.id}.`, 'success');
  };

  const handleWriteReview = async (orderId) => {
    const details = await loadOrderDetails(orderId);
    const firstProductId = details?.OrderItems?.[0]?.Product?.id || details?.OrderItems?.[0]?.ProductId;
    if (firstProductId) {
      navigate(`/product/${firstProductId}`);
    } else {
      navigate('/');
    }
  };

  const filteredOrders = useMemo(() => {
    const now = Date.now();
    return orders.filter((order) => {
      const status = (order.status || '').toLowerCase();
      if (activeTab === 'pending' && (status.includes('deliver') || status.includes('cancel'))) return false;
      if (activeTab === 'delivered' && !status.includes('deliver')) return false;
      if (activeTab === 'cancelled' && !status.includes('cancel')) return false;

      if (timeframe === '30d') {
        return now - new Date(order.createdAt).getTime() <= 30 * 86400000;
      }
      if (timeframe === '3m') {
        return now - new Date(order.createdAt).getTime() <= 90 * 86400000;
      }
      return true;
    });
  }, [orders, activeTab, timeframe]);

  if (loading) {
    return (
      <div className="max-w-[1000px] mx-auto px-4 py-12 space-y-6">
        <div className="h-10 w-48 rounded-xl skeleton-shimmer" />
        {[1, 2].map((n) => (
          <div key={n} className="h-52 rounded-2xl skeleton-shimmer" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="p-8 rounded-3xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400">
          <p className="font-bold">{error}</p>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'all', label: 'All Orders' },
    { id: 'pending', label: 'In Progress' },
    { id: 'delivered', label: 'Delivered' },
    { id: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="bg-gray-50 dark:bg-[#050505] min-h-screen text-gray-900 dark:text-white pb-20 transition-colors duration-300">
      <div className="max-w-[1050px] mx-auto pt-8 px-4">
        <div className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-1">
          Your Account
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-gray-900 dark:text-white mb-6">
          Your Orders
        </h1>

        {/* Tabs */}
        <div className="border-b border-gray-200 dark:border-white/10 flex flex-wrap gap-6 mb-6">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-3 text-sm font-bold border-b-2 transition-colors ${
                  active
                    ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex items-center justify-between gap-4 mb-6 text-sm">
          <div className="flex items-center gap-2">
            <span className="font-bold text-gray-900 dark:text-white">
              {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
            </span>
            <span className="text-gray-600 dark:text-gray-400">shown</span>
          </div>

          <select
            value={timeframe}
            onChange={(e) => setTimeframe(e.target.value)}
            className="border border-gray-300 dark:border-white/10 rounded-xl py-1.5 px-3 bg-white dark:bg-[#111] text-gray-900 dark:text-white shadow-sm focus:outline-none focus:border-indigo-500 font-medium"
          >
            <option value="all">All time</option>
            <option value="30d">Past 30 days</option>
            <option value="3m">Past 3 months</option>
          </select>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="border border-gray-200 dark:border-white/10 rounded-3xl p-12 text-center bg-white dark:bg-white/5 shadow-sm">
            <Package size={48} className="mx-auto text-gray-400 mb-4" />
            <h2 className="text-xl font-bold mb-2">No orders match this filter</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
              Try switching tabs or explore new arrivals to place your next order.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-2.5 px-7 rounded-full shadow-lg font-bold text-sm"
            >
              Start Shopping
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredOrders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              const isTracking = trackingOrderId === order.id;
              const details = orderDetailsMap[order.id];
              const currentStepIdx = getStepIndex(order.status);

              return (
                <motion.div
                  key={order.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden bg-white dark:bg-[#111] shadow-sm"
                >
                  {/* Order Header */}
                  <div className="bg-gray-100/90 dark:bg-white/5 border-b border-gray-200 dark:border-white/10 px-5 py-3.5 text-xs sm:text-sm flex flex-wrap justify-between items-center gap-4 text-gray-600 dark:text-gray-400">
                    <div className="flex flex-wrap gap-6 sm:gap-8">
                      <div>
                        <div className="uppercase text-[10px] font-bold tracking-wider mb-0.5">Order Placed</div>
                        <div className="text-gray-900 dark:text-white font-semibold">
                          {new Date(order.createdAt).toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </div>
                      </div>
                      <div>
                        <div className="uppercase text-[10px] font-bold tracking-wider mb-0.5">Total</div>
                        <div className="text-gray-900 dark:text-white font-black">{formatPrice(order.total)}</div>
                      </div>
                      <div>
                        <div className="uppercase text-[10px] font-bold tracking-wider mb-0.5">Ship To</div>
                        <div className="text-indigo-600 dark:text-indigo-400 font-semibold">{order.name}</div>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="uppercase text-[10px] font-bold tracking-wider mb-0.5">Order #{order.id}</div>
                      <div className="flex gap-3 justify-end items-center text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => toggleOrderDetails(order.id)}
                          className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          Details {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                        <span className="text-gray-400">|</span>
                        <button
                          type="button"
                          onClick={() => handleDownloadInvoice(order)}
                          className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                        >
                          <FileText size={12} /> Invoice
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Order Body */}
                  <div className="p-6 flex flex-col md:flex-row justify-between gap-6">
                    <div className="flex-1">
                      <div className="flex items-center gap-2.5 mb-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                            order.status === 'Delivered'
                              ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                              : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300'
                          }`}
                        >
                          {order.status === 'Delivered' ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                          {order.status || 'Processing'}
                        </span>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                          {order.status === 'Delivered'
                            ? 'Delivered to destination'
                            : `Estimated delivery ${new Date(Date.now() + 86400000 * 3).toLocaleDateString('en-US', {
                                weekday: 'short',
                                month: 'short',
                                day: 'numeric'
                              })}`}
                        </h3>
                      </div>

                      <div className="flex gap-4 mb-4">
                        <div className="w-20 h-20 bg-gray-100 dark:bg-white/5 flex items-center justify-center border border-gray-200 dark:border-white/10 rounded-xl shrink-0">
                          <Package size={32} className="text-indigo-500" />
                        </div>
                        <div>
                          <div className="text-sm font-bold text-gray-900 dark:text-white">SparkCart Fulfillment</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Payment: {order.paymentMethod || 'Card'} ({order.paymentStatus || 'Paid'})
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                            Return eligible through{' '}
                            {new Date(Date.now() + 86400000 * 30).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleOrderDetails(order.id)}
                            className="text-xs bg-indigo-50 dark:bg-indigo-500/15 hover:bg-indigo-600 hover:text-white text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30 py-1.5 px-4 rounded-full font-bold transition-colors"
                          >
                            {isExpanded ? 'Hide Items' : 'View Items'}
                          </button>
                        </div>
                      </div>

                      {/* Expandable Order Tracking Timeline */}
                      <AnimatePresence>
                        {isTracking && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 p-4 bg-indigo-50/70 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-xl overflow-hidden"
                          >
                            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-4">
                              <Truck size={15} /> Live Shipment Progress
                            </div>
                            <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1">
                              {TIMELINE_STEPS.map((label, idx) => {
                                const done = idx <= currentStepIdx;
                                return (
                                  <React.Fragment key={label}>
                                    <div className="flex flex-col items-center min-w-[76px] text-center">
                                      <div
                                        className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-black mb-1.5 ${
                                          done
                                            ? 'bg-indigo-600 text-white shadow-sm'
                                            : 'bg-gray-200 dark:bg-white/10 text-gray-500'
                                        }`}
                                      >
                                        {idx + 1}
                                      </div>
                                      <span
                                        className={`text-[11px] font-semibold ${
                                          done ? 'text-gray-900 dark:text-white' : 'text-gray-400'
                                        }`}
                                      >
                                        {label}
                                      </span>
                                    </div>
                                    {idx < TIMELINE_STEPS.length - 1 && (
                                      <div
                                        className={`flex-1 h-1 rounded-full min-w-[20px] -mt-5 ${
                                          idx < currentStepIdx ? 'bg-indigo-600' : 'bg-gray-200 dark:bg-white/10'
                                        }`}
                                      />
                                    )}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {/* Expandable Items List */}
                      <AnimatePresence>
                        {isExpanded && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="mt-4 p-4 bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl overflow-hidden"
                          >
                            {detailsLoadingId === order.id ? (
                              <p className="text-sm text-gray-500 dark:text-gray-400">Loading items...</p>
                            ) : details && details.OrderItems ? (
                              <div className="space-y-3">
                                {details.OrderItems.map((item) => (
                                  <div
                                    key={item.id}
                                    className="flex justify-between items-center text-sm border-b border-gray-200 dark:border-white/10 pb-2 last:border-0 last:pb-0"
                                  >
                                    {item.Product ? (
                                      <Link
                                        to={`/product/${item.Product.id}`}
                                        className="font-semibold hover:text-indigo-600 dark:hover:text-indigo-400"
                                      >
                                        {item.Product.name}{' '}
                                        <span className="text-gray-500 dark:text-gray-400 font-normal">x{item.quantity}</span>
                                      </Link>
                                    ) : (
                                      <span className="font-medium">
                                        Product <span className="text-gray-500">x{item.quantity}</span>
                                      </span>
                                    )}
                                    <span className="text-indigo-600 dark:text-indigo-400 font-bold">
                                      {formatPrice(item.price * item.quantity)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-sm text-red-500">Failed to load items.</p>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="flex flex-col gap-2 min-w-[200px]">
                      <button
                        type="button"
                        onClick={() => setTrackingOrderId(isTracking ? null : order.id)}
                        className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white py-2 px-4 rounded-xl shadow-sm text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Truck size={14} /> {isTracking ? 'Hide Tracker' : 'Track Package'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoice(order)}
                        className="w-full bg-white dark:bg-white/10 hover:bg-gray-50 dark:hover:bg-white/20 text-gray-800 dark:text-white border border-gray-300 dark:border-white/10 py-2 px-4 rounded-xl shadow-sm text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <FileText size={14} /> Download Invoice
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWriteReview(order.id)}
                        className="w-full bg-white dark:bg-white/10 hover:bg-gray-50 dark:hover:bg-white/20 text-gray-800 dark:text-white border border-gray-300 dark:border-white/10 py-2 px-4 rounded-xl shadow-sm text-xs font-bold flex items-center justify-center gap-1.5"
                      >
                        <Star size={14} /> Write a Review
                      </button>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;
