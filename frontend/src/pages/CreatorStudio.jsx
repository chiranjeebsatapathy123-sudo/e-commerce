import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Share2, TrendingUp, Plus, Video, Image as ImageIcon,
  Store, Users, DollarSign, Activity, Star, Eye, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from '../components/ToastProvider';

const CreatorStudio = ({ userInfo }) => {
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();

  const [collections, setCollections] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [isCreating, setIsCreating] = useState(false);
  const [newCollectionName, setNewCollectionName] = useState('');
  const [newCollectionDesc, setNewCollectionDesc] = useState('');

  useEffect(() => {
    if (userInfo) {
      api
        .get('/collections')
        .then((res) => {
          setCollections(res.data.filter((c) => c.creatorId === userInfo.id) || []);
        })
        .catch(() => setCollections([]));
    }
  }, [userInfo]);

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const trimmed = newCollectionName.trim();
    if (!trimmed) return;
    try {
      const res = await api.post('/collections', {
        name: trimmed,
        description: newCollectionDesc.trim() || 'My curated picks',
        products: []
      });
      setCollections((prev) => [...prev, res.data]);
      setNewCollectionName('');
      setNewCollectionDesc('');
      setIsCreating(false);
      setActiveTab('storefront');
      addToast(`Created collection "${trimmed}"!`, 'success');
    } catch {
      addToast('Failed to create collection. Sign in first if needed.', 'error');
    }
  };

  const handleShare = async (collection) => {
    const shareUrl = `${window.location.origin}/collection/${collection.id}`;
    try {
      await navigator.clipboard?.writeText(shareUrl);
      addToast(`Copied link for "${collection.name}"!`, 'success');
    } catch {
      addToast(`Share URL: ${shareUrl}`, 'info');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050505] pb-20 text-gray-900 dark:text-white transition-colors duration-300">
      <div className="bg-white dark:bg-[#111] border-b border-gray-200 dark:border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white text-2xl font-bold shadow-lg">
                {userInfo?.name?.charAt(0) || 'C'}
              </div>
              <div>
                <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">Creator Studio</h1>
                <p className="text-gray-500 dark:text-gray-400 flex items-center gap-2">
                  <span>@{userInfo?.name?.toLowerCase().replace(/\s+/g, '') || 'creator'}</span>
                  <span className="w-1 h-1 rounded-full bg-gray-300 dark:bg-gray-600"></span>
                  <span className="text-purple-600 dark:text-purple-400 font-medium flex items-center gap-1">
                    <Store size={14} /> Verified Partner
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => navigate('/live')}
                className="px-4 py-2.5 bg-white dark:bg-white/10 border border-gray-300 dark:border-white/10 rounded-xl font-bold text-sm text-gray-700 dark:text-white hover:bg-gray-50 dark:hover:bg-white/20 transition-colors flex items-center gap-2 shadow-sm"
              >
                <Video size={16} /> Go Live
              </button>
              <button
                type="button"
                onClick={() => setIsCreating((prev) => !prev)}
                className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm transition-colors flex items-center gap-2 shadow-sm"
              >
                <Plus size={16} /> New Collection
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-6 mt-8 border-b border-gray-100 dark:border-white/10">
            {[
              { id: 'overview', label: 'Overview' },
              { id: 'storefront', label: `My Storefront (${collections.length})` },
              { id: 'analytics', label: 'Analytics' },
            ].map((tab) => (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`pb-4 font-bold text-sm transition-colors relative ${
                  activeTab === tab.id
                    ? 'text-indigo-600 dark:text-white'
                    : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="creatorTabUnderline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-indigo-600 dark:bg-white rounded-t-full"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        <AnimatePresence>
          {isCreating && (
            <motion.form
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              onSubmit={handleCreateSubmit}
              className="bg-white dark:bg-[#111] border border-indigo-200 dark:border-indigo-500/30 rounded-2xl p-6 shadow-lg flex flex-col md:flex-row gap-4 items-end"
            >
              <div className="flex-1 w-full">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Collection Name
                </label>
                <input
                  autoFocus
                  type="text"
                  required
                  value={newCollectionName}
                  onChange={(e) => setNewCollectionName(e.target.value)}
                  placeholder="e.g. Minimalist WFH Desk Essentials"
                  className="w-full bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex-1 w-full">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={newCollectionDesc}
                  onChange={(e) => setNewCollectionDesc(e.target.value)}
                  placeholder="Short pitch for followers..."
                  className="w-full bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-indigo-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-sm"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  aria-label="Cancel"
                  className="p-2.5 bg-gray-100 dark:bg-white/10 rounded-xl text-gray-500 hover:text-gray-900 dark:hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white dark:bg-white/5 p-6 rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400 rounded-lg">
                    <DollarSign size={20} />
                  </div>
                  <span className="flex items-center text-xs font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 px-2 py-1 rounded-full">
                    <TrendingUp size={12} className="mr-1" /> +12.5%
                  </span>
                </div>
                <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Total Commission</h3>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">{formatPrice(4250)}</h2>
              </div>

              <div className="bg-white dark:bg-white/5 p-6 rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 rounded-lg">
                    <Users size={20} />
                  </div>
                  <span className="flex items-center text-xs font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 px-2 py-1 rounded-full">
                    <TrendingUp size={12} className="mr-1" /> +5.2%
                  </span>
                </div>
                <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Followers</h3>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">12.4K</h2>
              </div>

              <div className="bg-white dark:bg-white/5 p-6 rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 rounded-lg">
                    <Eye size={20} />
                  </div>
                  <span className="flex items-center text-xs font-bold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10 px-2 py-1 rounded-full">
                    <TrendingUp size={12} className="mr-1" /> +22.1%
                  </span>
                </div>
                <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Storefront Views</h3>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">45.2K</h2>
              </div>

              <div className="bg-white dark:bg-white/5 p-6 rounded-2xl border border-gray-200 dark:border-white/10 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div className="p-2 bg-orange-100 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400 rounded-lg">
                    <Activity size={20} />
                  </div>
                  <span className="flex items-center text-xs font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-white/10 px-2 py-1 rounded-full">
                    Steady
                  </span>
                </div>
                <h3 className="text-gray-500 dark:text-gray-400 text-sm font-medium mb-1">Conversion Rate</h3>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">3.8%</h2>
              </div>
            </div>

            <div className="bg-white dark:bg-white/5 rounded-3xl border border-gray-200 dark:border-white/10 shadow-sm overflow-hidden p-8">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-6">Content Hub</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div
                  onClick={() => navigate('/live')}
                  className="group cursor-pointer rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 hover:bg-purple-50 dark:hover:bg-purple-500/10 hover:border-purple-200 dark:hover:border-purple-500/30 transition-colors p-6 flex flex-col items-center text-center"
                >
                  <div className="w-12 h-12 bg-white dark:bg-white/10 rounded-full flex items-center justify-center text-purple-600 dark:text-purple-400 shadow-sm mb-4 group-hover:scale-110 transition-transform">
                    <Video size={24} />
                  </div>
                  <h4 className="font-bold text-gray-900 dark:text-white mb-2">Host a Live Stream</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Go live, showcase products in real-time, and earn instant commissions.
                  </p>
                </div>

                <div
                  onClick={() => navigate('/social')}
                  className="group cursor-pointer rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 hover:bg-blue-50 dark:hover:bg-blue-500/10 hover:border-blue-200 dark:hover:border-blue-500/30 transition-colors p-6 flex flex-col items-center text-center"
                >
                  <div className="w-12 h-12 bg-white dark:bg-white/10 rounded-full flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-sm mb-4 group-hover:scale-110 transition-transform">
                    <ImageIcon size={24} />
                  </div>
                  <h4 className="font-bold text-gray-900 dark:text-white mb-2">Post a Shoppable Video</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Upload a short-form video to the Social Feed and tag products.
                  </p>
                </div>

                <div
                  onClick={() => setIsCreating(true)}
                  className="group cursor-pointer rounded-2xl border border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-black/40 hover:bg-green-50 dark:hover:bg-green-500/10 hover:border-green-200 dark:hover:border-green-500/30 transition-colors p-6 flex flex-col items-center text-center"
                >
                  <div className="w-12 h-12 bg-white dark:bg-white/10 rounded-full flex items-center justify-center text-green-600 dark:text-green-400 shadow-sm mb-4 group-hover:scale-110 transition-transform">
                    <Star size={24} />
                  </div>
                  <h4 className="font-bold text-gray-900 dark:text-white mb-2">Curate Collection</h4>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Bundle your favorite items together to share with your audience.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'storefront' && (
          <div className="animate-fade-in">
            {collections.length === 0 ? (
              <div className="bg-white dark:bg-white/5 rounded-3xl border border-gray-200 dark:border-white/10 p-12 text-center shadow-sm">
                <Store size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Your Storefront is Empty</h3>
                <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-md mx-auto">
                  Create curated collections of products to share with your followers and start earning commissions.
                </p>
                <button
                  type="button"
                  onClick={() => setIsCreating(true)}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold transition-colors shadow-md"
                >
                  Create First Collection
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {collections.map((c) => (
                  <div
                    key={c.id}
                    className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-12 h-12 bg-gray-100 dark:bg-white/10 rounded-xl flex items-center justify-center text-indigo-500">
                        <ImageIcon size={24} />
                      </div>
                      <span className="bg-indigo-50 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-xs font-bold px-2.5 py-1 rounded-md">
                        {c.products?.length || 0} Items
                      </span>
                    </div>
                    <h3 className="font-bold text-gray-900 dark:text-white text-lg mb-1">{c.name}</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 line-clamp-2">{c.description}</p>

                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-100 dark:border-white/10">
                      <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 font-medium">
                        <Eye size={14} className="mr-1" /> {c.views || 0} Views
                      </div>
                      <button
                        type="button"
                        className="flex items-center gap-1.5 text-sm font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
                        onClick={() => handleShare(c)}
                      >
                        <Share2 size={15} /> Share
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="animate-fade-in bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-12 text-center shadow-sm">
            <Activity size={48} className="mx-auto text-indigo-400 mb-4" />
            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Analytics Engine Syncing</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              Live creator storefront telemetry and conversion funnels update every 15 minutes.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreatorStudio;
