import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Send, Mic, RefreshCw, ShoppingCart, Heart, Info, StopCircle, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../services/api';
import { useCurrency } from '../contexts/CurrencyContext';
import { useToast } from '../components/ToastProvider';

const DistanceCalculatorCard = () => {
  const [tvSize, setTvSize] = useState(55);
  const distance = ((tvSize * 1.2) / 12).toFixed(1);

  return (
    <div className="mt-6 bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-xl p-6 shadow-sm max-w-2xl">
      <div className="flex items-center gap-3 mb-4">
        <div className="bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-400 p-2 rounded-lg">
          <Sparkles size={20} />
        </div>
        <h4 className="font-bold text-gray-900 dark:text-white">TV Viewing Distance Calculator</h4>
      </div>
      <div className="mb-4">
        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-400 mb-2">
          <span>30&quot;</span>
          <span>65&quot;</span>
          <span>100&quot;</span>
        </div>
        <input
          type="range"
          min="30"
          max="100"
          value={tvSize}
          onChange={(e) => setTvSize(Number(e.target.value))}
          className="w-full h-2 bg-gray-200 dark:bg-white/10 rounded-lg appearance-none cursor-pointer accent-blue-600"
        />
      </div>
      <div className="bg-blue-50 dark:bg-blue-500/10 text-blue-800 dark:text-blue-200 rounded-lg p-3 text-center border border-blue-100 dark:border-blue-500/20">
        <p className="font-bold">
          Recommended distance for {tvSize}&quot; TV is ~{distance} ft
        </p>
      </div>
    </div>
  );
};

const QUICK_STARTERS = [
  'Best noise-cancelling headphones under $200',
  'Recommend gaming peripherals with top ratings',
  'Suggest eco-friendly smart home upgrades',
];

const AiCopilot = ({ addToCart, toggleWishlist, wishlist = [] }) => {
  const { formatPrice } = useCurrency();
  const { addToast } = useToast();

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      content: "Hi! I'm Spark AI, your personal shopping assistant. What are you looking for today?",
      products: []
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingStage, setLoadingStage] = useState('');
  const messagesEndRef = useRef(null);

  const [productCache, setProductCache] = useState({});
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event) => {
        let finalTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          }
        }
        if (finalTranscript) {
          setInput((prev) => `${prev ? `${prev} ` : ''}${finalTranscript.trim()}`);
        }
      };

      recognitionRef.current.onend = () => setIsListening(false);
      recognitionRef.current.onerror = () => setIsListening(false);
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      addToast('Your browser does not support voice recognition.', 'error');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const fetchProductsDetails = async (productIds) => {
    const newProducts = {};
    const idsToFetch = productIds.filter((id) => !productCache[id]);

    if (idsToFetch.length > 0) {
      try {
        const { data } = await api.get('/products', { params: { limit: 100 } });
        idsToFetch.forEach((id) => {
          const prod = (data.products || []).find((p) => p.id === id);
          if (prod) newProducts[id] = prod;
        });
        setProductCache((prev) => ({ ...prev, ...newProducts }));
      } catch (err) {
        console.error('Failed to fetch product details for AI response', err);
      }
    }
  };

  const sendPrompt = async (userText) => {
    const trimmed = userText.trim();
    if (!trimmed) return;

    setInput('');
    const newMessages = [...messages, { id: Date.now().toString(), role: 'user', content: trimmed }];
    setMessages(newMessages);

    setLoading(true);
    setLoadingStage('Understanding your request...');

    const stageTimer1 = setTimeout(() => setLoadingStage('Searching products...'), 700);
    const stageTimer2 = setTimeout(() => setLoadingStage('Comparing options...'), 1400);

    try {
      const historyForApi = newMessages.map((m) => ({ role: m.role, content: m.content }));
      const { data } = await api.post('/ai/chat', {
        message: trimmed,
        history: historyForApi.slice(0, -1)
      });

      if (data.status === 'success') {
        if (data.products && data.products.length > 0) {
          await fetchProductsDetails(data.products);
        }

        setMessages((prev) => [
          ...prev,
          {
            id: Date.now().toString(),
            role: 'assistant',
            content: data.message,
            products: data.products || [],
            confidence: data.confidence,
            uiComponent: data.uiComponent
          }
        ]);
      } else {
        throw new Error(data.message || 'Error communicating with AI');
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: err.response?.data?.message || err.message || 'Spark AI is temporarily unavailable.',
          error: true
        }
      ]);
    } finally {
      clearTimeout(stageTimer1);
      clearTimeout(stageTimer2);
      setLoading(false);
      setLoadingStage('');
    }
  };

  const handleSend = (e) => {
    e.preventDefault();
    sendPrompt(input);
  };

  const clearChat = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: "Hi! I'm Spark AI, your personal shopping assistant. What are you looking for today?",
        products: []
      }
    ]);
  };

  const renderProductCards = (productIds) => {
    if (!productIds || productIds.length === 0) return null;

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 w-full max-w-4xl">
        {productIds.map((id) => {
          const product = productCache[id];
          if (!product) {
            return (
              <div
                key={id}
                className="skeleton-shimmer border border-gray-200 dark:border-white/10 rounded-xl p-4 w-full h-32"
              />
            );
          }

          const isWishlisted = wishlist.some((w) => w.id === product.id);
          return (
            <div
              key={id}
              className="flex flex-col bg-white dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl overflow-hidden hover:shadow-lg transition-shadow duration-300"
            >
              <div className="h-40 w-full bg-gray-100 dark:bg-black/40 overflow-hidden relative">
                <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
              </div>
              <div className="p-4 flex flex-col flex-1">
                <h4 className="font-bold text-gray-900 dark:text-white text-sm mb-1 line-clamp-2">{product.name}</h4>
                <div className="font-black text-lg text-indigo-600 dark:text-indigo-400 mb-3">
                  {formatPrice(product.price)}
                </div>
                <div className="mt-auto flex gap-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.95 }}
                    onClick={() => addToCart(product)}
                    className="flex-1 bg-black dark:bg-white hover:bg-indigo-600 dark:hover:bg-indigo-500 text-white dark:text-black dark:hover:text-white py-2 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <ShoppingCart size={14} /> Add
                  </motion.button>
                  {toggleWishlist && (
                    <button
                      type="button"
                      onClick={() => toggleWishlist(product)}
                      aria-label="Toggle wishlist"
                      className={`py-2 px-2.5 rounded-xl border transition-colors ${
                        isWishlisted
                          ? 'bg-rose-100 dark:bg-rose-500/20 border-rose-300 text-rose-500'
                          : 'bg-gray-100 dark:bg-white/10 border-transparent text-gray-600 dark:text-gray-300 hover:text-rose-500'
                      }`}
                    >
                      <Heart size={14} fill={isWishlisted ? 'currentColor' : 'none'} />
                    </button>
                  )}
                  <Link
                    to={`/product/${product.id}`}
                    className="bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/20 text-black dark:text-white py-2 px-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-center"
                  >
                    <Info size={14} />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDynamicUI = (uiType) => {
    if (uiType === 'DistanceCalculator') {
      return <DistanceCalculatorCard />;
    }
    return null;
  };

  return (
    <div className="flex flex-col h-screen bg-white dark:bg-[#050505] text-gray-900 dark:text-white transition-colors duration-300">
      <header className="h-14 border-b border-gray-200 dark:border-white/10 flex items-center justify-between px-4 sticky top-0 bg-white/80 dark:bg-[#050505]/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="text-gray-900 dark:text-white font-bold text-lg tracking-tight hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
          >
            Spark<span className="text-indigo-600 dark:text-indigo-400">Cart</span>
          </Link>
          <span className="text-gray-300 dark:text-gray-700">/</span>
          <div className="flex items-center gap-2">
            <span className="font-medium text-gray-700 dark:text-gray-200">Spark AI</span>
            <span className="bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-xs px-2 py-0.5 rounded-full font-bold border border-indigo-200 dark:border-indigo-500/25">
              Copilot
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={clearChat}
          className="p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white rounded-md transition-colors"
          title="New Chat"
        >
          <RefreshCw size={18} />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto pb-36 pt-8 px-4 scroll-smooth">
        <div className="max-w-4xl mx-auto flex flex-col gap-8">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex gap-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center flex-shrink-0 shadow-sm text-white mt-1">
                  <Sparkles size={16} />
                </div>
              )}

              <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[85%]`}>
                <div
                  className={`relative px-5 py-3.5 text-[15px] leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl rounded-tr-sm'
                      : 'text-gray-800 dark:text-gray-200'
                  }`}
                >
                  <div className="whitespace-pre-wrap">{msg.content}</div>

                  {msg.role === 'assistant' && msg.uiComponent && renderDynamicUI(msg.uiComponent.type)}

                  {msg.role === 'assistant' && msg.confidence !== undefined && (
                    <div className="mt-3 pt-3 flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <CheckCircle2 size={12} className={msg.confidence > 0.7 ? 'text-green-500' : 'text-yellow-500'} />
                      <span>{msg.confidence > 0.7 ? 'High Confidence Match' : 'Generative Output'}</span>
                    </div>
                  )}
                </div>

                {msg.products && msg.products.length > 0 && (
                  <div className="mt-2 w-full">{renderProductCards(msg.products)}</div>
                )}

                {msg.error && (
                  <button
                    type="button"
                    onClick={() => setMessages(messages.slice(0, -1))}
                    className="mt-2 text-sm text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <RefreshCw size={12} /> Dismiss & retry
                  </button>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-gray-800 dark:bg-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm text-white mt-1">
                  <span className="text-xs font-bold">U</span>
                </div>
              )}
            </motion.div>
          ))}

          {messages.length === 1 && !loading && (
            <div className="flex flex-wrap gap-2 pl-12">
              {QUICK_STARTERS.map((q) => (
                <button
                  type="button"
                  key={q}
                  onClick={() => sendPrompt(q)}
                  className="text-xs font-semibold px-4 py-2 rounded-full bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/25 hover:bg-indigo-100 dark:hover:bg-indigo-500/25 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {loading && (
            <div className="flex gap-4 justify-start">
              <div className="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm text-white mt-1">
                <Sparkles size={16} className="animate-pulse" />
              </div>
              <div className="px-5 py-3.5 text-[15px] text-gray-500 dark:text-gray-400 flex items-center gap-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
                <span className="text-sm font-medium">{loadingStage}</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-gradient-to-t from-white via-white dark:from-[#050505] dark:via-[#050505] to-transparent pt-6 pb-6 px-4">
        <div className="max-w-3xl mx-auto relative">
          <form
            onSubmit={handleSend}
            className="relative flex items-center bg-white dark:bg-[#111] border border-gray-300 dark:border-white/15 rounded-2xl shadow-lg focus-within:border-indigo-500 transition-all"
          >
            <button
              type="button"
              onClick={toggleListening}
              className={`p-3 ml-2 rounded-full transition-colors ${
                isListening
                  ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400'
                  : 'text-gray-400 hover:text-gray-600 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/10'
              }`}
              title={isListening ? 'Stop listening' : 'Voice input'}
            >
              {isListening ? <StopCircle size={20} className="animate-pulse" /> : <Mic size={20} />}
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Spark AI for recommendations, comparisons, or deals..."
              className="w-full py-4 px-3 bg-transparent border-none focus:outline-none text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 text-base"
              disabled={loading}
            />

            <div className="pr-3 pl-2">
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className={`p-2 rounded-xl flex items-center justify-center transition-all ${
                  !input.trim() || loading
                    ? 'bg-gray-100 dark:bg-white/5 text-gray-400 dark:text-gray-600'
                    : 'bg-indigo-600 text-white hover:bg-indigo-500'
                }`}
              >
                <Send size={18} />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AiCopilot;
