import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  MessageSquare,
  X,
  Send,
  RotateCcw,
  PhoneCall,
  ArrowUpRight,
  CheckCircle2,
  Phone,
} from 'lucide-react';
import api from '../../services/api';

const CHAT_STORAGE_KEY = 'advait_chat_messages_v1';

const QUICK_PROMPTS = [
  'Best GPS for car / fleet',
  'Compare AI vs Simple Dashcam',
  'Warranty & delivery info',
  'SIM & subscription plans',
];

const formatMessageTime = (date = new Date()) =>
  date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

const createWelcomeMessage = () => ({
  id: 'welcome',
  role: 'assistant',
  text: "Hi! I'm Advait AI — your Advait Teleservices assistant.\nAsk me in English, Hindi, or Marathi about GPS trackers, dashcams, CCTV kits, SIM plans, warranty, or shipping.",
  time: formatMessageTime(),
  suggestions: [],
  suggestCallback: false,
});

const readSavedMessages = () => {
  try {
    const raw = sessionStorage.getItem(CHAT_STORAGE_KEY);
    if (!raw) return [createWelcomeMessage()];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0]?.text === 'string') {
      return parsed;
    }
  } catch {
    // Ignore storage read errors in restricted browsers.
  }
  return [createWelcomeMessage()];
};

const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const ChatWidget = () => {
  const location = useLocation();
  const productMatch = location.pathname.match(/^\/product\/([^/]+)/);
  const currentProductSlug = productMatch ? decodeURIComponent(productMatch[1]) : '';

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState(readSavedMessages);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showCallbackForm, setShowCallbackForm] = useState(false);
  const [callbackPhone, setCallbackPhone] = useState('');
  const [callbackError, setCallbackError] = useState('');
  const [callbackSubmitting, setCallbackSubmitting] = useState(false);
  const [callbackDonePhone, setCallbackDonePhone] = useState('');

  const listRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-24)));
    } catch {
      // Ignore storage quota/restriction issues.
    }
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    listRef.current.scrollTo({
      top: listRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, sending, showCallbackForm, callbackDonePhone, isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  const sendMessage = async (rawText) => {
    const text = String(rawText ?? input).trim();
    if (!text || sending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      time: formatMessageTime(),
    };

    const nextHistory = [...messages, userMsg]
      .filter((m) => m.id !== 'welcome')
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    if (text === 'Request team callback') {
      await waitMs(260);
      setShowCallbackForm(true);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now() + 1}`,
          role: 'assistant',
          text: 'Sure! Enter your 10-digit +91 mobile number below and our Pune team will call you shortly, or call +91 82829 82829 directly.',
          time: formatMessageTime(),
          suggestions: [],
          suggestCallback: true,
        },
      ]);
      setSending(false);
      return;
    }

    const startedAt = Date.now();
    try {
      const { data } = await api.post('/storefront/chat', {
        message: text,
        history: nextHistory,
        currentProductSlug,
      });

      const elapsed = Date.now() - startedAt;
      if (elapsed < 280) {
        await waitMs(280 - elapsed);
      }

      const botMsg = {
        id: `bot-${Date.now() + 1}`,
        role: 'assistant',
        text: data?.reply || 'Please reach us on +91 82829 82829 for immediate help.',
        time: formatMessageTime(),
        suggestions: Array.isArray(data?.suggestions) ? data.suggestions : [],
        suggestCallback: Boolean(data?.suggestCallback),
      };
      setMessages((prev) => [...prev, botMsg]);
      if (botMsg.suggestCallback) setShowCallbackForm(true);
    } catch (error) {
      const statusMsg =
        error.response?.status === 429
          ? 'Too many messages sent quickly. Please wait a minute or call +91 82829 82829.'
          : 'Could not reach assistant right now. You can call +91 82829 82829 or request a callback below.';
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-err-${Date.now() + 1}`,
          role: 'assistant',
          text: statusMsg,
          time: formatMessageTime(),
          suggestions: [],
          suggestCallback: true,
        },
      ]);
      setShowCallbackForm(true);
    } finally {
      setSending(false);
    }
  };

  const handleCallbackSubmit = async (e) => {
    e.preventDefault();
    const clean = callbackPhone.replace(/\D/g, '').slice(0, 10);
    if (!/^[6-9]\d{9}$/.test(clean)) {
      setCallbackError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    setCallbackError('');
    setCallbackSubmitting(true);
    try {
      await api.post('/storefront/callback', {
        mobileNumber: clean,
        productSlug: currentProductSlug || undefined,
        source: 'chat',
      });
      setCallbackDonePhone(clean);
      setCallbackPhone('');
      setShowCallbackForm(false);
    } catch (err) {
      setCallbackError(
        err.response?.data?.message || 'Unable to submit right now. Call +91 82829 82829.'
      );
    } finally {
      setCallbackSubmitting(false);
    }
  };

  const handleReset = () => {
    const fresh = [createWelcomeMessage()];
    setMessages(fresh);
    setShowCallbackForm(false);
    setCallbackDonePhone('');
    setCallbackError('');
    setInput('');
    try {
      sessionStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // Ignore storage errors.
    }
  };

  return (
    <>
      {/* Chat Dialog Card */}
      {isOpen && (
        <section
          role="dialog"
          aria-label="Advait AI support chat"
          className="chat-dialog-enter fixed bottom-20 right-4 sm:bottom-24 sm:right-7 z-40 flex h-[min(550px,calc(100dvh-7.5rem))] w-[calc(100vw-2rem)] sm:w-[388px] flex-col overflow-hidden rounded-xl border border-[#c3d2e0] bg-white shadow-[0_18px_45px_rgba(17,30,45,0.24)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-[#293d54] px-4 py-3 text-white shadow-[0_2px_10px_rgba(11,20,30,0.24)]">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-white p-1">
                <img src="/logo.png" alt="Advait AI" className="h-full w-full object-contain" />
                <span
                  className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#293d54] bg-emerald-400"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold leading-tight">Advait AI</h2>
                <p className="truncate text-[11px] text-brand-200">GPS, Dashcam &amp; CCTV Assistant</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <a
                href="tel:+918282982829"
                aria-label="Call +91 82829 82829"
                title="Call +91 82829 82829"
                className="rounded-sm p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition-colors"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Restart chat"
                title="Restart chat"
                className="rounded-sm p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close chat"
                title="Close chat"
                className="rounded-sm p-1.5 text-white/80 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div
            ref={listRef}
            className="flex-1 space-y-3 overflow-y-auto bg-[#f5f8fb] px-3.5 py-3.5"
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    isUser ? 'items-end chat-msg-user' : 'items-start chat-msg-bot'
                  }`}
                >
                  <div className={`flex max-w-[92%] items-end gap-2 ${isUser ? 'flex-row-reverse' : ''}`}>
                    {!isUser && (
                      <div className="mb-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-[#d7e2ec] bg-white p-0.5">
                        <img src="/logo.png" alt="" className="h-full w-full object-contain" />
                      </div>
                    )}
                    <div
                      className={`rounded-lg px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                        isUser
                          ? 'bg-[#293d54] text-white shadow-xs'
                          : 'border border-[#dce6f0] bg-white text-[#172536] shadow-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                  <span className={`mt-1 text-[10px] text-[#607f9b] ${isUser ? 'pr-0.5' : 'pl-8'}`}>
                    {msg.time}
                  </span>

                  {/* Recommended Product Cards with Thumbnails */}
                  {!isUser && msg.suggestions?.length > 0 && (
                    <div className="mt-1.5 w-full space-y-1.5 pl-8">
                      {msg.suggestions.map((item) => (
                        <Link
                          key={item.slug}
                          to={`/product/${item.slug}`}
                          onClick={() => setIsOpen(false)}
                          className="group flex items-center justify-between gap-2.5 rounded-md border border-[#d7e2ec] bg-white p-2 text-left transition-all duration-150 hover:border-[#385775] hover:bg-[#f0f5fa]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {item.primaryImage && (
                              <img
                                src={item.primaryImage}
                                alt=""
                                className="h-10 w-10 shrink-0 rounded-sm border border-[#e0e9f1] bg-[#f5f8fb] object-contain p-0.5"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-[#172536] group-hover:text-[#293d54]">
                                {item.title}
                              </p>
                              <div className="mt-0.5 flex items-center gap-1.5">
                                <span className="text-[11.5px] font-bold text-[#385775]">
                                  ₹{Number(item.sellingPrice || 0).toLocaleString('en-IN')}
                                </span>
                                {Number(item.originalPrice) > Number(item.sellingPrice) && (
                                  <span className="text-[10px] text-gray-400 line-through">
                                    ₹{Number(item.originalPrice).toLocaleString('en-IN')}
                                  </span>
                                )}
                                {Number(item.discountPercent) > 0 && (
                                  <span className="rounded-xs bg-[#293d54] px-1.5 py-0.5 text-[9px] font-bold text-white">
                                    {item.discountPercent}% OFF
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-[#607f9b] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#293d54]" aria-hidden="true" />
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Quick-start chips shown at start of conversation */}
            {messages.length === 1 && !sending && (
              <div className="chat-msg-bot flex flex-wrap gap-1.5 pl-8 pt-1">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessage(prompt)}
                    className="rounded-sm border border-[#c8d7e6] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#293d54] transition-colors hover:border-[#385775] hover:bg-[#eaf1f7] cursor-pointer"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Inline Callback Capture */}
            {showCallbackForm && (
              <form
                onSubmit={handleCallbackSubmit}
                className="chat-msg-bot ml-8 rounded-lg border border-[#c8d7e6] bg-white p-3 space-y-2 shadow-xs"
                noValidate
              >
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#172536]">
                  <PhoneCall className="h-3.5 w-3.5 text-[#385775]" aria-hidden="true" />
                  Request Quick Callback
                </p>
                <div className="flex items-center gap-1.5">
                  <div className="flex flex-1 items-center rounded-sm border border-[#c8d7e6] bg-[#f8fafc] px-2 py-1.5 focus-within:border-[#385775]">
                    <span className="pr-1 text-xs font-bold text-[#172536]">+91</span>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={callbackPhone}
                      onChange={(e) => {
                        setCallbackPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                        if (callbackError) setCallbackError('');
                      }}
                      placeholder="10-digit mobile"
                      aria-label="Enter 10-digit mobile number for callback"
                      className="min-w-0 flex-1 bg-transparent text-xs text-[#172536] placeholder:text-gray-400 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={callbackSubmitting}
                    className="shrink-0 rounded-sm bg-[#293d54] hover:bg-[#172536] disabled:opacity-60 px-3 py-1.5 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    {callbackSubmitting ? 'Sending...' : 'Call Me'}
                  </button>
                </div>
                {callbackError && (
                  <p role="alert" className="text-[11px] font-medium text-red-600">
                    {callbackError}
                  </p>
                )}
              </form>
            )}

            {callbackDonePhone && (
              <div className="chat-msg-bot ml-8 flex items-start gap-2 rounded-lg border border-[#c3d2e0] bg-white px-3 py-2.5 text-xs text-[#172536]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#385775]" aria-hidden="true" />
                <span>
                  Callback saved for <strong>+91 {callbackDonePhone}</strong>. Our Pune team will call shortly.
                </span>
              </div>
            )}

            {/* Animated 3-dot Typing Indicator */}
            {sending && (
              <div className="chat-msg-bot flex items-end gap-2">
                <div className="mb-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-sm border border-[#d7e2ec] bg-white p-0.5">
                  <img src="/logo.png" alt="" className="h-full w-full object-contain" />
                </div>
                <div
                  aria-label="Advait AI is typing"
                  className="flex items-center gap-1.5 rounded-lg border border-[#dce6f0] bg-white px-3.5 py-3 shadow-xs"
                >
                  <span className="chat-typing-dot h-1.5 w-1.5 rounded-full bg-[#385775]" style={{ animationDelay: '0ms' }} />
                  <span className="chat-typing-dot h-1.5 w-1.5 rounded-full bg-[#385775]" style={{ animationDelay: '160ms' }} />
                  <span className="chat-typing-dot h-1.5 w-1.5 rounded-full bg-[#385775]" style={{ animationDelay: '320ms' }} />
                </div>
              </div>
            )}
          </div>

          {/* Quick Utility Strip Above Composer */}
          <div className="flex items-center justify-between gap-1.5 border-t border-[#e8eff6] bg-[#f8fafc] px-3 py-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => setShowCallbackForm((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-sm border px-2 py-1 font-semibold transition-colors cursor-pointer ${
                showCallbackForm
                  ? 'border-[#293d54] bg-[#293d54] text-white'
                  : 'border-[#d7e2ec] bg-white text-[#293d54] hover:border-[#385775]'
              }`}
            >
              <PhoneCall className="h-3 w-3" aria-hidden="true" />
              <span>Callback</span>
            </button>
            <div className="flex items-center gap-1.5">
              <Link
                to="/shop"
                onClick={() => setIsOpen(false)}
                className="rounded-sm border border-[#d7e2ec] bg-white px-2 py-1 font-semibold text-[#385775] hover:border-[#385775] transition-colors"
              >
                All Products
              </Link>
              <Link
                to="/shipping"
                onClick={() => setIsOpen(false)}
                className="rounded-sm border border-[#d7e2ec] bg-white px-2 py-1 font-semibold text-[#385775] hover:border-[#385775] transition-colors"
              >
                Shipping
              </Link>
            </div>
          </div>

          {/* Input Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#e0e9f1] bg-white px-3 py-2.5"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about GPS, dashcams, prices..."
              aria-label="Ask Advait AI a question"
              className="min-w-0 flex-1 rounded-md border border-[#c8d7e6] bg-[#f8fafc] px-3 py-2 text-xs sm:text-[13px] text-[#172536] placeholder:text-gray-400 transition-colors focus:border-[#385775] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#293d54] text-white transition-all duration-150 hover:bg-[#172536] active:scale-95 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Chat Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Close Advait AI chat' : 'Open Advait AI chat'}
        aria-expanded={isOpen}
        title="Chat with Advait AI"
        className="fixed bottom-5 right-5 sm:bottom-7 sm:right-7 z-40 flex h-12 sm:h-[50px] items-center gap-2 rounded-lg border border-[#172536] bg-[#293d54] px-3.5 text-white shadow-[0_10px_26px_rgba(23,37,54,0.34)] transition-all duration-200 hover:bg-[#172536] hover:shadow-[0_12px_30px_rgba(23,37,54,0.44)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#385775] cursor-pointer"
      >
        {isOpen ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <>
            <span className="relative flex items-center justify-center">
              <MessageSquare className="h-5 w-5" aria-hidden="true" />
              <span
                className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full border-2 border-[#293d54] bg-emerald-400"
                aria-hidden="true"
              />
            </span>
            <span className="hidden sm:inline text-xs font-bold tracking-wide">Advait AI</span>
          </>
        )}
      </button>
    </>
  );
};

export default ChatWidget;
