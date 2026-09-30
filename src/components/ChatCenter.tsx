import React, { useState, useEffect, useRef } from 'react';
import {
  MessageSquare,
  Sparkles,
  Send,
  User,
  Clock,
  CheckCheck,
  Search,
  Bot,
  RefreshCw,
  Phone,
  Building,
  Briefcase,
  AlertCircle,
  HelpCircle,
  Copy,
  Check,
  ChevronRight,
  ShieldCheck,
  X,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../services/api.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { ChatMessage, ConversationItem } from '../types/index.ts';

interface ChatCenterProps {
  initialPartnerId?: string | null;
  onClose?: () => void;
  isModal?: boolean;
}

export const ChatCenter: React.FC<ChatCenterProps> = ({
  initialPartnerId = null,
  onClose,
  isModal = false,
}) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'direct' | 'ai'>('direct');

  // Direct chat state
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [activePartnerId, setActivePartnerId] = useState<string | null>(initialPartnerId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessageText, setNewMessageText] = useState('');
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // AI assistant state
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiHistory, setAiHistory] = useState<Array<{ role: 'user' | 'assistant'; text: string; time: string }>>([
    {
      role: 'assistant',
      text: `Namaste ${user?.name || 'there'}! I am **Staffy**, your AI Event Staffing & Management Consultant. 
How can I assist you today? You can ask me to calculate required staff numbers, estimate worker budgets, draft role descriptions, or explain OTP check-in and checkout rules.`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [aiLoading, setAiLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const aiMessagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollAiToBottom = () => {
    aiMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Load conversations
  const loadConversations = async () => {
    if (!user) return;
    try {
      const res = await api.getConversations();
      setConversations(res);

      if (!activePartnerId && res.length > 0) {
        setActivePartnerId(res[0].partner.uid);
      }
    } catch (err) {
      console.error('Failed to load conversations:', err);
    } finally {
      setLoadingConversations(false);
    }
  };

  // Load messages for active partner
  const loadMessages = async (partnerId: string, isSilent = false) => {
    if (!partnerId) return;
    if (!isSilent) setLoadingMessages(true);
    try {
      const res = await api.getMessages(partnerId);
      setMessages(res);
      scrollToBottom();
    } catch (err) {
      console.error('Failed to load messages:', err);
    } finally {
      if (!isSilent) setLoadingMessages(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, [user]);

  useEffect(() => {
    if (initialPartnerId) {
      setActivePartnerId(initialPartnerId);
      setActiveTab('direct');
    }
  }, [initialPartnerId]);

  useEffect(() => {
    if (activePartnerId) {
      loadMessages(activePartnerId);
    }
  }, [activePartnerId]);

  // Real-time polling every 4 seconds when in direct chat
  useEffect(() => {
    if (activeTab !== 'direct' || !activePartnerId) return;

    const interval = setInterval(() => {
      loadMessages(activePartnerId, true);
    }, 4000);

    return () => clearInterval(interval);
  }, [activeTab, activePartnerId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    scrollAiToBottom();
  }, [aiHistory]);

  // Send message to partner
  const handleSendMessage = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const textToSend = customText || newMessageText;
    if (!textToSend.trim() || !activePartnerId || sendingMessage) return;

    setSendingMessage(true);
    try {
      const res = await api.sendMessage(activePartnerId, textToSend.trim());
      if (res.success) {
        setMessages((prev) => [...prev, res.message]);
        setNewMessageText('');
        scrollToBottom();
        // Refresh conversations list to update latest snippet
        loadConversations();
      }
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setSendingMessage(false);
    }
  };

  // Deletion states
  const [messageToDelete, setMessageToDelete] = useState<ChatMessage | null>(null);
  const [conversationToDelete, setConversationToDelete] = useState<{ partnerId: string; partnerName: string } | null>(null);
  const [deletingMessageId, setDeletingMessageId] = useState<number | null>(null);
  const [deletingConversation, setDeletingConversation] = useState(false);
  const [chatToast, setChatToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setChatToast({ type, message });
    setTimeout(() => setChatToast(null), 3500);
  };

  const confirmDeleteMessage = async () => {
    if (!messageToDelete) return;
    const msgId = messageToDelete.id;
    setDeletingMessageId(msgId);
    try {
      const res = await api.deleteChatMessage(msgId);
      if (res.success) {
        setMessages((prev) => prev.filter((m) => m.id !== msgId));
        setMessageToDelete(null);
        showToast('Message deleted successfully');
        loadConversations();
      } else {
        showToast(res.message || 'Failed to delete message', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete message', 'error');
    } finally {
      setDeletingMessageId(null);
    }
  };

  const confirmDeleteConversation = async () => {
    if (!conversationToDelete) return;
    const partnerId = conversationToDelete.partnerId;
    setDeletingConversation(true);
    try {
      const res = await api.deleteConversation(partnerId);
      if (res.success) {
        showToast('Conversation cleared successfully');
        setConversationToDelete(null);
        if (activePartnerId === partnerId) {
          setMessages([]);
        }
        await loadConversations();
        setConversations((prev) => {
          const remaining = prev.filter((c) => c.partner.uid !== partnerId);
          if (activePartnerId === partnerId) {
            setActivePartnerId(remaining.length > 0 ? remaining[0].partner.uid : null);
          }
          return remaining;
        });
      } else {
        showToast(res.message || 'Failed to delete conversation', 'error');
      }
    } catch (err: any) {
      showToast(err.message || 'Failed to delete conversation', 'error');
    } finally {
      setDeletingConversation(false);
    }
  };

  // Send prompt to AI Assistant
  const handleSendAiPrompt = async (presetText?: string) => {
    const text = presetText || aiPrompt;
    if (!text.trim() || aiLoading) return;

    const userMsg = {
      role: 'user' as const,
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setAiHistory((prev) => [...prev, userMsg]);
    setAiPrompt('');
    setAiLoading(true);

    try {
      const res = await api.askAiAssistant(
        text.trim(),
        aiHistory.map((h) => ({ role: h.role, text: h.text })),
        user?.role || 'organizer',
        user?.name || 'User'
      );

      const aiReply = {
        role: 'assistant' as const,
        text: res.reply,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setAiHistory((prev) => [...prev, aiReply]);
    } catch (err) {
      console.error('AI assistant error:', err);
      setAiHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: 'I apologize, but I encountered a momentary hiccup. Please try asking again!',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setAiLoading(false);
    }
  };

  const copyAiText = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const activePartner = conversations.find((c) => c.partner.uid === activePartnerId)?.partner;

  // Filtered conversations
  const filteredConversations = conversations.filter(
    (c) =>
      c.partner.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.partner.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Quick message presets
  const quickPresets =
    user?.role === 'organizer'
      ? [
          '📍 Please report to Venue Gate 2 on time.',
          '🔑 Your check-in OTP code is ready upon arrival.',
          '👔 Dress code: Formal black trousers & white shirt.',
          '💰 Payment will be processed immediately after shift checkout.',
        ]
      : [
          'Namaste! I have arrived at the venue.',
          'Can you please share my 6-digit Check-in OTP code?',
          'Which entrance gate should I report to?',
          'My shift has ended. Ready for checkout sign-off!',
        ];

  const aiPresets =
    user?.role === 'organizer'
      ? [
          '👥 How many waiters and ushers needed for 350 wedding guests?',
          '💰 What is standard daily wage for event staff in Bhopal / Indore?',
          '📋 Draft a brief job post for 5 catering staff',
          '🔒 How does the OTP check-in & escrow payment work?',
        ]
      : [
          '💼 What are the best tips for an event usher role?',
          '🕒 How do I clock in with OTP and clock out after shift?',
          '💳 When and how do I receive my payment settlement?',
          '👔 What is the standard dress code for corporate events?',
        ];

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col transition-colors ${
        isModal ? 'h-[85vh] max-w-5xl w-full' : 'min-h-[680px]'
      }`}
    >
      {/* Top Header & Tab Switcher */}
      <div className="bg-slate-900 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            {activeTab === 'direct' ? <MessageSquare className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
          </div>
          <div>
            <h2 className="font-bold text-lg leading-tight flex items-center gap-2">
              <span>Event Communication Hub</span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                Live Chat & AI
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Direct chat between Organizers & Staff + 24/7 AI Staffing Assistant
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          {/* Tab Selector Buttons */}
          <div className="bg-slate-800 p-1 rounded-2xl flex items-center text-xs font-bold border border-slate-700">
            <button
              onClick={() => setActiveTab('direct')}
              className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                activeTab === 'direct'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Organizer ↔ Worker</span>
              {conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0) > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('ai')}
              className={`px-3.5 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                activeTab === 'ai'
                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Staffy AI Assistant</span>
            </button>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: DIRECT CHAT (ORGANIZER <-> WORKER) */}
      {activeTab === 'direct' && (
        <div className="flex-1 flex flex-col md:flex-row min-h-0 bg-slate-50/50 dark:bg-slate-950/40">
          {/* Left Side: Conversations List */}
          <div className="w-full md:w-80 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0">
            {/* Search */}
            <div className="p-3 border-b border-slate-100 dark:border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search contacts..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:bg-white dark:focus:bg-slate-750 focus:ring-2 focus:ring-indigo-500 outline-none transition placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            {/* Contacts List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {loadingConversations ? (
                <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 space-y-2">
                  <RefreshCw className="w-5 h-5 animate-spin mx-auto text-indigo-500" />
                  <p>Loading conversations...</p>
                </div>
              ) : filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 dark:text-slate-500 space-y-2">
                  <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                  <p className="font-semibold text-slate-600 dark:text-slate-300">No conversations yet</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Messages sent between hired workers and event organizers will show up here.
                  </p>
                </div>
              ) : (
                filteredConversations.map((item) => {
                  const isActive = item.partner.uid === activePartnerId;
                  const isWorker = item.partner.role === 'worker';

                  return (
                    <div
                      key={item.partner.uid}
                      onClick={() => setActivePartnerId(item.partner.uid)}
                      className={`w-full group text-left p-3.5 transition flex items-start space-x-3 cursor-pointer ${
                        isActive
                          ? 'bg-indigo-50/80 dark:bg-indigo-950/40 border-l-4 border-indigo-600'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <div className="relative shrink-0">
                        <img
                          src={
                            item.partner.avatarUrl ||
                            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'
                          }
                          alt={item.partner.name}
                          className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                        />
                        <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 border-2 border-white dark:border-slate-900 rounded-full"></span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">{item.partner.name}</h4>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setConversationToDelete({ partnerId: item.partner.uid, partnerName: item.partner.name });
                              }}
                              className="opacity-60 sm:opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded transition"
                              title="Delete conversation"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                            <span
                              className={`text-[9px] font-bold uppercase px-1.5 py-0.2 rounded-md ${
                                isWorker
                                  ? 'bg-purple-100 dark:bg-purple-950/70 text-purple-700 dark:text-purple-300'
                                  : 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300'
                              }`}
                            >
                              {item.partner.role}
                            </span>
                          </div>
                        </div>

                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.lastMessage?.message || 'Tap to start conversation'}
                        </p>

                        <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400 dark:text-slate-500">
                          <span>
                            {item.lastMessage?.createdAt
                              ? new Date(item.lastMessage.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ''}
                          </span>
                          {item.unreadCount > 0 && (
                            <span className="px-1.5 py-0.2 bg-rose-500 text-white rounded-full text-[10px] font-bold">
                              {item.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Side: Active Chat Window */}
          <div className="flex-1 flex flex-col bg-white dark:bg-slate-900">
            {activePartner ? (
              <>
                {/* Chat Partner Header */}
                <div className="p-3.5 px-5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <img
                      src={
                        activePartner.avatarUrl ||
                        'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'
                      }
                      alt={activePartner.name}
                      className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-750 shrink-0"
                    />
                    <div>
                      <div className="flex items-center space-x-2">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white">{activePartner.name}</h3>
                        <span className="text-[10px] font-bold uppercase px-1.5 py-0.2 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                          {activePartner.role}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                          Online & Available
                        </span>
                        <span>•</span>
                        <span>{activePartner.email}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConversationToDelete({ partnerId: activePartner.uid, partnerName: activePartner.name })}
                      className="px-2.5 py-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-800 rounded-xl transition flex items-center gap-1.5 text-[11px] font-semibold"
                      title="Delete entire chat with this user"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      <span>Delete Chat</span>
                    </button>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>Verified Event Booking</span>
                    </span>
                  </div>
                </div>

                {/* Messages Body */}
                <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-3 bg-slate-50/60 dark:bg-slate-950/50">
                  {loadingMessages ? (
                    <div className="py-12 text-center text-xs text-slate-400 dark:text-slate-500 space-y-2">
                      <RefreshCw className="w-5 h-5 animate-spin mx-auto text-indigo-500" />
                      <p>Loading chat history...</p>
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="py-16 text-center text-slate-400 dark:text-slate-500 space-y-3">
                      <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto" />
                      <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Start the conversation</p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                        Share shift details, venue landmarks, dress code, or request Check-in OTP.
                      </p>
                    </div>
                  ) : (
                    messages.map((m, idx) => {
                      const isMe = m.senderId === user?.uid;

                      return (
                        <div
                          key={m.id || `msg-${idx}`}
                          className={`flex items-center gap-1.5 group ${isMe ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`flex items-center gap-1.5 ${isMe ? 'flex-row' : 'flex-row-reverse'}`}>
                            <button
                              type="button"
                              onClick={() => setMessageToDelete(m)}
                              title="Delete message"
                              aria-label="Delete message"
                              className="opacity-50 sm:opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>

                            <div
                              className={`max-w-md rounded-2xl px-4 py-2.5 text-xs shadow-sm ${
                                isMe
                                  ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white rounded-br-none'
                                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-none'
                              }`}
                            >
                              <p className="whitespace-pre-wrap leading-relaxed">{m.message}</p>
                              <div
                                className={`flex items-center justify-end space-x-1 mt-1 text-[9px] ${
                                  isMe ? 'text-indigo-200' : 'text-slate-400 dark:text-slate-500'
                                }`}
                              >
                                <span>
                                  {m.createdAt
                                    ? new Date(m.createdAt).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : ''}
                                </span>
                                {isMe && <CheckCheck className="w-3 h-3 text-indigo-200" />}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Presets Carousel */}
                <div className="px-4 py-2 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center space-x-1.5 overflow-x-auto scrollbar-none">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0 mr-1">
                    Quick Templates:
                  </span>
                  {quickPresets.map((preset, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => handleSendMessage(undefined, preset)}
                      className="px-2.5 py-1 text-[11px] bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-300 border border-slate-200 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-700 rounded-lg text-slate-600 dark:text-slate-300 whitespace-nowrap transition shrink-0"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                {/* Message Input Box */}
                <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      placeholder={`Message ${activePartner.name}... (Press Enter to send)`}
                      value={newMessageText}
                      onChange={(e) => setNewMessageText(e.target.value)}
                      className="flex-1 text-xs py-2.5 px-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:bg-white dark:focus:bg-slate-750 focus:ring-2 focus:ring-indigo-500 outline-none transition placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                    <button
                      type="submit"
                      disabled={!newMessageText.trim() || sendingMessage}
                      className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5 shrink-0"
                    >
                      {sendingMessage ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>Send</span>
                          <Send className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 dark:text-slate-500">
                <MessageSquare className="w-12 h-12 text-slate-300 dark:text-slate-600 mb-2" />
                <h4 className="font-bold text-sm text-slate-700 dark:text-slate-300">Select a Conversation</h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mt-1">
                  Choose a contact from the left list to start real-time messaging with your hired event staff or organizer.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: STAFFY AI ASSISTANT */}
      {activeTab === 'ai' && (
        <div className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 min-h-0">
          {/* AI Banner */}
          <div className="px-6 py-3 bg-gradient-to-r from-purple-700 via-indigo-700 to-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-md">
                <Bot className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <div className="font-bold text-xs flex items-center gap-1.5">
                  <span>Staffy AI • Event & Staffing Consultant</span>
                  <span className="text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-1.5 py-0.2 rounded-full">
                    Powered by Gemini 3.8 Flash
                  </span>
                </div>
                <div className="text-[10px] text-purple-200">
                  Ask staffing estimates, budget planning, job descriptions, shift rules & escrow guidelines
                </div>
              </div>
            </div>
            <button
              onClick={() =>
                setAiHistory([
                  {
                    role: 'assistant',
                    text: `Chat cleared! How can I help you today, ${user?.name || 'friend'}?`,
                    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  },
                ])
              }
              className="text-[11px] text-purple-200 hover:text-white underline transition"
            >
              Clear Chat
            </button>
          </div>

          {/* AI Message Flow */}
          <div className="flex-1 p-4 md:p-6 overflow-y-auto space-y-4">
            {aiHistory.map((item, idx) => {
              const isUser = item.role === 'user';

              return (
                <div
                  key={idx}
                  className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-sm'
                    }`}
                  >
                    {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>

                  <div className={`max-w-xl group relative ${isUser ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`p-4 rounded-2xl text-xs leading-relaxed shadow-sm ${
                        isUser
                          ? 'bg-indigo-600 text-white rounded-tr-none'
                          : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-tl-none space-y-2'
                      }`}
                    >
                      <div className="whitespace-pre-wrap font-sans">{item.text}</div>
                    </div>

                    <div
                      className={`flex items-center gap-2 mt-1 text-[10px] text-slate-400 dark:text-slate-500 ${
                        isUser ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <span>{item.time}</span>
                      {!isUser && (
                        <button
                          onClick={() => copyAiText(item.text, idx)}
                          className="hover:text-indigo-600 dark:hover:text-indigo-400 transition flex items-center gap-1"
                        >
                          {copiedIndex === idx ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                              <span className="text-emerald-600 dark:text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {aiLoading && (
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-tl-none p-3.5 text-xs text-slate-500 dark:text-slate-400 shadow-sm flex items-center space-x-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-purple-600" />
                  <span>Staffy AI is thinking and formulating the best advice...</span>
                </div>
              </div>
            )}
            <div ref={aiMessagesEndRef} />
          </div>

          {/* Quick AI Prompt Suggestions */}
          <div className="px-6 py-2.5 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 flex items-center space-x-2 overflow-x-auto scrollbar-none">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 shrink-0">
              Suggested:
            </span>
            {aiPresets.map((prompt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSendAiPrompt(prompt)}
                className="px-3 py-1.5 text-[11px] font-medium bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 dark:hover:bg-purple-900/50 border border-purple-200 dark:border-purple-800 text-purple-800 dark:text-purple-300 rounded-xl whitespace-nowrap transition shrink-0 flex items-center gap-1"
              >
                <span>{prompt}</span>
                <ChevronRight className="w-3 h-3 text-purple-500" />
              </button>
            ))}
          </div>

          {/* Input Box for AI */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendAiPrompt();
            }}
            className="p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800"
          >
            <div className="flex items-center space-x-2">
              <input
                type="text"
                placeholder="Ask Staffy AI anything (e.g., 'How many waiters for 400 guests wedding?')"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                className="flex-1 text-xs py-3 px-4 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl focus:bg-white dark:focus:bg-slate-750 focus:ring-2 focus:ring-purple-500 outline-none transition placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <button
                type="submit"
                disabled={!aiPrompt.trim() || aiLoading}
                className="px-5 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-md shadow-purple-200 dark:shadow-none transition flex items-center gap-1.5 shrink-0"
              >
                {aiLoading ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <>
                    <span>Ask AI</span>
                    <Sparkles className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Message Confirmation Modal */}
      {messageToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Delete Message?</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Are you sure you want to delete this message? It will be removed from the conversation.
              </p>
              <div className="p-2.5 bg-slate-50 dark:bg-slate-800 rounded-xl text-left text-xs text-slate-700 dark:text-slate-300 italic line-clamp-3 border border-slate-100 dark:border-slate-700/60 mt-2">
                "{messageToDelete.message}"
              </div>
            </div>
            <div className="flex space-x-2 pt-1">
              <button
                type="button"
                disabled={deletingMessageId !== null}
                onClick={() => setMessageToDelete(null)}
                className="flex-1 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingMessageId !== null}
                onClick={confirmDeleteMessage}
                className="flex-1 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
              >
                {deletingMessageId !== null ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Yes, Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Conversation Confirmation Modal */}
      {conversationToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="text-center space-y-1">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">Delete Entire Chat?</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Are you sure you want to delete all messages with <strong className="text-slate-800 dark:text-slate-200">{conversationToDelete.partnerName}</strong>? All conversation history will be permanently cleared.
              </p>
            </div>
            <div className="flex space-x-2 pt-1">
              <button
                type="button"
                disabled={deletingConversation}
                onClick={() => setConversationToDelete(null)}
                className="flex-1 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingConversation}
                onClick={confirmDeleteConversation}
                className="flex-1 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-xl shadow-md transition flex items-center justify-center gap-1.5"
              >
                {deletingConversation ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Clearing...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Chat</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Chat Toast Notification */}
      {chatToast && (
        <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom duration-200">
          <div
            className={`px-4 py-2.5 rounded-xl shadow-lg border text-xs font-semibold flex items-center space-x-2 ${
              chatToast.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/90 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/90 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
            }`}
          >
            {chatToast.type === 'success' ? (
              <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            )}
            <span>{chatToast.message}</span>
          </div>
        </div>
      )}
    </div>
  );
};
