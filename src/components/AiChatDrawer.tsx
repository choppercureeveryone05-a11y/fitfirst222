import React, { useEffect, useRef, useState } from 'react';
import { Loader2, MapPin, MessageSquare, Send, X } from 'lucide-react';
import { ChatMessage } from '../types/repair';

const SUGGESTED_QUESTIONS = [
  'Why is my fan making noise?',
  'Why is my laptop overheating?',
  'How can I fix a loose chair?',
  'What tools are required?',
  'Is repairing this item worth it?',
  'Where can I find a nearby technician?',
];

interface AiChatDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  repairContext?: {
    itemName: string;
    category: string;
    diagnosisSummary: string;
  } | null;
  onFindNearby: (query: string) => void;
}

export const AiChatDrawer: React.FC<AiChatDrawerProps> = ({
  isOpen,
  onClose,
  repairContext,
  onFindNearby,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: 'Hello! I am FixItFirst AI. Describe what you are trying to repair or ask a follow-up question, and I will help with safe troubleshooting, tools, and approximate INR costs.',
      timestampMs: Date.now(),
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  if (!isOpen) return null;

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestampMs: Date.now(),
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          repairContext: repairContext || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Unable to get AI reply.');
      }

      const aiMsg: ChatMessage = {
        id: `m_${Date.now()}`,
        role: 'model',
        text: data.reply,
        timestampMs: Date.now(),
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chat connection failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl h-[85vh] sm:h-[640px] bg-white rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl border border-purple-900/15"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 bg-[#4C1D95] text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageSquare className="w-5 h-5 text-[#EDE9FE] shrink-0" />
            <div className="min-w-0">
              <div className="font-bold font-display text-sm sm:text-base truncate">
                FixItFirst AI Assistant
              </div>
              {repairContext && (
                <div className="text-xs text-[#DDD6FE] truncate">
                  Context: {repairContext.itemName} ({repairContext.category})
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI chat"
            className="min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center hover:bg-white/15 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#FAF8FF]">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-[#4C1D95] text-white rounded-br-sm'
                    : 'bg-white border border-purple-900/10 text-[#1E1633] rounded-bl-sm'
                }`}
              >
                {msg.text}
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="bg-white border border-purple-900/10 rounded-2xl px-4 py-3 text-sm text-[#5B5273] flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#4C1D95]" />
                Thinking safely...
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-[#FFF1EF] text-xs text-[#B43025]">{error}</div>
          )}

          <div ref={endRef} />
        </div>

        {/* Suggested Prompts */}
        <div className="px-4 py-2 bg-white border-t border-purple-900/10 flex items-center gap-2 overflow-x-auto">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                if (q === 'Where can I find a nearby technician?') {
                  onClose();
                  onFindNearby(repairContext?.itemName ? `${repairContext.itemName} repair` : 'repair shop');
                } else {
                  sendMessage(q);
                }
              }}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-[#EDE9FE] text-[#4C1D95] text-xs font-medium hover:bg-[#DDD6FE] transition-colors whitespace-nowrap shrink-0"
            >
              {q}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3 bg-white border-t border-purple-900/10 flex items-center gap-2 pb-safe"
        >
          <button
            type="button"
            onClick={() => {
              onClose();
              onFindNearby(repairContext?.itemName ? `${repairContext.itemName} repair` : 'repair shop');
            }}
            title="Find nearby technician"
            aria-label="Find nearby technician"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#FFF1EF] text-[#C83B2E] flex items-center justify-center shrink-0"
          >
            <MapPin className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about symptoms, tools, safety, or ₹ costs..."
            className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#FAF8FF] border border-purple-900/15 text-sm focus:outline-none focus:ring-2 focus:ring-[#6D28D9]"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            aria-label="Send message"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-[#4C1D95] text-white flex items-center justify-center hover:bg-[#3B0764] disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
