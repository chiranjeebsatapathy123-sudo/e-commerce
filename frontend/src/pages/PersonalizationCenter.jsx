import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Settings, RefreshCw, Shield } from 'lucide-react';
import { useToast } from '../components/ToastProvider';

const PREFERENCE_ITEMS = [
  {
    key: 'personalizedRecommendations',
    title: 'Personalized Recommendations',
    desc: 'Curate product suggestions based on your browsing history and purchases.',
  },
  {
    key: 'shoppingMemory',
    title: 'Shopping Memory',
    desc: 'Allow Spark AI to remember context across different sessions and devices.',
  },
  {
    key: 'recentlyViewed',
    title: 'Recently Viewed History',
    desc: 'Keep a continuous track of products you recently looked at.',
  },
  {
    key: 'priceAlerts',
    title: 'Smart Price Alerts',
    desc: 'Proactive notifications when wishlisted items drop in price.',
  },
  {
    key: 'marketingMessages',
    title: 'Marketing Messages',
    desc: 'Receive highly personalized marketing campaigns and offers.',
  },
];

const PersonalizationCenter = ({ userInfo }) => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [prefs, setPrefs] = useState({
    personalizedRecommendations: true,
    shoppingMemory: true,
    recentlyViewed: true,
    priceAlerts: true,
    marketingMessages: false,
    aiShoppingContext: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!userInfo) {
      navigate('/login?redirect=/personalization');
      return;
    }

    const fetchPrefs = async () => {
      try {
        const { data } = await api.get('/commerce-brain/preferences');
        setPrefs({
          personalizedRecommendations: data.personalizedRecommendations,
          shoppingMemory: data.shoppingMemory,
          recentlyViewed: data.recentlyViewed,
          priceAlerts: data.priceAlerts,
          marketingMessages: data.marketingMessages,
          aiShoppingContext: data.aiShoppingContext,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchPrefs();
  }, [userInfo, navigate]);

  const handleToggle = async (key, title) => {
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    setSaving(true);
    try {
      await api.put('/commerce-brain/preferences', updated);
      addToast(`${title} ${updated[key] ? 'enabled' : 'disabled'}.`, 'success');
    } catch {
      setPrefs(prefs);
      addToast('Failed to save preference.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      const { data } = await api.post('/commerce-brain/preferences/reset');
      setPrefs(data);
      addToast('Preferences reset to defaults.', 'info');
    } catch {
      addToast('Failed to reset preferences.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-6 bg-gray-50 dark:bg-[#050505]">
        <div className="h-16 w-16 mx-auto rounded-2xl skeleton-shimmer" />
        <div className="h-96 rounded-3xl skeleton-shimmer" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#050505] pb-20 pt-10 transition-colors duration-300">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex flex-col items-center text-center mb-10">
          <div className="w-16 h-16 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center mb-4 shadow-sm">
            <Settings size={32} />
          </div>
          <h1 className="text-3xl font-black text-gray-900 dark:text-white tracking-tight mb-2">
            Personalization Center
          </h1>
          <p className="text-gray-500 dark:text-gray-400 max-w-lg">
            Fine-tune how Spark AI and the Commerce Brain adapt to your shopping journey.
          </p>
        </div>

        <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl shadow-sm overflow-hidden">
          <div className="p-8 space-y-7 divide-y divide-gray-100 dark:divide-white/10">
            {PREFERENCE_ITEMS.map((item, idx) => (
              <div
                key={item.key}
                className={`flex justify-between items-center ${idx > 0 ? 'pt-7' : ''}`}
              >
                <div className="pr-8">
                  <strong className="block text-gray-900 dark:text-white font-bold mb-1">
                    {item.title}
                  </strong>
                  <span className="text-sm text-gray-500 dark:text-gray-400 leading-snug block">
                    {item.desc}
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={Boolean(prefs[item.key])}
                    onChange={() => handleToggle(item.key, item.title)}
                    disabled={saving}
                  />
                  <div className="w-14 h-7 bg-gray-200 dark:bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>
            ))}
          </div>

          <div className="bg-gray-50 dark:bg-black/30 px-8 py-4 border-t border-gray-200 dark:border-white/10 flex justify-between items-center">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-medium text-sm">
              <Shield size={16} />
              <span>Privacy First Architecture</span>
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="flex items-center gap-2 text-sm font-bold text-gray-600 dark:text-gray-300 hover:text-indigo-600 dark:hover:text-white transition-colors disabled:opacity-50"
            >
              <RefreshCw size={14} /> Reset Defaults
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PersonalizationCenter;
