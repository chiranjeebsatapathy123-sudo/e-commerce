import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Sparkles, Trash2, ArrowLeft, Star, ShoppingCart, Heart, Scale, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '../contexts/CurrencyContext';

const Compare = ({ addToCart, wishlist = [], toggleWishlist }) => {
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const [compareIds, setCompareIds] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('compareIds') || '[]');
    } catch {
      return [];
    }
  });
  const [products, setProducts] = useState([]);
  const [aiExplanation, setAiExplanation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    localStorage.setItem('compareIds', JSON.stringify(compareIds));
    window.dispatchEvent(new Event('compare-updated'));

    if (compareIds.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }

    const fetchProducts = async () => {
      setLoading(true);
      setError('');
      try {
        const responses = await Promise.all(compareIds.map((id) => api.get(`/products/${id}`)));
        setProducts(responses.map((r) => r.data));
      } catch {
        setError('Failed to fetch product details for comparison.');
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [compareIds]);

  const removeProduct = (id) => {
    setCompareIds((prev) => prev.filter((pid) => pid !== id));
    setAiExplanation(null);
  };

  const getAiComparison = async () => {
    if (products.length < 2) return;
    setAiLoading(true);
    setAiExplanation(null);
    try {
      const res = await api.post('/ai/compare', { productIds: products.map((p) => p.id) });
      setAiExplanation(res.data.explanation);
    } catch {
      setAiExplanation('AI comparison is temporarily unavailable.');
    } finally {
      setAiLoading(false);
    }
  };

  const lowestPrice = products.length > 0 ? Math.min(...products.map((p) => Number(p.price))) : null;
  const highestRating = products.length > 0 ? Math.max(...products.map((p) => Number(p.rating || 0))) : null;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-16 space-y-6">
        <div className="h-10 w-64 rounded-2xl skeleton-shimmer" />
        <div className="h-96 w-full rounded-3xl skeleton-shimmer" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 text-center">
        <div className="p-8 rounded-3xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400">
          <p className="font-bold mb-4">{error}</p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="px-6 py-3 rounded-xl bg-gray-900 dark:bg-white text-white dark:text-black font-bold text-sm"
          >
            Back to Catalog
          </button>
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-3xl mx-auto px-6 py-20 text-center"
      >
        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-12 shadow-xl backdrop-blur-xl">
          <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Scale size={32} />
          </div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white mb-3">Compare Products Side-by-Side</h1>
          <p className="text-gray-600 dark:text-gray-400 mb-8">
            Click the scale icon on any product card to add up to 4 items here for specification and AI comparison.
          </p>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold px-8 py-3.5 rounded-full shadow-lg"
          >
            Browse Products
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-10 text-gray-900 dark:text-white">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gray-500 hover:text-indigo-600 dark:hover:text-indigo-400 mb-2"
          >
            <ArrowLeft size={14} /> Back
          </button>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">AI Spec Comparison</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setCompareIds([]);
              setAiExplanation(null);
            }}
            className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-white/10 text-xs font-bold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/10"
          >
            Clear All
          </button>
          {products.length > 1 && (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={getAiComparison}
              disabled={aiLoading}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm shadow-lg disabled:opacity-50"
            >
              <Sparkles size={16} /> {aiLoading ? 'Analyzing Specs...' : 'Compare with Spark AI'}
            </motion.button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {aiExplanation && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mb-8 p-6 rounded-3xl bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/60 dark:to-purple-950/50 border border-indigo-200 dark:border-indigo-500/30 shadow-md"
          >
            <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-black text-sm uppercase tracking-wider mb-2">
              <Sparkles size={18} /> Smart Comparison Insights
            </div>
            <p className="text-sm sm:text-base text-gray-700 dark:text-gray-200 leading-relaxed">{aiExplanation}</p>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="overflow-x-auto rounded-3xl border border-gray-200 dark:border-white/10 bg-white dark:bg-[#0d1018] shadow-xl">
        <table className="w-full min-w-[760px] border-collapse">
          <thead>
            <tr className="border-b border-gray-200 dark:border-white/10 bg-gray-50/80 dark:bg-white/[0.03]">
              <th className="w-44 p-5 text-left text-xs font-black uppercase tracking-widest text-gray-500 dark:text-gray-400 align-bottom">
                Specification
              </th>
              {products.map((p) => {
                const isBestValue = Number(p.price) === lowestPrice;
                const isTopRated = Number(p.rating || 0) === highestRating;
                return (
                  <th key={p.id} className="p-5 text-center align-top relative min-w-[200px]">
                    <button
                      type="button"
                      onClick={() => removeProduct(p.id)}
                      aria-label={`Remove ${p.name} from comparison`}
                      className="absolute top-3 right-3 p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/15 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>

                    <Link to={`/product/${p.id}`} className="block group">
                      <div className="w-28 h-28 mx-auto rounded-2xl overflow-hidden bg-gray-100 dark:bg-black/40 mb-3 p-2">
                        <img src={p.image} alt={p.name} className="w-full h-full object-contain group-hover:scale-105 transition-transform" />
                      </div>
                      <h3 className="font-bold text-sm text-gray-900 dark:text-white line-clamp-2 min-h-[2.5rem] mb-2 group-hover:text-indigo-500">
                        {p.name}
                      </h3>
                    </Link>

                    <div className="text-xl font-black text-indigo-600 dark:text-indigo-400 mb-2">
                      {formatPrice(p.price)}
                    </div>

                    <div className="flex flex-wrap justify-center gap-1">
                      {isBestValue && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                          <CheckCircle2 size={10} /> Lowest Price
                        </span>
                      )}
                      {isTopRated && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300">
                          <Star size={10} fill="currentColor" /> Top Rated
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200 dark:divide-white/5 text-sm">
            <tr>
              <td className="p-4 font-bold text-gray-600 dark:text-gray-400">Rating</td>
              {products.map((p) => (
                <td key={p.id} className="p-4 text-center">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-500">
                    <Star size={14} fill="currentColor" /> {Number(p.rating || 0).toFixed(1)}
                  </span>{' '}
                  <span className="text-xs text-gray-500">({p.reviewsCount || 0})</span>
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-gray-600 dark:text-gray-400">Category</td>
              {products.map((p) => (
                <td key={p.id} className="p-4 text-center font-semibold">{p.category}</td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-gray-600 dark:text-gray-400">SKU</td>
              {products.map((p) => (
                <td key={p.id} className="p-4 text-center font-mono text-xs text-gray-500 dark:text-gray-400">
                  {p.sku || `SPK-${p.id}`}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-gray-600 dark:text-gray-400">Availability</td>
              {products.map((p) => (
                <td key={p.id} className="p-4 text-center">
                  {p.stock > 0 ? (
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      In Stock ({p.stock})
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-red-50 dark:bg-red-500/15 text-red-600 dark:text-red-400">
                      Out of Stock
                    </span>
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-gray-600 dark:text-gray-400 align-top">Key Highlights</td>
              {products.map((p) => (
                <td key={p.id} className="p-4 text-xs text-gray-600 dark:text-gray-300 leading-relaxed text-left align-top">
                  {p.description || 'Not specified'}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-gray-600 dark:text-gray-400">Action</td>
              {products.map((p) => {
                const isWish = wishlist.some((w) => w.id === p.id);
                return (
                  <td key={p.id} className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.95 }}
                        onClick={() => addToCart(p)}
                        disabled={p.stock <= 0}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white font-bold text-xs shadow-sm"
                      >
                        <ShoppingCart size={14} /> Add to Cart
                      </motion.button>
                      {toggleWishlist && (
                        <button
                          type="button"
                          onClick={() => toggleWishlist(p)}
                          aria-label="Toggle wishlist"
                          className={`p-2 rounded-xl border transition-colors ${
                            isWish
                              ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-300 text-rose-500'
                              : 'border-gray-200 dark:border-white/10 text-gray-400 hover:text-rose-500'
                          }`}
                        >
                          <Heart size={14} fill={isWish ? 'currentColor' : 'none'} />
                        </button>
                      )}
                    </div>
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Compare;
