import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trophy, Star, Gift, CheckCircle, Zap, ShieldCheck, Calendar, Target, Award, Sparkles, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { useToast } from '../components/ToastProvider';

const MILESTONES = [
  { name: 'Bronze', threshold: 0 },
  { name: 'Silver', threshold: 1000 },
  { name: 'Gold', threshold: 5000 },
  { name: 'Platinum', threshold: 10000 },
  { name: 'Diamond', threshold: 25000 },
];

const INITIAL_TASKS = [
  { id: 1, title: 'Daily Check-in', reward: 50, actionPath: null },
  { id: 2, title: 'Browse 5 Products', reward: 20, actionPath: '/' },
  { id: 3, title: 'Share a Product', reward: 100, actionPath: '/social' },
  { id: 4, title: 'Watch a Live Stream for 5 mins', reward: 150, actionPath: '/live' },
];

const WHEEL_SLICES = [
  { label: '500 Coins', color: '#6366f1', coins: 500 },
  { label: 'Try Again', color: '#475569', coins: 0 },
  { label: 'Free Ship', fullLabel: 'Free Shipping', color: '#10b981', coins: 0 },
  { label: '200 Coins', color: '#f59e0b', coins: 200 },
  { label: '$5 Coupon', fullLabel: '$5 Off Coupon', color: '#ec4899', coins: 0 },
  { label: '100 Coins', color: '#8b5cf6', coins: 100 },
];

const WHEEL_GRADIENT = `conic-gradient(${WHEEL_SLICES.map(
  (s, idx) => `${s.color} ${idx * 60}deg ${(idx + 1) * 60}deg`
).join(', ')})`;

const getTierFromCoins = (coins) => {
  let current = MILESTONES[0];
  for (const milestone of MILESTONES) {
    if (coins >= milestone.threshold) {
      current = milestone;
    }
  }
  return current.name;
};

const getTierProgress = (coins) => {
  const maxThreshold = MILESTONES[MILESTONES.length - 1].threshold;
  const currentIndex = MILESTONES.reduce(
    (acc, m, idx) => (coins >= m.threshold ? idx : acc),
    0
  );
  const nextMilestone = MILESTONES[currentIndex + 1] || null;
  const remaining = nextMilestone ? Math.max(0, nextMilestone.threshold - coins) : 0;
  const overallPercent = Math.min(100, Math.max(4, (coins / maxThreshold) * 100));
  return { nextMilestone, remaining, overallPercent };
};

const RewardsHub = ({ userInfo }) => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const storageKey = userInfo ? `rewards_state_${userInfo.id || userInfo.email || 'user'}` : null;
  const todayKey = new Date().toISOString().slice(0, 10);

  const [coins, setCoins] = useState(4850);
  const [claimedIds, setClaimedIds] = useState([1]);
  const [isSpinning, setIsSpinning] = useState(false);
  const [spinRotation, setSpinRotation] = useState(0);
  const [spinResult, setSpinResult] = useState(null);

  useEffect(() => {
    if (!userInfo || !storageKey) return;

    const savedRaw = localStorage.getItem(storageKey);
    if (savedRaw) {
      try {
        const saved = JSON.parse(savedRaw);
        if (typeof saved.coins === 'number') setCoins(saved.coins);
        if (saved.date === todayKey && Array.isArray(saved.claimedIds)) {
          setClaimedIds(saved.claimedIds);
        } else {
          setClaimedIds([1]);
        }
      } catch {
        // Ignore malformed local storage
      }
    }

    const fetchStatus = async () => {
      try {
        const { data } = await api.get('/gamification/status');
        if (data && typeof data.points === 'number') {
          setCoins((prev) => Math.max(prev, data.points));
        }
      } catch {
        // Keep local rewards state when backend status is unavailable
      }
    };

    fetchStatus();
  }, [userInfo, storageKey, todayKey]);

  useEffect(() => {
    if (!storageKey) return;
    localStorage.setItem(
      storageKey,
      JSON.stringify({ coins, date: todayKey, claimedIds })
    );
  }, [coins, claimedIds, storageKey, todayKey]);

  if (!userInfo) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0f0c29] pt-24 pb-20 px-4 flex items-center justify-center font-sans text-gray-900 dark:text-white transition-colors duration-300">
        <div className="bg-white dark:bg-white/10 p-10 sm:p-12 rounded-3xl backdrop-blur-md border border-gray-200 dark:border-white/20 text-center max-w-lg shadow-2xl">
          <Trophy size={64} className="mx-auto text-yellow-500 mb-6" />
          <h2 className="text-3xl font-black mb-4">Spark Rewards Hub</h2>
          <p className="text-gray-600 dark:text-gray-300 mb-8">
            Sign in to access your rewards, complete daily challenges, and earn exclusive perks.
          </p>
          <button
            onClick={() => navigate('/login?redirect=/rewards')}
            className="w-full bg-gradient-to-r from-yellow-500 to-orange-500 text-black font-black py-4 rounded-xl shadow-lg hover:scale-105 transition-transform"
          >
            Sign In Now
          </button>
        </div>
      </div>
    );
  }

  const level = `${getTierFromCoins(coins)} Tier`;
  const { nextMilestone, remaining, overallPercent } = getTierProgress(coins);

  const dailyTasks = INITIAL_TASKS.map((task) => ({
    ...task,
    completed: claimedIds.includes(task.id),
  }));

  const handleClaimTask = (task) => {
    if (task.completed) return;
    setClaimedIds((prev) => [...prev, task.id]);
    setCoins((prev) => prev + task.reward);
    addToast(`Claimed +${task.reward} Spark Coins for "${task.title}"!`, 'success');
  };

  const handleSpinWheel = () => {
    if (coins < 100 || isSpinning) {
      if (coins < 100) {
        addToast('Not enough coins! You need 100 coins to spin.', 'error');
      }
      return;
    }

    const sliceIndex = Math.floor(Math.random() * WHEEL_SLICES.length);
    const chosenSlice = WHEEL_SLICES[sliceIndex];
    const sliceMid = sliceIndex * 60 + 30;
    const targetMod = (360 - sliceMid + 360) % 360;
    const currentMod = ((spinRotation % 360) + 360) % 360;
    const deltaMod = (targetMod - currentMod + 360) % 360;

    setCoins((prev) => prev - 100);
    setIsSpinning(true);
    setSpinResult(null);
    setSpinRotation((prev) => prev + 1800 + deltaMod);

    setTimeout(() => {
      setIsSpinning(false);
      const prizeLabel = chosenSlice.fullLabel || chosenSlice.label;
      setSpinResult(prizeLabel);
      if (chosenSlice.coins > 0) {
        setCoins((prev) => prev + chosenSlice.coins);
        addToast(`You won ${prizeLabel}!`, 'success');
      } else {
        addToast(`Lucky Draw result: ${prizeLabel}`, 'info');
      }
    }, 3100);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0f1a] pt-20 pb-20 font-sans text-gray-900 dark:text-white relative transition-colors duration-300">
      {/* Dynamic BG */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-100/50 via-gray-50 to-purple-100/50 dark:from-indigo-900/20 dark:via-[#0a0f1a] dark:to-purple-900/20 pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 pt-8">
        {/* User Stats Card */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative bg-gradient-to-br from-yellow-500 to-orange-500 dark:from-yellow-600/90 dark:to-orange-600/90 rounded-3xl p-8 shadow-[0_10px_40px_rgba(234,179,8,0.2)] mb-12 border border-yellow-400/60 dark:border-yellow-500/50 overflow-hidden"
        >
          <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-white/20 rounded-full blur-[80px] -mr-48 -mt-48 pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
            <div className="flex items-center gap-6">
              <div className="w-24 h-24 bg-white/20 dark:bg-white/10 rounded-full backdrop-blur-md flex items-center justify-center border-2 border-white/50 dark:border-white/40 shadow-inner">
                <Trophy size={40} className="text-yellow-50 dark:text-yellow-100" />
              </div>
              <div>
                <h1 className="text-3xl font-black text-white mb-1">{userInfo.name}'s Rewards</h1>
                <div className="inline-flex items-center gap-2 bg-black/25 dark:bg-black/30 px-3 py-1 rounded-full text-sm font-bold text-yellow-50 dark:text-yellow-100 uppercase tracking-widest border border-white/20">
                  <Award size={14} /> {level}
                </div>
              </div>
            </div>

            <div className="flex gap-8 items-center bg-black/20 p-6 rounded-2xl backdrop-blur-sm border border-white/20">
              <div className="text-center">
                <p className="text-sm font-bold text-yellow-100/80 uppercase tracking-widest mb-1">Spark Coins</p>
                <div className="flex items-center gap-2 text-4xl font-black text-white">
                  <Star className="text-yellow-200 dark:text-yellow-300" fill="currentColor" /> {coins.toLocaleString()}
                </div>
              </div>
              <div className="w-px h-16 bg-white/25"></div>
              <div className="text-center">
                <p className="text-sm font-bold text-yellow-100/80 uppercase tracking-widest mb-1">
                  {nextMilestone ? `To ${nextMilestone.name}` : 'Max Tier'}
                </p>
                <div className="text-2xl font-bold text-white">
                  {nextMilestone ? `${remaining.toLocaleString()} Coins` : 'Diamond'}
                </div>
              </div>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="relative z-10 mt-10">
            <div className="flex justify-between text-xs font-bold text-yellow-100/80 mb-2 uppercase tracking-wider">
              {MILESTONES.map((milestone) => (
                <span
                  key={milestone.name}
                  className={coins >= milestone.threshold ? 'text-white font-black' : ''}
                >
                  {milestone.name}
                </span>
              ))}
            </div>
            <div className="h-3 bg-black/35 dark:bg-black/40 rounded-full overflow-hidden shadow-inner border border-white/20">
              <div
                className="h-full bg-gradient-to-r from-yellow-200 to-white relative rounded-full transition-all duration-500"
                style={{ width: `${overallPercent}%` }}
              ></div>
            </div>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Daily Challenges */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-8 backdrop-blur-sm relative overflow-hidden shadow-sm dark:shadow-none">
              <div className="absolute top-0 right-0 p-4">
                <Target className="text-indigo-500/10 dark:text-indigo-500/20 w-32 h-32" />
              </div>

              <div className="flex items-center justify-between gap-3 mb-6 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 rounded-xl flex items-center justify-center">
                    <Calendar size={20} />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Daily Quests</h3>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/25">
                  {claimedIds.length}/{dailyTasks.length} Completed
                </span>
              </div>

              <div className="space-y-4 relative z-10">
                {dailyTasks.map((task) => (
                  <div
                    key={task.id}
                    className="bg-gray-50 dark:bg-black/40 border border-gray-200 dark:border-white/5 rounded-2xl p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 group hover:bg-gray-100 dark:hover:bg-white/5 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center border-2 shrink-0 ${
                          task.completed
                            ? 'bg-green-100 dark:bg-green-500/20 border-green-500 text-green-600 dark:text-green-400'
                            : 'border-gray-300 dark:border-gray-600 text-gray-400 dark:text-gray-500'
                        }`}
                      >
                        {task.completed ? (
                          <CheckCircle size={20} />
                        ) : (
                          <div className="w-3 h-3 rounded-full bg-gray-400 dark:bg-gray-600"></div>
                        )}
                      </div>
                      <div>
                        <h4
                          className={`font-bold text-lg ${
                            task.completed
                              ? 'text-gray-400 line-through'
                              : 'text-gray-900 dark:text-white'
                          }`}
                        >
                          {task.title}
                        </h4>
                        <p className="text-sm text-amber-600 dark:text-yellow-400 font-bold flex items-center gap-1">
                          <Star size={12} fill="currentColor" /> +{task.reward} Coins
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-auto">
                      {task.actionPath && !task.completed && (
                        <button
                          type="button"
                          onClick={() => navigate(task.actionPath)}
                          className="px-3.5 py-2.5 rounded-xl font-semibold text-xs border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-white/10 transition-colors flex items-center gap-1"
                        >
                          Go <ArrowUpRight size={14} />
                        </button>
                      )}
                      <motion.button
                        type="button"
                        whileTap={task.completed ? undefined : { scale: 0.94 }}
                        disabled={task.completed}
                        onClick={() => handleClaimTask(task)}
                        className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
                          task.completed
                            ? 'bg-gray-200 dark:bg-gray-800 text-gray-500 cursor-not-allowed'
                            : 'bg-gray-900 dark:bg-white text-white dark:text-black hover:bg-gray-800 dark:hover:bg-gray-200 shadow-md dark:shadow-[0_0_15px_rgba(255,255,255,0.3)]'
                        }`}
                      >
                        {task.completed ? 'Claimed' : 'Claim'}
                      </motion.button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Privileges */}
            <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-8 backdrop-blur-sm shadow-sm dark:shadow-none">
              <h3 className="text-2xl font-bold mb-6 flex items-center gap-3 text-gray-900 dark:text-white">
                <ShieldCheck className="text-green-600 dark:text-green-400" /> Tier Privileges
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-emerald-50 dark:bg-gradient-to-r dark:from-green-900/30 dark:to-emerald-900/10 border border-emerald-200 dark:border-green-500/20 p-5 rounded-2xl flex items-start gap-4">
                  <Zap className="text-emerald-600 dark:text-green-400 shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">Free Expedited Shipping</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Enjoy 2-day free shipping on all orders over $35.</p>
                  </div>
                </div>
                <div className="bg-purple-50 dark:bg-gradient-to-r dark:from-purple-900/30 dark:to-fuchsia-900/10 border border-purple-200 dark:border-purple-500/20 p-5 rounded-2xl flex items-start gap-4">
                  <Gift className="text-purple-600 dark:text-purple-400 shrink-0 mt-1" />
                  <div>
                    <h4 className="font-bold text-gray-900 dark:text-white mb-1">Birthday Surprise</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Receive a special Mystery Box during your birthday month.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Wheel of Fortune */}
          <div className="bg-gradient-to-b from-indigo-50 to-purple-50 dark:from-indigo-900/40 dark:to-purple-900/20 border border-indigo-200 dark:border-indigo-500/30 rounded-3xl p-8 flex flex-col items-center text-center relative overflow-hidden shadow-sm dark:shadow-none">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/10 dark:bg-indigo-500/20 rounded-full blur-[60px] pointer-events-none"></div>

            <div className="bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest border border-indigo-200 dark:border-indigo-500/30 mb-6">
              Lucky Draw
            </div>

            <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Spin the Wheel</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-8">Try your luck! Costs 100 coins per spin.</p>

            <div className="relative w-64 h-64 mb-8">
              {/* Segmented Prize Wheel */}
              <motion.div
                animate={{ rotate: spinRotation }}
                transition={{ duration: 3, ease: [0.18, 0.85, 0.25, 1] }}
                style={{ background: WHEEL_GRADIENT }}
                className="w-full h-full rounded-full border-4 border-white/80 dark:border-indigo-400/50 shadow-[0_0_40px_rgba(99,102,241,0.35)] relative overflow-hidden flex items-center justify-center"
              >
                {WHEEL_SLICES.map((slice, idx) => (
                  <div
                    key={slice.label}
                    style={{ transform: `rotate(${idx * 60 + 30}deg)` }}
                    className="absolute inset-0 flex justify-center pt-5 pointer-events-none"
                  >
                    <span className="text-[11px] font-black uppercase tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                      {slice.label}
                    </span>
                  </div>
                ))}
                <div className="relative z-10 w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-2xl border-4 border-indigo-100">
                  <Sparkles className="text-indigo-600" />
                </div>
              </motion.div>

              {/* Pointer */}
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 bg-rose-500 rounded-full border-4 border-gray-50 dark:border-[#0a0f1a] z-20 flex items-center justify-center shadow-lg">
                <div className="w-0 h-0 border-l-4 border-r-4 border-t-8 border-l-transparent border-r-transparent border-t-rose-500 absolute -bottom-3"></div>
              </div>
            </div>

            <AnimatePresence>
              {spinResult && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="bg-green-100 dark:bg-green-500/20 border border-green-300 dark:border-green-500/50 text-green-700 dark:text-green-400 px-6 py-3 rounded-xl font-bold mb-6 text-lg"
                >
                  Result: {spinResult}!
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              whileHover={{ scale: isSpinning || coins < 100 ? 1 : 1.02 }}
              whileTap={{ scale: isSpinning || coins < 100 ? 1 : 0.97 }}
              onClick={handleSpinWheel}
              disabled={isSpinning || coins < 100}
              className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-black py-4 rounded-xl shadow-[0_0_30px_rgba(99,102,241,0.4)] disabled:opacity-50 disabled:cursor-not-allowed transition-all mt-auto"
            >
              {isSpinning ? 'Spinning...' : 'Spin Now (100 Coins)'}
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RewardsHub;
