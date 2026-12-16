'use client';

import { useState, useEffect, useRef } from 'react';
import { getOrCreateSession, sendMessage, getSessionMessages } from '@/actions/chat';
import { ChatSender, ChatMessage } from '@prisma/client';
import { useTranslations } from 'next-intl';
import { useCartStore } from '@/store/cartStore';
import { useWishlistStore } from '@/store/wishlistStore';
import { usePathname } from 'next/navigation';
import Image from "next/image";

function generateId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
}

interface ChatWidgetProps {
  enabled: boolean;
  storeName: string;
  storeIcon: string;
}

export default function ChatWidget({ enabled, storeName, storeIcon }: ChatWidgetProps) {
  const t = useTranslations('ChatWidget');
  const [isOpen, setIsOpen] = useState(false);
  const [guestId, setGuestId] = useState<string>('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const pathname = usePathname();
  const isCartDrawerOpen = useCartStore((state) => state.isOpen);
  const isWishlistDrawerOpen = useWishlistStore((state) => state.isOpen);
  const [newMessage, setNewMessage] = useState('');
  const [hasRegistered, setHasRegistered] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!enabled) return;

    let id = localStorage.getItem('chat_guest_id');
    if (!id) {
      id = generateId();
      localStorage.setItem('chat_guest_id', id);
    }

    if (guestId !== id) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setGuestId(id);
    }

    const savedName = localStorage.getItem('chat_guest_name');
    const savedEmail = localStorage.getItem('chat_guest_email');

    if (savedName && savedEmail) {
      setHasRegistered(true);
      setGuestName(savedName);
      setGuestEmail(savedEmail);
    }

    const initChat = async () => {
      try {
        const session = await getOrCreateSession(id as string, savedName || undefined, savedEmail || undefined);
        setSessionId(session.id);
        const msgs = await getSessionMessages(session.id, id as string);
        setMessages(msgs);
      } catch (err) {
        console.error("Failed to init chat session:", err);
        setSessionId(null);
      }
    };

    if (savedName && savedEmail) {
      initChat();
    }
  }, [enabled, guestId]);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guestName.trim() || !guestEmail.trim()) return;

    localStorage.setItem('chat_guest_name', guestName);
    localStorage.setItem('chat_guest_email', guestEmail);
    setHasRegistered(true);

    if (guestId) {
      try {
        const session = await getOrCreateSession(guestId, guestName, guestEmail);
        setSessionId(session.id);
        const msgs = await getSessionMessages(session.id, guestId);
        setMessages(msgs);
      } catch (err) {
        console.error("Failed to create session on register:", err);
        setSessionId(null);
        alert(t('connection_error'));
      }
    }
  };

  // Polling for new messages when open (paused when tab is hidden)
  useEffect(() => {
    if (!isOpen || !sessionId) return;

    const poll = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const msgs = await getSessionMessages(sessionId, guestId as string);
      if (msgs.length > messages.length) {
        setMessages(msgs);
      }
    };

    const interval = setInterval(poll, 8000);
    const onVisibility = () => {
      if (!document.hidden) poll();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isOpen, sessionId, messages.length, guestId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !sessionId) return;

    const tempMsg = {
      id: 'temp-' + Date.now(),
      sessionId,
      sender: ChatSender.CUSTOMER,
      content: newMessage,
      createdAt: new Date(),
    } as ChatMessage;

    setMessages([...messages, tempMsg]);
    setNewMessage('');

    let savedMsg: any = tempMsg;
    try {
      savedMsg = await sendMessage(sessionId, guestId, tempMsg.content);
    } catch (e) {
      console.error('Send message failed', e);
    }
    setMessages((prev) => prev.map((m) => (m.id === tempMsg.id ? savedMsg : m)));
  };

  if (!enabled) return null;

  const isCheckoutOrCart = pathname?.includes('/checkout') || pathname?.includes('/cart');
  const isAnyDrawerOpen = isCartDrawerOpen || isWishlistDrawerOpen;

  let visibilityClasses = '';
  if (isAnyDrawerOpen) {
    visibilityClasses = 'hidden';
  } else if (isCheckoutOrCart) {
    visibilityClasses = 'hidden lg:block';
  }

  return (
    <div className={`fixed bottom-24 lg:bottom-6 right-6 z-50 font-sans ${visibilityClasses}`}>
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={t('open_chat')}
          title={t('open_chat')}
          className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-[#e11d48] to-[#be123c] hover:from-[#be123c] hover:to-[#9f1239] text-white shadow-[0_10px_25px_-5px_rgba(225,29,72,0.45)] ring-2 ring-white transition-all duration-200 hover:-translate-y-0.5 hover:scale-105 flex items-center justify-center cursor-pointer group"
        >
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 ring-2 ring-white"
          />
          <svg
            className="w-7 h-7 transition-transform duration-200 group-hover:scale-105"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M4.804 21.644A6.707 6.707 0 006 21.75a6.721 6.721 0 003.583-1.029c.774.182 1.584.279 2.417.279 5.322 0 9.75-3.97 9.75-9 0-5.03-4.428-9-9.75-9s-9.75 3.97-9.75 9c0 2.409 1.025 4.587 2.674 6.192.232.226.277.428.254.543a3.73 3.73 0 01-.814 1.686.75.75 0 00.44 1.223zM8.25 10.875a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25zM10.875 12a1.125 1.125 0 112.25 0 1.125 1.125 0 01-2.25 0zm4.875-1.125a1.125 1.125 0 100 2.25 1.125 1.125 0 000-2.25z"
            />
          </svg>
        </button>
      )}

      {isOpen && (
        <div
          className="bg-white w-80 sm:w-96 rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-stone-200"
          style={{ height: '500px', maxHeight: '80vh' }}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#1C1917] via-[#1C1917] to-[#9f1239] p-4 text-white flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden border-2 border-rose-300/60 shrink-0">
                {storeIcon ? (
                  <img src={storeIcon} alt={storeName || 'Store'} className="w-full h-full object-contain" />
                ) : (
                  <span className="text-[#e11d48] font-bold text-xl">{storeName.charAt(0)}</span>
                )}
              </div>
              <div>
                <h3 className="font-bold leading-tight">{storeName}</h3>
                <p className="text-xs text-stone-300 flex items-center gap-1.5 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
                  <span>{t('we_reply_quickly')}</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={t('close_chat')}
              className="text-stone-300 hover:text-white hover:bg-white/10 rounded-full p-1 transition cursor-pointer"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Body */}
          {!hasRegistered ? (
            <div className="flex-1 p-6 bg-stone-50 flex flex-col justify-center">
              <h4 className="font-bold text-stone-900 mb-2">{t('welcome')}</h4>
              <p className="text-sm text-stone-600 mb-4">{t('please_enter_details')}</p>
              <form onSubmit={handleRegister} className="flex flex-col gap-3">
                <input
                  type="text"
                  required
                  placeholder={t('your_name')}
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-4 py-2 border border-stone-300 bg-white rounded-lg focus:ring-2 focus:ring-[#e11d48]/30 focus:border-[#e11d48] outline-none text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder={t('your_email')}
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  className="w-full px-4 py-2 border border-stone-300 bg-white rounded-lg focus:ring-2 focus:ring-[#e11d48]/30 focus:border-[#e11d48] outline-none text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-[#e11d48] hover:bg-[#be123c] text-white font-semibold py-2.5 rounded-lg transition mt-2 cursor-pointer shadow-sm"
                >
                  {t('start_chat')}
                </button>
              </form>
            </div>
          ) : (
            <>
              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 bg-stone-50 flex flex-col gap-3">
                {messages.length === 0 && (
                  <div className="text-center text-stone-500 text-sm mt-8">
                    {t('send_message_prompt')}
                  </div>
                )}
                {messages.map((msg) => {
                  const isCustomer = msg.sender === ChatSender.CUSTOMER;
                  return (
                    <div key={msg.id} className={`flex flex-col ${isCustomer ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm shadow-sm ${
                          isCustomer
                            ? 'bg-[#e11d48] text-white rounded-br-sm'
                            : 'bg-white text-stone-800 border border-stone-200/80 rounded-bl-sm'
                        }`}
                      >
                        {msg.content}
                      </div>
                      <span className="text-[10px] text-stone-500 mt-1 px-1">
                        {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="p-3 bg-white border-t border-stone-200">
                <form onSubmit={handleSend} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder={t('your_message')}
                    className="flex-1 bg-stone-50 border border-stone-200 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#e11d48]/40 focus:border-[#e11d48] transition"
                  />
                  <button
                    type="submit"
                    disabled={!newMessage.trim()}
                    aria-label={t('send_message')}
                    className="bg-[#e11d48] hover:bg-[#be123c] text-white p-2.5 rounded-full disabled:opacity-50 disabled:hover:bg-[#e11d48] transition flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
                      />
                    </svg>
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
