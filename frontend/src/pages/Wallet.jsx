import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet as WalletIcon, CreditCard, ArrowUpRight, ArrowDownLeft, ShieldCheck, History, Gift, Sparkles, ChevronRight, Copy, Check, TrendingUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useToast } from '../components/ToastProvider';

const INITIAL_TRANSACTIONS = [
  { id: 'tx-1', type: 'debit', title: 'Placed Bid - Vintage Rolex', amount: 42500, date: 'Today, 10:42 AM', status: 'pending' },
  { id: 'tx-2', type: 'credit', title: 'Refund - Outbid on Jordan 1', amount: 11200, date: 'Yesterday, 08:15 PM', status: 'completed' },
  { id: 'tx-3', type: 'debit', title: 'Mystery Box Purchase (Elite)', amount: 299, date: 'Oct 5, 2026', status: 'completed' },
  { id: 'tx-4', type: 'credit', title: 'Top-Up via Apple Pay', amount: 5000, date: 'Oct 1, 2026', status: 'completed' },
  { id: 'tx-5', type: 'credit', title: 'Referral Bonus', amount: 50, date: 'Sep 28, 2026', status: 'completed' },
];

const Wallet = ({ userInfo }) => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const storageKey = userInfo ? `wallet_state_${userInfo.id || userInfo.email || 'user'}` : null;

  const [balance, setBalance] = useState(12450.75);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [activeTab, setActiveTab] = useState('overview');
  const [copied, setCopied] = useState(false);
  const [amount, setAmount] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'topup' | 'withdraw' | null
  const [showAllTx, setShowAllTx] = useState(false);

  useEffect(() => {
    if (!storageKey) return;
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (typeof parsed.balance === 'number') setBalance(parsed.balance);
        if (Array.isArray(parsed.transactions)) setTransactions(parsed.transactions);
      } catch {
        // Ignore invalid saved wallet state
      }
    }
  }, [storageKey]);

  useEffect(() => {
    if (!storageKey) return;
    localStorage.setItem(storageKey, JSON.stringify({ balance, transactions }));
  }, [balance, transactions, storageKey]);

  if (!userInfo) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-[#0a0f1a] pt-24 pb-20 px-4 flex items-center justify-center font-sans transition-colors duration-300">
        <div className="text-center bg-white dark:bg-white/5 p-12 rounded-3xl border border-gray-200 dark:border-white/10 max-w-lg shadow-xl dark:shadow-none">
          <WalletIcon size={64} className="mx-auto text-indigo-600 dark:text-indigo-500 mb-6" />
          <h2 className="text-3xl font-black text-gray-900 dark:text-white mb-4">Spark Wallet</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-8 text-lg">Please sign in to access your digital wallet, manage funds, and view transaction history.</p>
          <button
            onClick={() => navigate('/login?redirect=/wallet')}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-xl transition-colors"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    addToast('Wallet ID copied to clipboard', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWalletSubmit = (e) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!numericAmount || Number.isNaN(numericAmount) || numericAmount <= 0) return;

    if (modalMode === 'withdraw' && numericAmount > balance) {
      addToast('Insufficient wallet balance for this withdrawal.', 'error');
      return;
    }

    const isTopup = modalMode === 'topup';
    setBalance((prev) => (isTopup ? prev + numericAmount : prev - numericAmount));
    setTransactions((prev) => [
      {
        id: `tx-${Date.now()}`,
        type: isTopup ? 'credit' : 'debit',
        title: isTopup ? 'Wallet Top-Up (Visa •••• 4242)' : 'Bank Withdrawal (Visa •••• 4242)',
        amount: numericAmount,
        date: 'Just now',
        status: 'completed'
      },
      ...prev
    ]);
    addToast(
      isTopup
        ? `Added $${numericAmount.toLocaleString()} to your wallet!`
        : `Withdrew $${numericAmount.toLocaleString()} to your linked card.`,
      'success'
    );
    setModalMode(null);
    setAmount('');
  };

  const totalCredits = transactions.filter((t) => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
  const totalDebits = transactions.filter((t) => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
  const visibleTransactions = showAllTx ? transactions : transactions.slice(0, 5);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0f1a] pt-24 pb-20 font-sans text-gray-900 dark:text-white transition-colors duration-300">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          {/* Main Balance Card */}
          <div className="lg:col-span-2 relative rounded-3xl overflow-hidden bg-gradient-to-br from-indigo-600 to-purple-700 dark:from-indigo-900 dark:to-purple-900 border border-indigo-500/30 dark:border-white/10 p-8 shadow-2xl text-white">
            <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-white/10 rounded-full blur-[80px] -mr-48 -mt-48 pointer-events-none"></div>

            <div className="relative z-10 h-full flex flex-col justify-between">
              <div className="flex justify-between items-start mb-12">
                <div>
                  <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider border border-white/20 mb-4">
                    <WalletIcon size={14} /> Spark Digital Wallet
                  </div>
                  <h3 className="text-indigo-100 font-medium mb-1">Available Balance</h3>
                  <div className="flex items-baseline gap-2">
                    <span className="text-5xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-indigo-100 tracking-tighter">
                      ${balance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-xl text-indigo-200 font-bold">USD</span>
                  </div>
                </div>

                <div className="text-right">
                  <div className="w-12 h-12 bg-white/15 rounded-full flex items-center justify-center backdrop-blur-md border border-white/20 mb-2 ml-auto">
                    <ShieldCheck className="text-green-300 dark:text-green-400" />
                  </div>
                  <span className="text-xs text-indigo-100 font-bold uppercase">Secured</span>
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => { setAmount(''); setModalMode('topup'); }}
                  className="flex-1 bg-white hover:bg-gray-100 text-black font-black py-4 rounded-xl shadow-[0_0_20px_rgba(255,255,255,0.2)] transition-all flex items-center justify-center gap-2"
                >
                  <ArrowDownLeft size={20} /> Add Funds
                </button>
                <button
                  onClick={() => { setAmount(''); setModalMode('withdraw'); }}
                  className="flex-1 bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 text-white font-bold py-4 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <ArrowUpRight size={20} /> Withdraw
                </button>
              </div>
            </div>
          </div>

          {/* Quick Actions & Info */}
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-8 flex flex-col justify-between relative overflow-hidden shadow-sm dark:shadow-none">
            <div className="absolute top-0 right-0 p-4">
              <Sparkles className="text-indigo-500/15 dark:text-indigo-500/30 w-32 h-32" />
            </div>

            <div className="relative z-10">
              <h3 className="text-xl font-bold mb-6 text-gray-900 dark:text-white">Wallet Details</h3>

              <div className="space-y-6">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider mb-2">Wallet ID</p>
                  <div className="flex justify-between items-center bg-gray-100 dark:bg-black/50 p-3 rounded-lg border border-gray-200 dark:border-white/5">
                    <span className="font-mono text-sm tracking-widest text-gray-700 dark:text-gray-300">SPK-8942-XXXX-1104</span>
                    <button onClick={() => handleCopy('SPK-8942-XXXX-1104')} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors">
                      {copied ? <Check size={16} className="text-green-500 dark:text-green-400" /> : <Copy size={16} />}
                    </button>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider mb-2">Linked Cards</p>
                  <div className="flex items-center gap-4 bg-gray-100 dark:bg-black/50 p-3 rounded-lg border border-gray-200 dark:border-white/5">
                    <div className="w-10 h-6 bg-gradient-to-r from-blue-600 to-blue-800 rounded flex items-center justify-center text-white">
                      <span className="text-[10px] font-black italic">VISA</span>
                    </div>
                    <span className="text-sm font-bold flex-1 text-gray-900 dark:text-white">•••• 4242</span>
                    <ChevronRight size={16} className="text-gray-400 dark:text-gray-500" />
                  </div>
                </div>
              </div>
            </div>

            <div className="relative z-10 mt-8">
              <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/30 p-4 rounded-xl flex items-start gap-3">
                <Gift className="text-indigo-600 dark:text-indigo-400 shrink-0" size={20} />
                <div>
                  <h4 className="text-sm font-bold text-indigo-900 dark:text-indigo-300 mb-1">Earn 2% Cashback</h4>
                  <p className="text-xs text-indigo-700/80 dark:text-indigo-200/70 leading-relaxed">Top up with crypto or bank transfer to earn unlimited 2% cashback on SparkCart purchases.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 bg-white dark:bg-white/5 p-1 rounded-2xl border border-gray-200 dark:border-white/10 w-full max-w-md mb-8 shadow-sm dark:shadow-none">
          <button
            onClick={() => setActiveTab('overview')}
            className={`flex-1 px-4 py-2.5 rounded-xl font-bold text-sm transition-all flex justify-center items-center gap-2 ${activeTab === 'overview' ? 'bg-gray-900 dark:bg-white text-white dark:text-black shadow-lg' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
          >
            <History size={16} /> Activity
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex-1 px-4 py-2.5 rounded-xl font-bold text-sm transition-all flex justify-center items-center gap-2 ${activeTab === 'analytics' ? 'bg-gray-900 dark:bg-white text-white dark:text-black shadow-lg' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
          >
            <Sparkles size={16} /> Insights
          </button>
        </div>

        {/* Activity List */}
        {activeTab === 'overview' && (
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl overflow-hidden shadow-sm dark:shadow-none">
            <div className="p-6 border-b border-gray-200 dark:border-white/5 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Recent Transactions</h3>
              {transactions.length > 5 && (
                <button
                  onClick={() => setShowAllTx((prev) => !prev)}
                  className="text-sm text-indigo-600 dark:text-indigo-400 font-bold hover:text-indigo-500 dark:hover:text-indigo-300"
                >
                  {showAllTx ? 'Show Recent' : `View All (${transactions.length})`}
                </button>
              )}
            </div>
            <div className="divide-y divide-gray-200 dark:divide-white/5">
              {visibleTransactions.map((tx) => (
                <div key={tx.id} className="p-6 flex items-center justify-between hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-full flex items-center justify-center ${tx.type === 'credit' ? 'bg-green-100 dark:bg-green-500/10 text-green-600 dark:text-green-500' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300'}`}>
                      {tx.type === 'credit' ? <ArrowDownLeft size={20} /> : <ArrowUpRight size={20} />}
                    </div>
                    <div>
                      <h4 className="font-bold text-base mb-1 text-gray-900 dark:text-white">{tx.title}</h4>
                      <p className="text-xs text-gray-500 font-medium">{tx.date}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className={`font-black text-lg mb-1 tracking-tight ${tx.type === 'credit' ? 'text-green-600 dark:text-green-400' : 'text-gray-900 dark:text-white'}`}>
                      {tx.type === 'credit' ? '+' : '-'}${tx.amount.toLocaleString()}
                    </div>
                    {tx.status === 'pending' ? (
                      <span className="bg-yellow-100 dark:bg-yellow-500/20 text-yellow-700 dark:text-yellow-500 px-2 py-0.5 rounded text-[10px] font-bold uppercase">Pending</span>
                    ) : (
                      <span className="bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-2 py-0.5 rounded text-[10px] font-bold uppercase">Completed</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Insights Tab */}
        {activeTab === 'analytics' && (
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-sm dark:shadow-none">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-500/10 rounded-2xl flex items-center justify-center">
                <TrendingUp className="text-indigo-600 dark:text-indigo-500 w-6 h-6" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white">Spending Insights</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">Live summary across your {transactions.length} recorded wallet transactions.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-2xl p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-2">Total Inflows</p>
                <p className="text-3xl font-black text-emerald-600 dark:text-emerald-400">+${totalCredits.toLocaleString()}</p>
              </div>
              <div className="bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 rounded-2xl p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 mb-2">Total Outflows</p>
                <p className="text-3xl font-black text-rose-600 dark:text-rose-400">-${totalDebits.toLocaleString()}</p>
              </div>
              <div className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-200 dark:border-indigo-500/20 rounded-2xl p-6">
                <p className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-2">Estimated Cashback (2%)</p>
                <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400">${(totalDebits * 0.02).toFixed(2)}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Top Up / Withdraw Modal */}
      <AnimatePresence>
        {modalMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/80 backdrop-blur-sm p-4"
          >
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-white/10 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl text-gray-900 dark:text-white"
            >
              <div className="p-6 border-b border-gray-200 dark:border-white/10 flex justify-between items-center bg-gray-50 dark:bg-white/[0.02]">
                <h3 className="text-xl font-bold">{modalMode === 'topup' ? 'Add Funds' : 'Withdraw Funds'}</h3>
                <button onClick={() => setModalMode(null)} className="text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white">✕</button>
              </div>
              <form onSubmit={handleWalletSubmit} className="p-6">
                <label className="block text-sm font-bold text-gray-600 dark:text-gray-400 mb-3 uppercase tracking-wider">Amount (USD)</label>
                <div className="relative mb-8">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-black text-gray-400 dark:text-gray-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-gray-100 dark:bg-black border border-gray-200 dark:border-white/10 rounded-2xl pl-12 pr-4 py-4 text-3xl font-black text-gray-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
                    autoFocus
                  />
                </div>

                <div className="grid grid-cols-3 gap-3 mb-8">
                  {[50, 100, 500].map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmount(val.toString())}
                      className="bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 border border-gray-200 dark:border-white/10 rounded-xl py-3 font-bold text-sm transition-colors text-gray-900 dark:text-white"
                    >
                      ${val}
                    </button>
                  ))}
                </div>

                <div className="bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 rounded-xl p-4 mb-8 flex items-start gap-3">
                  <CreditCard className="text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="text-sm font-bold text-blue-900 dark:text-blue-300">
                      {modalMode === 'topup' ? 'Funding Source' : 'Destination Card'}
                    </p>
                    <p className="text-xs text-blue-700/80 dark:text-blue-200/70 mt-1">
                      {modalMode === 'topup'
                        ? 'Funds will be pulled from your linked Visa ending in 4242.'
                        : 'Funds will be transferred to your linked Visa ending in 4242.'}
                    </p>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!amount || Number.isNaN(Number(amount)) || parseFloat(amount) <= 0}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-200 dark:disabled:bg-gray-800 disabled:text-gray-400 dark:disabled:text-gray-500 text-white font-black py-4 rounded-xl transition-all shadow-lg"
                >
                  {modalMode === 'topup' ? 'Confirm & Add Funds' : 'Confirm Withdrawal'}
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Wallet;
