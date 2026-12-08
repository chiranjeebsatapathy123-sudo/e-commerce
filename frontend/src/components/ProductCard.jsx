import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, ShoppingCart, Heart, Plus, Eye, Scale, Sparkles } from 'lucide-react';
import { motion } from 'framer-motion';
import HolographicCard from './HolographicCard';
import ProductQuickViewModal from './ProductQuickViewModal';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from './ToastProvider';

const RECENT_DROP_WINDOW_MS = 48 * 60 * 60 * 1000;

export const emitCompareUpdate = () => {
  window.dispatchEvent(new Event('compare-updated'));
};

const ProductCard = ({ product, addToCart, wishlist = [], toggleWishlist, isMinimal = false }) => {
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const isWishlisted = wishlist.some((item) => item.id === product.id);
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const isNewArrival =
    product.createdAt &&
    Date.now() - new Date(product.createdAt).getTime() < RECENT_DROP_WINDOW_MS;

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product);
  };

  const handleCartClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    addToCart(product);
  };

  const handleQuickView = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewOpen(true);
  };

  const handleCompare = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const current = JSON.parse(localStorage.getItem('compareIds') || '[]');
    if (current.includes(product.id)) {
      const next = current.filter((cid) => cid !== product.id);
      localStorage.setItem('compareIds', JSON.stringify(next));
      emitCompareUpdate();
      addToast(`Removed ${product.name} from compare list.`, 'info');
      return;
    }
    if (current.length >= 4) {
      addToast('Compare tray full (max 4 items). Visit Compare to clear.', 'error');
      return;
    }
    localStorage.setItem('compareIds', JSON.stringify([...current, product.id]));
    emitCompareUpdate();
    addToast(`Added ${product.name} to AI Compare (${current.length + 1}/4).`, 'success');
  };

  if (isMinimal) {
    return (
      <>
        <HolographicCard className="h-full">
          <Link to={`/product/${product.id}`} className="flex flex-col h-full relative group">
            <div className="w-full aspect-[4/5] bg-gray-100 dark:bg-[#0a0a0a] rounded-3xl overflow-hidden relative mb-4 shrink-0">
              <img
                src={product.image}
                alt={product.name}
                loading="lazy"
                className="w-full h-full object-cover opacity-90 dark:opacity-80 group-hover:scale-105 group-hover:opacity-100 transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] mix-blend-multiply dark:mix-blend-lighten"
              />

              <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5">
                {isNewArrival && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md">
                    <Sparkles size={10} /> New Drop
                  </span>
                )}
                {isLowStock && (
                  <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/90 text-white backdrop-blur-md shadow-sm">
                    Only {product.stock} left
                  </span>
                )}
              </div>

              <div className="absolute top-3.5 right-3.5 flex flex-col gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={handleWishlistClick}
                  aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                  className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md transition-all ${
                    isWishlisted
                      ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-500 border border-rose-200 dark:border-rose-500/50'
                      : 'bg-white/85 dark:bg-black/45 text-gray-900 dark:text-white hover:bg-white border border-transparent hover:text-black shadow-sm'
                  }`}
                >
                  <Heart size={15} fill={isWishlisted ? 'currentColor' : 'none'} />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={handleQuickView}
                  aria-label={`Quick view ${product.name}`}
                  title="Quick View"
                  className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-white/85 dark:bg-black/45 text-gray-900 dark:text-white hover:bg-white hover:text-black shadow-sm opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Eye size={15} />
                </motion.button>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.85 }}
                  onClick={handleCompare}
                  aria-label={`Compare ${product.name}`}
                  title="Add to AI Compare"
                  className="w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md bg-white/85 dark:bg-black/45 text-gray-900 dark:text-white hover:bg-indigo-600 hover:text-white shadow-sm opacity-0 group-hover:opacity-100 transition-all"
                >
                  <Scale size={14} />
                </motion.button>
              </div>

              {product.stock > 0 && (
                <div className="absolute inset-x-0 bottom-0 p-3.5 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-y-3 group-hover:translate-y-0">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={handleCartClick}
                    className="w-full bg-white/95 dark:bg-black/75 backdrop-blur-xl border border-gray-200 dark:border-white/20 text-gray-900 dark:text-white font-bold py-2.5 rounded-2xl hover:bg-indigo-600 hover:text-white hover:border-indigo-600 transition-colors flex items-center justify-center gap-1.5 text-sm shadow-xl"
                  >
                    <Plus size={16} /> Quick Add
                  </motion.button>
                </div>
              )}
            </div>

            <div className="px-1 flex-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-[10px] uppercase tracking-widest text-indigo-600 dark:text-indigo-400 font-bold truncate">
                    {product.category}
                  </p>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-500 shrink-0">
                    <Star size={11} fill="currentColor" /> {Number(product.rating || 4.5).toFixed(1)}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-gray-900 dark:text-white line-clamp-2 min-h-[2.5rem] leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                  {product.name}
                </h3>
              </div>

              <div className="flex items-baseline justify-between gap-2 mt-2 pt-2 border-t border-gray-100 dark:border-white/5">
                <span className="font-black text-base text-gray-900 dark:text-white">{formatPrice(product.price)}</span>
                <span className="text-[11px] text-gray-400 line-through">{formatPrice(parseFloat(product.price) * 1.2)}</span>
              </div>
            </div>
          </Link>
        </HolographicCard>

        <ProductQuickViewModal
          product={product}
          isOpen={quickViewOpen}
          onClose={() => setQuickViewOpen(false)}
          addToCart={addToCart}
          isWishlisted={isWishlisted}
          toggleWishlist={toggleWishlist}
        />
      </>
    );
  }

  // Standard Card (aligned flex-col h-full)
  return (
    <>
      <HolographicCard className="h-full">
        <Link
          to={`/product/${product.id}`}
          className="flex flex-col h-full bg-white dark:bg-[#111] border border-gray-200 dark:border-white/5 rounded-3xl overflow-hidden group hover:border-indigo-500/30 dark:hover:border-indigo-500/30 transition-all shadow-sm hover:shadow-xl dark:hover:shadow-2xl"
        >
          <div className="w-full aspect-square bg-gray-50 dark:bg-[#050505] relative overflow-hidden shrink-0">
            <img
              src={product.image}
              alt={product.name}
              loading="lazy"
              className="w-full h-full object-contain mix-blend-multiply dark:mix-blend-normal opacity-90 dark:opacity-80 group-hover:scale-105 group-hover:opacity-100 transition-all duration-500"
            />
            <div className="absolute top-3.5 left-3.5 flex flex-col gap-1.5">
              {isNewArrival && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-sm">
                  <Sparkles size={10} /> Fresh Drop
                </span>
              )}
              <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-600/90 text-white backdrop-blur-md shadow-sm w-fit">
                -17%
              </span>
              {isLowStock && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/90 text-white backdrop-blur-md shadow-sm">
                  Only {product.stock} left
                </span>
              )}
            </div>

            <div className="absolute top-3.5 right-3.5 flex flex-col gap-2">
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={handleWishlistClick}
                aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                className={`p-2 rounded-full backdrop-blur-md transition-all ${
                  isWishlisted
                    ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-500 border border-rose-200 dark:border-rose-500/40'
                    : 'bg-white/85 dark:bg-black/50 text-gray-900 dark:text-white hover:bg-white hover:text-black shadow-sm'
                }`}
              >
                <Heart size={16} fill={isWishlisted ? 'currentColor' : 'none'} />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={handleQuickView}
                aria-label={`Quick view ${product.name}`}
                title="Quick View"
                className="p-2 rounded-full backdrop-blur-md bg-white/85 dark:bg-black/50 text-gray-900 dark:text-white hover:bg-white hover:text-black shadow-sm opacity-0 group-hover:opacity-100 transition-all"
              >
                <Eye size={16} />
              </motion.button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={handleCompare}
                aria-label={`Compare ${product.name}`}
                title="Add to AI Compare"
                className="p-2 rounded-full backdrop-blur-md bg-white/85 dark:bg-black/50 text-gray-900 dark:text-white hover:bg-indigo-600 hover:text-white shadow-sm opacity-0 group-hover:opacity-100 transition-all"
              >
                <Scale size={15} />
              </motion.button>
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-1.5 block">
                {product.category}
              </span>
              <h3 className="font-bold text-base sm:text-lg text-gray-900 dark:text-white mb-2 line-clamp-2 min-h-[3.25rem] leading-snug group-hover:text-indigo-600 dark:group-hover:text-indigo-300 transition-colors">
                {product.name}
              </h3>

              <div className="flex items-center gap-1 mb-4">
                {[...Array(5)].map((_, i) => (
                  <Star
                    key={i}
                    size={12}
                    className={i < Math.round(product.rating) ? 'text-yellow-400' : 'text-gray-300 dark:text-gray-700'}
                    fill={i < Math.round(product.rating) ? 'currentColor' : 'none'}
                  />
                ))}
                <span className="text-xs text-gray-500 ml-1">({product.reviewsCount})</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-white/5 mt-auto">
              <div className="flex flex-col">
                <span className="font-black text-xl text-gray-900 dark:text-white">{formatPrice(product.price)}</span>
                <span className="text-xs text-gray-400 dark:text-gray-500 line-through">
                  {formatPrice(parseFloat(product.price) * 1.2)}
                </span>
              </div>

              {product.stock > 0 ? (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  onClick={handleCartClick}
                  aria-label={`Add ${product.name} to cart`}
                  className="bg-indigo-50 dark:bg-white/10 hover:bg-indigo-600 dark:hover:bg-indigo-600 text-indigo-600 dark:text-white hover:text-white p-3 rounded-2xl transition-colors backdrop-blur-sm"
                >
                  <ShoppingCart size={18} />
                </motion.button>
              ) : (
                <span className="bg-red-50 dark:bg-red-500/20 text-red-500 dark:text-red-400 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider">
                  Sold Out
                </span>
              )}
            </div>
          </div>
        </Link>
      </HolographicCard>

      <ProductQuickViewModal
        product={product}
        isOpen={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
        addToCart={addToCart}
        isWishlisted={isWishlisted}
        toggleWishlist={toggleWishlist}
      />
    </>
  );
};

export default ProductCard;
