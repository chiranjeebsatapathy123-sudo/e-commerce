import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { X, Star, ShoppingCart, Heart, Sparkles, ArrowRight, Truck, ShieldCheck, Scale } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from './ToastProvider';

const ProductQuickViewModal = ({ product, isOpen, onClose, addToCart, isWishlisted, toggleWishlist }) => {
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const [selectedImage, setSelectedImage] = useState(product?.image || '');
  const [qty, setQty] = useState(1);

  useEffect(() => {
    if (product) {
      setSelectedImage(product.image);
      setQty(1);
    }
  }, [product]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!product) return null;

  const images = product.images
    ? product.images.split(',').map((u) => u.trim()).filter(Boolean)
    : [product.image].filter(Boolean);

  const handleAddToCompare = () => {
    const current = JSON.parse(localStorage.getItem('compareIds') || '[]');
    if (current.includes(product.id)) {
      onClose();
      navigate('/compare');
      return;
    }
    if (current.length >= 4) {
      addToast('You can compare up to 4 products at a time.', 'error');
      return;
    }
    localStorage.setItem('compareIds', JSON.stringify([...current, product.id]));
    window.dispatchEvent(new Event('compare-updated'));
    addToast(`Added ${product.name} to comparison (${current.length + 1}/4).`, 'success');
  };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[9998] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-white dark:bg-[#11131d] border border-gray-200 dark:border-white/15 rounded-3xl overflow-hidden shadow-2xl text-gray-900 dark:text-white grid grid-cols-1 md:grid-cols-2"
          >
            {/* Left Gallery */}
            <div className="bg-gray-50 dark:bg-black/40 p-6 flex flex-col justify-between gap-4">
              <div className="aspect-square rounded-2xl overflow-hidden bg-white dark:bg-[#090a0f] flex items-center justify-center p-4">
                <img
                  src={selectedImage || product.image}
                  alt={product.name}
                  className="w-full h-full object-contain"
                />
              </div>
              {images.length > 1 && (
                <div className="flex gap-2 justify-center">
                  {images.map((img, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => setSelectedImage(img)}
                      className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all ${
                        selectedImage === img
                          ? 'border-indigo-500 scale-105'
                          : 'border-gray-200 dark:border-white/10 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img} alt={`${product.name} view ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Info */}
            <div className="p-6 sm:p-8 flex flex-col justify-between relative">
              <button
                type="button"
                onClick={onClose}
                aria-label="Close quick view"
                className="absolute top-4 right-4 p-2 rounded-full bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                <X size={18} />
              </button>

              <div>
                <div className="flex items-center gap-2 mb-2 pr-8">
                  <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
                    {product.category}
                  </span>
                  {product.sku && (
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400">
                      {product.sku}
                    </span>
                  )}
                </div>

                <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-2 leading-tight">
                  {product.name}
                </h2>

                <div className="flex items-center gap-2 mb-4">
                  <div className="flex items-center text-yellow-400">
                    {[...Array(5)].map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        fill={i < Math.round(product.rating) ? 'currentColor' : 'none'}
                        className={i < Math.round(product.rating) ? '' : 'text-gray-300 dark:text-gray-700'}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    {product.rating} ({product.reviewsCount} reviews)
                  </span>
                </div>

                <div className="flex items-baseline gap-3 mb-4">
                  <span className="text-3xl font-black text-gray-900 dark:text-white">{formatPrice(product.price)}</span>
                  <span className="text-sm text-gray-400 line-through">{formatPrice(parseFloat(product.price) * 1.2)}</span>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/15 px-2 py-0.5 rounded-full">
                    Save 17%
                  </span>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed line-clamp-4 mb-5">
                  {product.description}
                </p>

                <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 dark:text-gray-400 mb-6">
                  <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-white/5 px-3 py-2 rounded-xl">
                    <Truck size={14} className="text-indigo-500" />
                    <span>2-Day Express Delivery</span>
                  </div>
                  <div className="flex items-center gap-1.5 bg-gray-50 dark:bg-white/5 px-3 py-2 rounded-xl">
                    <ShieldCheck size={14} className="text-emerald-500" />
                    <span>{product.stock > 0 ? `${product.stock} Units Ready` : 'Out of Stock'}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-gray-200 dark:border-white/15 rounded-xl bg-gray-50 dark:bg-black/40">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="px-3 py-2.5 text-sm font-bold hover:text-indigo-500"
                    >
                      -
                    </button>
                    <span className="px-2 text-sm font-bold">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.min(product.stock || 99, q + 1))}
                      className="px-3 py-2.5 text-sm font-bold hover:text-indigo-500"
                    >
                      +
                    </button>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    disabled={product.stock <= 0}
                    onClick={() => {
                      addToCart(product, qty);
                      onClose();
                    }}
                    className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 disabled:opacity-40 text-white font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg"
                  >
                    <ShoppingCart size={16} />
                    {product.stock > 0 ? 'Add to Cart' : 'Sold Out'}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.9 }}
                    onClick={() => toggleWishlist(product)}
                    aria-label="Toggle wishlist"
                    className={`p-3 rounded-xl border transition-colors ${
                      isWishlisted
                        ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-300 dark:border-rose-500/40 text-rose-500'
                        : 'border-gray-200 dark:border-white/15 text-gray-500 dark:text-gray-300 hover:text-rose-500'
                    }`}
                  >
                    <Heart size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
                  </motion.button>
                </div>

                <div className="flex items-center justify-between text-xs font-semibold pt-1">
                  <button
                    type="button"
                    onClick={handleAddToCompare}
                    className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    <Scale size={14} /> Add to AI Compare
                  </button>
                  <Link
                    to={`/product/${product.id}`}
                    onClick={onClose}
                    className="flex items-center gap-1 text-gray-700 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-white"
                  >
                    <Sparkles size={13} className="text-indigo-500" /> Full Specs & AI Q&A <ArrowRight size={13} />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};

export default ProductQuickViewModal;
