import React, { useState } from 'react';
import { Sparkles, Bot, X, Send, RefreshCw, MessageSquare, ChevronRight } from 'lucide-react';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';

interface AiAssistantWidgetProps {
  onOpenFullChat?: () => void;
}

export const AiAssistantWidget: React.FC<AiAssistantWidgetProps> = ({ onOpenFullChat }) => {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: 'Namaste! I am Staffy, your AI event & staffing guide. Ask me anything about staff calculation, budgeting, or shift rules!',
    },
  ]);

  const handleSend = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const query = customText || prompt;
    if (!query.trim() || loading) return;

    const userMsg = { role: 'user' as const, text: query.trim() };
    setHistory((prev) => [...prev, userMsg]);
    setPrompt('');
    setLoading(true);

    try {
      const res = await api.askAiAssistant(
        query.trim(),
        history,
        user?.role || 'organizer',
        user?.name || 'User'
      );
      setHistory((prev) => [...prev, { role: 'assistant', text: res.reply }]);
    } catch {
      setHistory((prev) => [
        ...prev,
        { role: 'assistant', text: 'Sorry, I had trouble answering that. Please try again!' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const suggestions = [
    'How many staff needed for 300 guests?',
    'What is daily pay rate for event ushers?',
    'How does worker check-in OTP work?',
  ];

  return (
    <div className="fixed bottom-20 sm:bottom-6 right-5 z-40">
      {/* Floating Modal Popup */}
      {isOpen && (
        <div className="mb-3 w-[340px] sm:w-[380px] bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-in slide-in-from-bottom-5 duration-200 flex flex-col h-[480px]">
          {/* Header */}
          <div className="bg-gradient-to-r from-purple-700 via-indigo-700 to-slate-900 text-white p-4 flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-md">
                <Bot className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h4 className="font-bold text-xs flex items-center gap-1.5">
                  <span>Staffy AI Assistant</span>
                  <span className="text-[9px] bg-purple-500/30 px-1.5 py-0.2 rounded-full text-purple-200">
                    Gemini 3.8
                  </span>
                </h4>
                <p className="text-[10px] text-purple-200">Instant Event & Staffing Consultant</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1 text-purple-200 hover:text-white rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Flow */}
          <div className="flex-1 p-3.5 overflow-y-auto space-y-2.5 bg-slate-50 dark:bg-slate-950 text-xs">
            {history.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`p-3 rounded-2xl max-w-[85%] whitespace-pre-wrap leading-relaxed shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-tl-none'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center space-x-2 text-slate-500 dark:text-slate-400 text-xs bg-white dark:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 w-fit">
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-purple-600 dark:text-purple-400" />
                <span>Staffy is thinking...</span>
              </div>
            )}
          </div>

          {/* Quick chips */}
          <div className="px-3 py-1.5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center gap-1 overflow-x-auto scrollbar-none">
            {suggestions.map((s, idx) => (
              <button
                key={idx}
                onClick={() => handleSend(undefined, s)}
                className="text-[10px] px-2 py-0.5 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 rounded-lg whitespace-nowrap hover:bg-purple-100 dark:hover:bg-purple-900/50 transition shrink-0"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Footer Input */}
          <div className="p-2.5 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <form onSubmit={handleSend} className="flex items-center space-x-1.5">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask about staff, wages, rules..."
                className="flex-1 text-xs py-2 px-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:bg-white dark:focus:bg-slate-750 focus:ring-2 focus:ring-purple-500 outline-none placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={!prompt.trim() || loading}
                className="p-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 text-white rounded-xl shadow-sm transition"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>

            {onOpenFullChat && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenFullChat();
                }}
                className="w-full text-center text-[10px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center justify-center gap-1"
              >
                <MessageSquare className="w-3 h-3" />
                <span>Open Full Chat (with Organizer ↔ Worker Direct Messaging)</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="group px-4 py-2.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 text-white font-bold text-xs rounded-2xl shadow-xl shadow-purple-500/25 flex items-center gap-2 transition-all hover:scale-105 active:scale-95 border border-purple-400/30"
      >
        <div className="relative">
          <Sparkles className="w-4 h-4 text-amber-300 animate-spin group-hover:rotate-45 transition duration-500" />
          <span className="absolute -top-1 -right-1 w-2 h-2 bg-emerald-400 rounded-full animate-ping"></span>
        </div>
        <span>Ask Staffy AI</span>
      </button>
    </div>
  );
};
