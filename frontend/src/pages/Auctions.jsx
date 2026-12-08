import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gavel, Clock, TrendingUp, Flame, Search, ChevronRight, ShieldCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useToast } from '../components/ToastProvider';

const INITIAL_AUCTIONS = [
  {
    id: 'a-1',
    name: 'Vintage Rolex Daytona 1972',
    type: 'Luxury',
    currentBid: 42500,
    bidsCount: 34,
    highestBidder: 'Alex***',
    endsIn: 3600,
    image: 'https://images.unsplash.com/photo-1523170335258-f5ed11844a49?w=500',
    isLive: true
  },
  {
    id: 'a-2',
    name: "Air Jordan 1 'Chicago' 1985 DS",
    type: 'Streetwear',
    currentBid: 12400,
    bidsCount: 89,
    highestBidder: 'SneakerK***',
    endsIn: 7200,
    image: 'https://images.unsplash.com/photo-1552346154-21d32810baa3?w=500',
    isLive: true
  },
  {
    id: 'a-3',
    name: 'Tesla Cyberquad (Limited Edition)',
    type: 'Tech',
    currentBid: 3200,
    bidsCount: 12,
    highestBidder: 'ElonFan***',
    endsIn: 86400,
    image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=500',
    isLive: true
  },
  {
    id: 'a-4',
    name: 'Leica M6 Titanium Collector Set',
    type: 'Photography',
    currentBid: 8900,
    bidsCount: 0,
    highestBidder: 'Starting Bid',
    endsIn: 172800,
    image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=500',
    isLive: false
  }
];

const Auctions = ({ userInfo }) => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const gridRef = useRef(null);
  const [activeTab, setActiveTab] = useState('live');
  const [searchQuery, setSearchQuery] = useState('');
  const [bidAmounts, setBidAmounts] = useState({});
  const [auctions, setAuctions] = useState(INITIAL_AUCTIONS);

  useEffect(() => {
    const timer = setInterval(() => {
      setAuctions((prev) =>
        prev.map((auction) => ({
          ...auction,
          endsIn: Math.max(0, auction.endsIn - 1)
        }))
      );
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handlePlaceBid = (auctionId, currentBid, customAmount = null) => {
    if (!userInfo) {
      navigate('/login?redirect=/auctions');
      return;
    }

    const rawValue = customAmount !== null ? customAmount : bidAmounts[auctionId];
    const bidValue = parseFloat(rawValue);
    if (!bidValue || Number.isNaN(bidValue) || bidValue <= currentBid) {
      addToast(`Your bid must be higher than $${currentBid.toLocaleString()}`, 'error');
      return;
    }

    setAuctions((prev) =>
      prev.map((a) =>
        a.id === auctionId
          ? {
              ...a,
              currentBid: bidValue,
              bidsCount: a.bidsCount + 1,
              highestBidder: 'You',
              endsIn: a.endsIn < 120 ? 120 : a.endsIn
            }
          : a
      )
    );
    setBidAmounts((prev) => ({ ...prev, [auctionId]: '' }));
    addToast(`Bid of $${bidValue.toLocaleString()} placed! You are the highest bidder.`, 'success');
  };

  const filteredAuctions = auctions.filter((auction) => {
    const matchesSearch =
      !searchQuery.trim() ||
      auction.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      auction.type.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (activeTab === 'live') return auction.isLive;
    if (activeTab === 'upcoming') return !auction.isLive;
    if (activeTab === 'my_bids') return auction.highestBidder === 'You';
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-[#0a0f1a] pt-24 pb-20 font-sans text-gray-900 dark:text-white transition-colors duration-300">
      {/* Hero Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-indigo-900 to-slate-900 dark:from-gray-900 dark:to-black border border-indigo-500/20 dark:border-white/10 p-8 md:p-16 shadow-2xl text-white">
          <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-indigo-600/20 rounded-full blur-[120px] -mr-96 -mt-96 pointer-events-none"></div>

          <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-12">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 bg-indigo-500/20 text-indigo-200 dark:text-indigo-300 px-4 py-2 rounded-full text-sm font-black uppercase tracking-widest mb-6 border border-indigo-400/30">
                <Gavel size={16} /> Elite Auctions
              </div>
              <h1 className="text-5xl md:text-7xl font-black mb-6 tracking-tighter leading-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-300">
                Bid. Win. <br />Own the Rare.
              </h1>
              <p className="text-xl text-gray-300 dark:text-gray-400 mb-8 font-medium">
                Exclusive access to limited edition drops, luxury goods, and authenticated collectibles. Place your bids in real-time.
              </p>

              <div className="flex gap-4">
                <button
                  onClick={() => { setActiveTab('live'); gridRef.current?.scrollIntoView({ behavior: 'smooth' }); }}
                  className="bg-white text-black px-8 py-4 rounded-full font-bold shadow-[0_0_40px_rgba(255,255,255,0.3)] hover:scale-105 transition-all flex items-center gap-2"
                >
                  View Live Drops <ChevronRight size={20} />
                </button>
                <button
                  onClick={() => addToast('All auction items are physically verified by SparkCart experts.', 'info')}
                  className="bg-white/10 backdrop-blur-md border border-white/20 px-8 py-4 rounded-full font-bold hover:bg-white/20 transition-all flex items-center gap-2"
                >
                  <ShieldCheck size={20} /> Authenticated
                </button>
              </div>
            </div>

            <div className="w-full md:w-1/3 flex flex-col gap-6">
              <div className="bg-white/10 dark:bg-white/5 backdrop-blur-md border border-white/15 dark:border-white/10 p-6 rounded-3xl flex items-start gap-4">
                <div className="w-12 h-12 bg-red-500/20 text-red-400 rounded-xl flex items-center justify-center shrink-0">
                  <Flame size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-lg">Anti-Snipe Protection</h4>
                  <p className="text-sm text-gray-300 dark:text-gray-400 mt-1">Bids placed in the final 2 minutes reset the timer.</p>
                </div>
              </div>
              <div className="bg-white/10 dark:bg-white/5 backdrop-blur-md border border-white/15 dark:border-white/10 p-6 rounded-3xl flex items-start gap-4">
                <div className="w-12 h-12 bg-green-500/20 text-green-400 rounded-xl flex items-center justify-center shrink-0">
                  <ShieldCheck size={24} />
                </div>
                <div>
                  <h4 className="font-bold text-lg">100% Verified</h4>
                  <p className="text-sm text-gray-300 dark:text-gray-400 mt-1">Every auctioned item passes rigorous physical inspection.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div ref={gridRef} className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex bg-white dark:bg-white/5 p-1 rounded-2xl border border-gray-200 dark:border-white/10 w-full md:w-auto shadow-sm dark:shadow-none">
            <button
              onClick={() => setActiveTab('live')}
              className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'live' ? 'bg-gray-900 dark:bg-white text-white dark:text-black shadow-lg' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
            >
              Live Auctions
            </button>
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'upcoming' ? 'bg-gray-900 dark:bg-white text-white dark:text-black shadow-lg' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
            >
              Upcoming Drops
            </button>
            <button
              onClick={() => setActiveTab('my_bids')}
              className={`flex-1 md:flex-none px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${activeTab === 'my_bids' ? 'bg-gray-900 dark:bg-white text-white dark:text-black shadow-lg' : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'}`}
            >
              My Bids
            </button>
          </div>

          <div className="relative w-full md:w-auto">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search auctions..."
              className="w-full md:w-64 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-full pl-10 pr-4 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Auction Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {filteredAuctions.length === 0 ? (
          <div className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-12 text-center">
            <Gavel size={40} className="mx-auto text-gray-400 mb-4" />
            <h3 className="text-xl font-bold mb-2">No matching auctions</h3>
            <p className="text-gray-500 dark:text-gray-400">
              {activeTab === 'my_bids'
                ? 'You have not placed any bids yet. Switch to Live Auctions to start bidding.'
                : 'Try clearing your search filter.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredAuctions.map((auction) => (
              <motion.div
                key={auction.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl overflow-hidden group hover:border-indigo-500/50 transition-colors flex flex-col shadow-sm dark:shadow-none"
              >
                {/* Image & Badges */}
                <div className="relative h-72 bg-gray-100 dark:bg-gray-900 overflow-hidden">
                  <div className="absolute top-4 left-4 z-10 flex flex-col gap-2 text-white">
                    <div className={`${auction.isLive ? 'bg-red-600/90' : 'bg-indigo-600/90'} backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-black uppercase flex items-center gap-2 shadow-lg`}>
                      <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span> {auction.isLive ? 'LIVE' : 'UPCOMING'}
                    </div>
                    <div className="bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-lg text-xs font-bold uppercase shadow-lg border border-white/10">
                      {auction.type}
                    </div>
                  </div>

                  <div className="absolute top-4 right-4 z-10 bg-black/80 backdrop-blur-md border border-white/20 px-4 py-2 rounded-xl flex items-center gap-2 shadow-xl">
                    <Clock size={16} className={auction.endsIn < 3600 ? 'text-red-500 animate-pulse' : 'text-indigo-400'} />
                    <span className={`font-black tracking-wider ${auction.endsIn < 3600 ? 'text-red-500' : 'text-white'}`}>
                      {formatTime(auction.endsIn)}
                    </span>
                  </div>

                  <img
                    src={auction.image}
                    alt={auction.name}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700 opacity-90 dark:opacity-80 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 dark:from-black via-transparent to-transparent"></div>
                </div>

                {/* Details */}
                <div className="p-6 flex flex-col flex-1">
                  <h3 className="text-xl font-bold mb-4 line-clamp-1 text-gray-900 dark:text-white">{auction.name}</h3>

                  <div className="bg-gray-50 dark:bg-black/50 rounded-2xl p-4 border border-gray-200 dark:border-white/5 mb-6">
                    <div className="flex justify-between items-end mb-2">
                      <div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-widest mb-1 font-bold">
                          {auction.isLive ? 'Current Bid' : 'Starting Bid'}
                        </p>
                        <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-600 dark:from-green-400 dark:to-emerald-600">
                          ${auction.currentBid.toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500 dark:text-gray-400 font-bold mb-1">Highest Bidder</p>
                        <div className="text-sm font-bold bg-gray-200 dark:bg-white/10 text-gray-900 dark:text-white px-2 py-1 rounded-md">{auction.highestBidder}</div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-4 pt-4 border-t border-gray-200 dark:border-white/10">
                      <span className="flex items-center gap-2"><TrendingUp size={14} /> {auction.bidsCount} bids placed</span>
                      {auction.isLive && (
                        <button
                          onClick={() => handlePlaceBid(auction.id, auction.currentBid, auction.currentBid + 250)}
                          className="text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                        >
                          Quick +$250
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Bidding Controls */}
                  {auction.isLive ? (
                    <div className="mt-auto flex gap-3">
                      <div className="relative flex-1">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-bold">$</span>
                        <input
                          type="number"
                          value={bidAmounts[auction.id] ?? ''}
                          placeholder={(auction.currentBid + 100).toLocaleString()}
                          onChange={(e) => setBidAmounts((prev) => ({ ...prev, [auction.id]: e.target.value }))}
                          className="w-full bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl pl-8 pr-4 py-3 font-bold text-gray-900 dark:text-white focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <button
                        onClick={() => handlePlaceBid(auction.id, auction.currentBid)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-black px-6 py-3 rounded-xl shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] transition-all"
                      >
                        Place Bid
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => addToast(`Reminder set for ${auction.name}!`, 'success')}
                      className="mt-auto w-full bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 text-gray-900 dark:text-white font-bold py-3 rounded-xl transition-colors"
                    >
                      Notify Me at Drop
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Auctions;
