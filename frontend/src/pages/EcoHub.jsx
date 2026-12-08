import React, { useState } from 'react';
import { Leaf, Recycle, Wind, Droplets, CheckCircle2 } from 'lucide-react';
import { useToast } from '../components/ToastProvider';

const CONDITION_MULTIPLIER = {
  'Like New': 1.0,
  'Good': 0.75,
  'Fair': 0.5
};

const CATEGORY_BASE_VALUE = {
  Electronics: 180,
  Apparel: 45,
  Furniture: 220,
  Accessories: 60
};

const EcoHub = ({ userInfo, addToCart }) => {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('shop');
  const [tradeCategory, setTradeCategory] = useState('Electronics');
  const [tradeCondition, setTradeCondition] = useState('Good');
  const [tradeItemName, setTradeItemName] = useState('');
  const [tradeSubmitted, setTradeSubmitted] = useState(null);

  const prelovedProducts = [
    {
      id: 'eco-1',
      name: 'Refurbished iPhone 14 Pro',
      condition: 'Excellent (Grade A)',
      price: 649,
      originalPrice: 999,
      savedCO2: '54kg',
      stock: 5,
      category: 'Electronics',
      image: 'https://images.unsplash.com/photo-1695048132974-90b968742512?w=500',
    },
    {
      id: 'eco-2',
      name: 'Pre-owned Herman Miller Aeron',
      condition: 'Good (Grade B)',
      price: 450,
      originalPrice: 1200,
      savedCO2: '112kg',
      stock: 3,
      category: 'Home',
      image: 'https://images.unsplash.com/photo-1505843490538-5133c6c7d0e1?w=500',
    },
    {
      id: 'eco-3',
      name: 'Vintage Patagonia Fleece',
      condition: 'Like New',
      price: 85,
      originalPrice: 150,
      savedCO2: '12kg',
      stock: 8,
      category: 'Fashion',
      image: 'https://images.unsplash.com/photo-1544022613-e87ca75a784a?w=500',
    }
  ];

  const estimatedCoins = Math.round(
    (CATEGORY_BASE_VALUE[tradeCategory] || 50) * (CONDITION_MULTIPLIER[tradeCondition] || 0.75) * 10
  );

  const handleTradeSubmit = (e) => {
    e.preventDefault();
    if (!tradeItemName.trim()) {
      addToast('Please enter the item name to estimate.', 'error');
      return;
    }
    setTradeSubmitted({
      item: tradeItemName.trim(),
      category: tradeCategory,
      condition: tradeCondition,
      coins: estimatedCoins,
      labelCode: `ECO-${Math.random().toString(36).substring(2, 7).toUpperCase()}`
    });
    setTradeItemName('');
    addToast(`Trade-in label generated! Est. reward: ${estimatedCoins.toLocaleString()} Spark Coins.`, 'success');
  };

  return (
    <div className="min-h-screen bg-emerald-50 dark:bg-[#061c10] pt-24 pb-20 font-sans text-gray-900 dark:text-white relative overflow-hidden transition-colors duration-300">
      <div className="absolute top-[-20%] left-[-10%] w-[1000px] h-[1000px] bg-emerald-300/30 dark:bg-emerald-900/20 rounded-full blur-[150px] pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Header */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 px-4 py-1.5 rounded-full text-sm font-black uppercase tracking-widest mb-6 border border-emerald-200 dark:border-emerald-500/30">
            <Leaf size={16} /> Spark Eco Hub
          </div>
          <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-emerald-700 to-teal-600 dark:from-emerald-300 dark:to-teal-100">
            Shop Sustainably. <br />Save the Planet.
          </h1>
          <p className="text-xl text-emerald-800/80 dark:text-emerald-100/70 font-medium">
            Discover certified pre-loved items, trade in your old gear for Spark Coins, and track your carbon footprint reduction.
          </p>
        </div>

        {/* User Impact Dashboard */}
        {userInfo && (
          <div className="bg-white dark:bg-white/5 backdrop-blur-xl border border-emerald-200 dark:border-emerald-500/20 rounded-3xl p-8 mb-16 shadow-xl dark:shadow-2xl relative overflow-hidden">
            <div className="absolute right-0 bottom-0 p-8 opacity-10">
              <Recycle size={200} className="text-emerald-500" />
            </div>

            <h3 className="text-2xl font-bold mb-8 flex items-center gap-2 text-gray-900 dark:text-white">
              Your Eco Impact <Leaf className="text-emerald-600 dark:text-emerald-400" />
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
              <div className="bg-emerald-50/80 dark:bg-black/40 border border-emerald-100 dark:border-white/5 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center">
                    <Wind className="text-emerald-600 dark:text-emerald-400" />
                  </div>
                  <span className="font-bold text-gray-600 dark:text-gray-400">CO2 Saved</span>
                </div>
                <div className="text-4xl font-black text-emerald-600 dark:text-emerald-400 mb-1">124 <span className="text-lg text-emerald-600/60 dark:text-emerald-400/50">kg</span></div>
                <p className="text-sm text-gray-500">Equivalent to planting 6 trees</p>
              </div>

              <div className="bg-blue-50/80 dark:bg-black/40 border border-blue-100 dark:border-white/5 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-500/20 rounded-full flex items-center justify-center">
                    <Droplets className="text-blue-600 dark:text-blue-400" />
                  </div>
                  <span className="font-bold text-gray-600 dark:text-gray-400">Water Saved</span>
                </div>
                <div className="text-4xl font-black text-blue-600 dark:text-blue-400 mb-1">4.2 <span className="text-lg text-blue-600/60 dark:text-blue-400/50">kL</span></div>
                <p className="text-sm text-gray-500">Equivalent to 60 showers</p>
              </div>

              <div className="bg-amber-50/80 dark:bg-black/40 border border-amber-100 dark:border-white/5 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-amber-100 dark:bg-amber-500/20 rounded-full flex items-center justify-center">
                    <Recycle className="text-amber-600 dark:text-amber-400" />
                  </div>
                  <span className="font-bold text-gray-600 dark:text-gray-400">Items Recycled</span>
                </div>
                <div className="text-4xl font-black text-amber-600 dark:text-amber-400 mb-1">7 <span className="text-lg text-amber-600/60 dark:text-amber-400/50">items</span></div>
                <p className="text-sm text-gray-500">Kept out of landfills</p>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex justify-center mb-10">
          <div className="flex bg-white dark:bg-black/40 p-1 rounded-2xl border border-emerald-200 dark:border-white/10 shadow-sm dark:shadow-none">
            <button
              onClick={() => setActiveTab('shop')}
              className={`px-8 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'shop' ? 'bg-emerald-600 text-white shadow-lg' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
            >
              Shop Pre-loved
            </button>
            <button
              onClick={() => setActiveTab('tradein')}
              className={`px-8 py-3 rounded-xl font-bold text-sm transition-all ${activeTab === 'tradein' ? 'bg-emerald-600 text-white shadow-lg' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
            >
              Trade-in Program
            </button>
          </div>
        </div>

        {/* Shop Pre-loved */}
        {activeTab === 'shop' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {prelovedProducts.map((product) => (
              <div key={product.id} className="bg-white dark:bg-white/5 border border-emerald-200 dark:border-white/10 rounded-3xl overflow-hidden hover:border-emerald-500/50 transition-colors group flex flex-col shadow-sm dark:shadow-none">
                <div className="relative h-64 overflow-hidden">
                  <div className="absolute top-4 left-4 z-10 bg-emerald-500 text-white px-3 py-1 rounded-lg text-xs font-bold shadow-lg">
                    Spark Certified
                  </div>
                  <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>

                <div className="p-6 flex flex-col flex-1">
                  <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">{product.name}</h3>
                  <p className="text-sm text-emerald-600 dark:text-emerald-400 font-bold mb-4 flex items-center gap-1">
                    <CheckCircle2 size={16} /> Condition: {product.condition}
                  </p>

                  <div className="bg-emerald-50 dark:bg-black/30 rounded-xl p-4 mb-6 border border-emerald-100 dark:border-white/5">
                    <div className="flex justify-between items-end mb-2">
                      <span className="text-2xl font-black text-gray-900 dark:text-white">${product.price}</span>
                      <span className="text-sm text-gray-500 line-through">New: ${product.originalPrice}</span>
                    </div>
                    <div className="text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                      <Leaf size={12} /> Saves {product.savedCO2} of CO2 compared to new
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      if (addToCart) {
                        addToCart(product, 1);
                      }
                      addToast(`Added ${product.name} to cart!`, 'success');
                    }}
                    className="w-full bg-gray-900 dark:bg-white hover:bg-gray-800 dark:hover:bg-gray-200 text-white dark:text-black font-black py-3.5 rounded-xl transition-colors mt-auto"
                  >
                    Add to Cart
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Trade In */}
        {activeTab === 'tradein' && (
          <div className="max-w-4xl mx-auto bg-white dark:bg-white/5 border border-emerald-200 dark:border-emerald-500/30 rounded-3xl p-8 md:p-12 text-center backdrop-blur-md shadow-sm dark:shadow-none">
            <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <Recycle className="text-emerald-600 dark:text-emerald-400 w-10 h-10" />
            </div>
            <h2 className="text-3xl font-black mb-4 text-gray-900 dark:text-white">Turn Clutter into Spark Coins</h2>
            <p className="text-gray-600 dark:text-gray-300 text-lg mb-10 max-w-2xl mx-auto">
              Estimate your trade-in payout below, get a prepaid shipping label, and earn instant Spark Coins once verified.
            </p>

            <form onSubmit={handleTradeSubmit} className="max-w-xl mx-auto text-left space-y-4 mb-8">
              <div>
                <label className="block text-sm font-bold mb-1">Item Name / Model</label>
                <input
                  type="text"
                  value={tradeItemName}
                  onChange={(e) => setTradeItemName(e.target.value)}
                  placeholder="e.g. Sony WH-1000XM4 Headphones"
                  className="w-full bg-gray-50 dark:bg-black/40 border border-emerald-200 dark:border-white/10 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold mb-1">Category</label>
                  <select
                    value={tradeCategory}
                    onChange={(e) => setTradeCategory(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-black/40 border border-emerald-200 dark:border-white/10 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    {Object.keys(CATEGORY_BASE_VALUE).map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold mb-1">Condition</label>
                  <select
                    value={tradeCondition}
                    onChange={(e) => setTradeCondition(e.target.value)}
                    className="w-full bg-gray-50 dark:bg-black/40 border border-emerald-200 dark:border-white/10 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    {Object.keys(CONDITION_MULTIPLIER).map((cond) => (
                      <option key={cond} value={cond}>{cond}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-emerald-50 dark:bg-black/40 border border-emerald-200 dark:border-emerald-500/20 rounded-2xl p-4 flex justify-between items-center">
                <span className="text-sm font-bold text-gray-600 dark:text-gray-300">Estimated Payout</span>
                <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{estimatedCoins.toLocaleString()} Coins</span>
              </div>

              <button
                type="submit"
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black px-10 py-4 rounded-xl shadow-[0_0_30px_rgba(5,150,105,0.4)] transition-all"
              >
                Start a Trade-In
              </button>
            </form>

            {tradeSubmitted && (
              <div className="max-w-xl mx-auto bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-500/30 rounded-2xl p-4 text-left">
                <p className="font-bold text-emerald-900 dark:text-emerald-200">Trade-In Label Ready: {tradeSubmitted.labelCode}</p>
                <p className="text-sm text-emerald-800 dark:text-emerald-300">
                  {tradeSubmitted.item} ({tradeSubmitted.condition}) — {tradeSubmitted.coins.toLocaleString()} Spark Coins upon verification.
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EcoHub;
