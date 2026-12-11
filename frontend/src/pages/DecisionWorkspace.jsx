import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { LayoutDashboard, Plus, Trash2, ArrowLeft, Check, X, Sparkles, Scale } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from '../components/ToastProvider';

const COMPARISON_ITEMS = [
  {
    id: 7,
    name: 'NovaBook Pro 16" AI Workstation',
    priceValue: 1499.0,
    image: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=800',
    pros: ['12-core Neural NPU for local AI', 'Silent cooling & all-day battery', '120Hz Mini-LED Liquid XDR display'],
    cons: ['Premium flagship pricing', 'Non-expandable unified memory'],
    specs: { Processor: '12-Core Neural NPU', RAM: '32GB Unified', Storage: '1TB Gen4 NVMe', Display: '16" 120Hz XDR' },
  },
  {
    id: 8,
    name: 'Lumina 4K OLED Studio Monitor 32"',
    priceValue: 799.0,
    image: 'https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=800',
    pros: ['Infinite QD-OLED contrast', '240Hz refresh & 0.03ms response', '96W single-cable USB-C hub'],
    cons: ['Requires desk arm or large footprint', 'Specular coating in bright sunlight'],
    specs: { Panel: '32" QD-OLED', Refresh: '240Hz / 0.03ms', Power: '96W USB-C PD', Accuracy: 'Delta-E < 1' },
  },
];

const DecisionWorkspace = ({ userInfo, addToCart }) => {
  const navigate = useNavigate();
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();

  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  useEffect(() => {
    if (!userInfo) {
      navigate('/login?redirect=/workspace');
      return;
    }
    fetchWorkspaces();
  }, [userInfo, navigate]);

  const fetchWorkspaces = async () => {
    try {
      const { data } = await api.get('/commerce-brain/workspaces');
      setWorkspaces(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    try {
      await api.post('/commerce-brain/workspaces', { title, productIds: [] });
      setNewTitle('');
      setIsCreating(false);
      await fetchWorkspaces();
      addToast(`Created workspace "${title}".`, 'success');
    } catch {
      addToast('Failed to create workspace.', 'error');
    }
  };

  const deleteWorkspace = async (id, e) => {
    e?.stopPropagation();
    try {
      await api.delete(`/commerce-brain/workspaces/${id}`);
      if (activeWorkspace?.id === id) setActiveWorkspace(null);
      await fetchWorkspaces();
      addToast('Workspace deleted.', 'info');
    } catch {
      addToast('Failed to delete workspace.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-32 rounded-3xl skeleton-shimmer" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-52 rounded-3xl skeleton-shimmer" />
          ))}
        </div>
      </div>
    );
  }

  if (activeWorkspace) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#050505] pb-20 pt-8 text-gray-900 dark:text-white transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveWorkspace(null)}
            className="flex items-center gap-2 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-8 transition-colors font-bold text-sm"
          >
            <ArrowLeft size={18} /> Back to Workspaces
          </button>

          <div className="bg-white dark:bg-white/5 rounded-3xl p-8 mb-8 border border-gray-200 dark:border-white/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
                {activeWorkspace.title}
              </h1>
              <p className="text-gray-500 dark:text-gray-400">
                Spark AI analyzed candidate hardware specs and generated this side-by-side matrix.
              </p>
            </div>

            <div className="bg-gradient-to-r from-purple-100 to-pink-100 dark:from-purple-500/20 dark:to-pink-500/20 border border-purple-200 dark:border-purple-500/30 rounded-2xl p-4 flex items-center gap-4">
              <div className="bg-white dark:bg-black/40 p-2 rounded-xl text-purple-600 dark:text-purple-400 shadow-sm">
                <Sparkles size={24} />
              </div>
              <div>
                <p className="text-sm font-bold text-purple-900 dark:text-purple-200">AI Recommendation</p>
                <p className="text-xs text-purple-700 dark:text-purple-300">
                  NovaBook Pro leads for mobile AI workflows; Lumina OLED elevates desktop fidelity.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm">
            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-gray-200 dark:divide-white/10">
              {COMPARISON_ITEMS.map((product) => (
                <div key={product.id} className="p-8 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors flex flex-col">
                  <div className="w-full h-64 bg-gray-100 dark:bg-black/40 rounded-2xl mb-6 overflow-hidden border border-gray-200 dark:border-white/10">
                    <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{product.name}</h3>
                  <p className="text-xl font-black text-indigo-600 dark:text-indigo-400 mb-8">
                    {formatPrice(product.priceValue)}
                  </p>

                  <div className="mb-8">
                    <h4 className="text-xs font-black text-gray-500 uppercase tracking-wider mb-4 border-b border-gray-200 dark:border-white/10 pb-2">
                      Pros &amp; Cons
                    </h4>
                    <ul className="space-y-3 mb-6">
                      {product.pros.map((pro, i) => (
                        <li key={i} className="flex items-start gap-3 text-gray-700 dark:text-gray-300 text-sm">
                          <Check size={16} className="text-emerald-500 mt-0.5 flex-shrink-0" /> <span>{pro}</span>
                        </li>
                      ))}
                    </ul>
                    <ul className="space-y-3">
                      {product.cons.map((con, i) => (
                        <li key={i} className="flex items-start gap-3 text-gray-700 dark:text-gray-300 text-sm">
                          <X size={16} className="text-rose-500 mt-0.5 flex-shrink-0" /> <span>{con}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mb-8">
                    <h4 className="text-xs font-black text-gray-500 uppercase tracking-wider mb-4 border-b border-gray-200 dark:border-white/10 pb-2">
                      Technical Specs
                    </h4>
                    <div className="space-y-2.5">
                      {Object.entries(product.specs).map(([key, val]) => (
                        <div key={key} className="flex justify-between items-center text-sm">
                          <span className="text-gray-500 dark:text-gray-400">{key}</span>
                          <span className="font-semibold text-gray-900 dark:text-white">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() =>
                      addToCart &&
                      addToCart({
                        id: product.id,
                        name: product.name,
                        price: product.priceValue,
                        stock: 10,
                        image: product.image,
                      })
                    }
                    className="w-full mt-auto bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-3.5 rounded-xl transition-colors shadow-md"
                  >
                    Add to Cart
                  </motion.button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050505] pb-20 pt-8 text-gray-900 dark:text-white transition-colors duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="bg-white dark:bg-white/5 rounded-3xl p-8 border border-gray-200 dark:border-white/10 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col">
            <div className="flex items-center gap-3 mb-2">
              <div className="bg-purple-100 dark:bg-purple-500/20 p-2.5 rounded-xl text-purple-600 dark:text-purple-400">
                <LayoutDashboard size={24} />
              </div>
              <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight">Decision Workspaces</h1>
            </div>
            <p className="text-gray-500 dark:text-gray-400 max-w-xl">
              Organize research shortlists and let Spark AI build structured comparison matrices for big purchases.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsCreating((prev) => !prev)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-md flex items-center gap-2 flex-shrink-0 text-sm"
          >
            <Plus size={18} /> New Workspace
          </button>
        </div>

        <AnimatePresence>
          {isCreating && (
            <motion.form
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              onSubmit={handleCreateSubmit}
              className="bg-white dark:bg-[#111] border border-purple-200 dark:border-purple-500/30 rounded-2xl p-6 shadow-lg flex flex-col sm:flex-row gap-4 items-end"
            >
              <div className="flex-1 w-full">
                <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1">
                  Workspace Title
                </label>
                <input
                  autoFocus
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Studio Desk Upgrade 2026"
                  className="w-full bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm outline-none focus:border-purple-500"
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-bold text-sm"
                >
                  Create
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

        {workspaces.length === 0 ? (
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-16 text-center flex flex-col items-center justify-center shadow-sm">
            <div className="w-24 h-24 bg-purple-50 dark:bg-purple-500/10 rounded-full flex items-center justify-center mb-6 border border-purple-100 dark:border-purple-500/20">
              <Scale size={40} className="text-purple-400" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">No Active Decisions</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md mx-auto mb-8">
              Create a workspace to save shortlisted products and review AI side-by-side trade-offs.
            </p>
            <button
              type="button"
              onClick={() => setIsCreating(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold transition-colors shadow-md"
            >
              Start a Decision
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {workspaces.map((ws) => {
              const mockCount = ws.productIds ? JSON.parse(ws.productIds).length || 2 : 2;
              return (
                <div
                  key={ws.id}
                  onClick={() => setActiveWorkspace(ws)}
                  className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-6 shadow-sm hover:shadow-md hover:border-purple-200 dark:hover:border-purple-500/30 hover:-translate-y-1 transition-all cursor-pointer group flex flex-col h-full"
                >
                  <div className="flex justify-between items-start mb-6">
                    <div className="bg-gray-50 dark:bg-white/10 border border-gray-100 dark:border-white/10 w-12 h-12 rounded-xl flex items-center justify-center text-gray-400 group-hover:bg-purple-50 dark:group-hover:bg-purple-500/20 group-hover:text-purple-500 dark:group-hover:text-purple-400 transition-colors">
                      <Scale size={24} />
                    </div>
                    <button
                      type="button"
                      onClick={(e) => deleteWorkspace(ws.id, e)}
                      className="p-2 text-gray-300 dark:text-gray-600 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-colors"
                      title="Delete Workspace"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2 group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                    {ws.title}
                  </h3>
                  <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 flex-1">
                    Last updated {new Date(ws.updatedAt).toLocaleDateString()}
                  </p>

                  <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-white/10">
                    <span className="bg-purple-50 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-xs font-bold px-3 py-1.5 rounded-lg">
                      {mockCount} Products Saved
                    </span>
                    <span className="text-sm font-medium text-purple-600 dark:text-purple-400 group-hover:translate-x-1 transition-transform flex items-center gap-1">
                      Open <ArrowLeft size={16} className="rotate-180" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DecisionWorkspace;
