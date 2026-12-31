import { useEffect, useRef, useState } from 'react';
import { Heart, MessageCircleHeart, Send, Smile, X } from 'lucide-react';
import {
  DEFAULT_CHAT_MESSAGES,
  QUICK_CHAT_PHRASES,
  QUICK_REACTION_EMOJIS,
} from '../config/defaults';
import type { ChatMessage } from '../types/experience';
import { audioEngine } from '../utils/audio';

interface FriendshipChatProps {
  open: boolean;
  onToggleOpen: () => void;
  onSpeechBubble?: (sender: 'Emaan' | 'Shehar', text: string) => void;
  onEmojiReact?: (sender: 'Emaan' | 'Shehar', emoji: string) => void;
}

const STORAGE_KEY = 'emaan_shehar_2027_chat_v1';
const MESSAGE_EMOJIS = ['✨', '🥂', '💛', '🎈', '🎆'];

export function FriendshipChat({
  open,
  onToggleOpen,
  onSpeechBubble,
  onEmojiReact,
}: FriendshipChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw) as ChatMessage[];
    } catch {
      // fall through
    }
    return DEFAULT_CHAT_MESSAGES;
  });
  const [draft, setDraft] = useState('');
  const [sender, setSender] = useState<'Shehar' | 'Emaan'>('Shehar');
  const [quickOpen, setQuickOpen] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // ignore storage quota
    }
  }, [messages]);

  useEffect(() => {
    if (open) {
      setQuickOpen(false);
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [open, messages.length]);

  const sendTextMessage = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const next: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender,
      text: clean,
      timestamp,
      hearts: 0,
      reactions: {},
    };
    setMessages((prev) => [...prev, next]);
    onSpeechBubble?.(sender, clean);
    audioEngine.playChime(1.18);
  };

  const handleSend = () => {
    if (!draft.trim()) return;
    sendTextMessage(draft);
    setDraft('');
  };

  const handleQuickPhrase = (phrase: string) => {
    onSpeechBubble?.(sender, phrase);
    audioEngine.playChime(sender === 'Emaan' ? 1.12 : 1.28);
  };

  const handleQuickEmoji = (emoji: string) => {
    onEmojiReact?.(sender, emoji);
    audioEngine.playChime(1.36);
  };

  const handleHeart = (id: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, hearts: m.hearts + 1 } : m)),
    );
    onEmojiReact?.(sender, '❤️');
    audioEngine.playChime(1.38);
  };

  const handleEmoji = (id: string, emoji: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              reactions: {
                ...m.reactions,
                [emoji]: (m.reactions[emoji] || 0) + 1,
              },
            }
          : m,
      ),
    );
    onEmojiReact?.(sender, emoji);
    audioEngine.playChime(1.24);
  };

  return (
    <>
      {/* Floating Quick-React & Full Chat Buttons */}
      <div className="fixed bottom-24 right-4 sm:bottom-24 sm:right-6 z-30 flex flex-col items-end gap-2">
        {!open && (
          <button
            type="button"
            onClick={() => setQuickOpen((prev) => !prev)}
            aria-label="Quick speech bubbles and reactions"
            title="Quick Speech Bubble & Emojis"
            className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-[0_0_20px_rgba(244,201,122,0.22)] transition-transform duration-150 hover:scale-105 cursor-pointer ${
              quickOpen
                ? 'border-[#FFE3A8]/80 bg-[#1E3A5F] text-[#FFE3A8]'
                : 'border-[#F4C97A]/40 bg-[#140D26]/92 text-[#FFE3A8]'
            }`}
          >
            {quickOpen ? <X className="h-4 w-4" /> : <Smile className="h-4 w-4" />}
          </button>
        )}

        <button
          type="button"
          onClick={onToggleOpen}
          aria-label="Open Our Little Conversations"
          title="Our Little Conversations"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#F4C97A]/55 bg-[#6B122C] text-[#FFE3A8] shadow-[0_0_24px_rgba(244,201,122,0.32)] transition-transform duration-150 hover:scale-105 hover:bg-[#8E1B3A] cursor-pointer"
        >
          {open ? <X className="h-5 w-5" /> : <MessageCircleHeart className="h-5 w-5" />}
        </button>
      </div>

      {/* Compact Quick-Chat Speech Bubble & Emoji Reaction Popover */}
      {quickOpen && !open && (
        <aside
          aria-label="Quick Speech Bubbles"
          className="fixed bottom-40 right-4 sm:right-20 z-30 w-[min(90vw,310px)] rounded-2xl border border-[#F4C97A]/32 bg-[#110C26]/95 p-3.5 shadow-[0_18px_50px_rgba(4,4,14,0.82)] animate-pop-bubble"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-xs font-medium text-[#FFE3A8]">Speak as</span>
            <div className="flex gap-1 rounded-lg bg-[#0A0717] p-0.5">
              {(['Emaan', 'Shehar'] as const).map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setSender(name)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                    sender === name
                      ? name === 'Emaan'
                        ? 'bg-[#164E63] text-[#E0F2FE]'
                        : 'bg-[#831843] text-[#FCE7F3]'
                      : 'text-[#FBF3E4]/65 hover:text-[#FBF3E4]'
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_CHAT_PHRASES.map((phrase) => (
              <button
                key={phrase}
                type="button"
                onClick={() => handleQuickPhrase(phrase)}
                className="rounded-lg border border-[#F4C97A]/25 bg-[#1D1438] px-2.5 py-1 text-[11px] font-medium text-[#FBF3E4] hover:border-[#F4C97A]/60 hover:bg-[#311A4D] cursor-pointer"
              >
                {phrase}
              </button>
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between gap-1 border-t border-[#F4C97A]/15 pt-2.5">
            {QUICK_REACTION_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleQuickEmoji(emoji)}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#1B1233] text-base transition-transform hover:scale-110 hover:border-[#F4C97A]/50 cursor-pointer"
                aria-label={`React with ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Full Chat Drawer Panel */}
      {open && (
        <aside
          aria-label="Our Little Conversations"
          className="fixed bottom-40 right-4 sm:right-6 z-40 flex h-[min(66vh,490px)] w-[min(92vw,375px)] flex-col overflow-hidden rounded-2xl border border-[#F4C97A]/30 bg-[#120C22]/96 shadow-[0_20px_60px_rgba(5,4,14,0.85)] animate-pop-bubble"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#F4C97A]/18 bg-[#1E1030]/92 px-4 py-3">
            <div>
              <h3 className="font-display text-xl font-semibold text-[#FFE3A8]">
                Our Little Conversations ♡
              </h3>
              <p className="text-xs text-[#FBF3E4]/65">
                Messages also float above Emaan &amp; Shehar
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleOpen}
              className="rounded-lg p-1.5 text-[#FBF3E4]/70 hover:bg-white/10 hover:text-[#FBF3E4] cursor-pointer"
              aria-label="Close chat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto magical-scroll px-3.5 py-3">
            {messages.map((msg) => {
              const isEmaan = msg.sender === 'Emaan';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col animate-pop-bubble ${isEmaan ? 'items-start' : 'items-end'}`}
                >
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] text-[#FBF3E4]/55">
                    <span className="font-medium text-[#F4C97A]/85">{msg.sender}</span>
                    <span>·</span>
                    <span>{msg.timestamp}</span>
                  </div>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      isEmaan
                        ? 'rounded-tl-sm border border-[#7DD3FC]/25 bg-[#162844] text-[#FBF3E4]'
                        : 'rounded-tr-sm border border-[#FF8AA3]/28 bg-[#6B122C] text-[#FBF3E4]'
                    }`}
                  >
                    {msg.text}
                  </div>
                  {/* Reactions row */}
                  <div className="mt-1.5 flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleHeart(msg.id)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#FF8AA3]/25 bg-[#1B112E] px-1.5 py-0.5 text-[11px] text-[#FF9BB0] hover:bg-[#3A1632] cursor-pointer"
                      aria-label="Add heart reaction"
                    >
                      <Heart className="h-3 w-3" />
                      <span className="font-mono-nums">{msg.hearts}</span>
                    </button>
                    {MESSAGE_EMOJIS.map((emoji) => {
                      const count = msg.reactions[emoji] || 0;
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => handleEmoji(msg.id, emoji)}
                          className={`inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[11px] transition-colors cursor-pointer ${
                            count > 0
                              ? 'border-[#F4C97A]/35 bg-[#2A183E] text-[#FFE3A8]'
                              : 'border-white/10 bg-transparent text-[#FBF3E4]/55 hover:border-[#F4C97A]/30'
                          }`}
                        >
                          <span>{emoji}</span>
                          {count > 0 && <span className="font-mono-nums">{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>

          {/* Sender switch + Quick Phrases + Input */}
          <div className="border-t border-[#F4C97A]/18 bg-[#180E29] p-3">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs text-[#FBF3E4]/70">
              <span>Writing as:</span>
              <div className="flex gap-1 rounded-lg bg-[#0E091A] p-0.5">
                {(['Emaan', 'Shehar'] as const).map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSender(name)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                      sender === name
                        ? name === 'Emaan'
                          ? 'bg-[#164E63] text-[#E0F2FE]'
                          : 'bg-[#6B122C] text-[#FFE3A8]'
                        : 'text-[#FBF3E4]/65 hover:text-[#FBF3E4]'
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-2 flex gap-1.5 overflow-x-auto magical-scroll pb-1">
              {QUICK_CHAT_PHRASES.slice(0, 5).map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => sendTextMessage(phrase)}
                  className="shrink-0 rounded-md border border-[#F4C97A]/22 bg-[#24163D] px-2 py-0.5 text-[11px] text-[#FFE3A8]/90 hover:border-[#F4C97A]/55 cursor-pointer"
                >
                  {phrase}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a little note..."
                className="flex-1 rounded-xl border border-[#F4C97A]/25 bg-[#0E0A1B] px-3 py-2 text-sm text-[#FBF3E4] placeholder:text-[#FBF3E4]/40 focus:border-[#F4C97A]/60 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#6B122C] text-[#FFE3A8] transition-colors hover:bg-[#8E1B3A] cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </aside>
      )}
    </>
  );
}
