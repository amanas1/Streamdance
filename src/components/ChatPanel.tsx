
import React, { useState, useRef, useEffect } from 'react';
import { 
    XMarkIcon, PaperAirplaneIcon, UsersIcon, 
    FaceSmileIcon, ArrowLeftIcon, VolumeIcon, 
    PreviousIcon, NextIcon, PlayIcon, PauseIcon, 
    ChevronDownIcon, ChevronUpIcon
} from './Icons';
import { ChatMessage, UserProfile, Language, RadioStation, VisualMode } from '../types';
import { chatService } from '../services/chatService';
import { TRANSLATIONS } from '../constants';

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  currentUser: UserProfile;
  onUpdateCurrentUser: (user: UserProfile) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNextStation: () => void;
  onPrevStation: () => void;
  currentStation: RadioStation | null;
  analyserNode: AnalyserNode | null;
  volume: number;
  onVolumeChange: (vol: number) => void;
  visualMode: VisualMode;
}

const EMOJIS = ['😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🤩', '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣', '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬', '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🤗', '🤔', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬', '🙄', '😯', '😦', '😧', '😮', '😲', '🥱', '😴', '🤤', '😪', '😵', '🤐', '🥴', '🤢', '🤮', '🤧', '😷', '🤒', '🤕', '🤑', '🤠', '😈', '👿', '👹', '👺', '🤡', '💩', '👻', '💀', '☠️', '👽', '👾', '🤖', '🎃', '😺', '😸', '😹', '😻', '😼', '😽', '🙀', '😿', '😾', '👋', '👍', '❤️'];

const ChatPanel: React.FC<ChatPanelProps> = ({ 
    isOpen, onClose, language,
    currentUser,
    isPlaying, onTogglePlay, onNextStation, onPrevStation, currentStation,
    volume, onVolumeChange
}) => {
  const [view, setView] = useState<'search' | 'chat'>('search');
  const [onlineUsers, setOnlineUsers] = useState<UserProfile[]>([]);
  const [activePartnerId, setActivePartnerId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isPlayerOpen, setIsPlayerOpen] = useState(true);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  useEffect(() => {
    if (!isOpen || !currentUser.id) return;

    chatService.init(currentUser);

    const unsubPresence = chatService.subscribeToPresence((users) => {
      setOnlineUsers(users.filter(u => u.id !== currentUser.id));
    });

    const unsubMessages = chatService.subscribeToMessages((msg) => {
      if (msg.senderId === activePartnerId || msg.senderId === currentUser.id) {
        setMessages(prev => [...prev, msg]);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      }
    });

    return () => {
      unsubPresence();
      unsubMessages();
    };
  }, [isOpen, currentUser, activePartnerId]);

  const handleStartChat = async (partnerId: string) => {
    setActivePartnerId(partnerId);
    setMessages(chatService.getMemoryHistory(partnerId));
    setView('chat');
    await chatService.startSecureSession(partnerId);
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || !activePartnerId) return;
    const msg = await chatService.sendMessage(activePartnerId, currentUser.id, inputText);
    setMessages(prev => [...prev, msg]);
    setInputText('');
    setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
  };

  if (!isOpen) return null;

  const activePartner = onlineUsers.find(u => u.id === activePartnerId);

  return (
    <aside className="w-full md:w-[420px] flex flex-col glass-panel border-l border-[var(--panel-border)] shadow-2xl animate-in slide-in-from-right duration-500 bg-[var(--panel-bg)] z-[60] h-full fixed right-0 top-0 bottom-0">
        <header className="h-16 flex items-center justify-between px-4 border-b border-white/5 bg-transparent shrink-0">
            {view === 'chat' && activePartner ? (
                <div className="flex items-center gap-3 flex-1 min-w-0">
                    <button onClick={() => setView('search')} className="p-1.5 text-slate-400 hover:text-white transition-colors rounded-full hover:bg-white/10"><ArrowLeftIcon className="w-5 h-5" /></button>
                    <img src={activePartner.avatar || ''} className="w-10 h-10 rounded-full bg-slate-800 border border-white/10 object-cover" alt="" />
                    <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-sm text-white truncate leading-tight">{activePartner.name}</h3>
                        <p className="text-[10px] text-green-500 font-bold uppercase tracking-widest leading-tight">{t.online}</p>
                    </div>
                </div>
            ) : (
                <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                    {t.chatLive}
                </h2>
            )}
            <button onClick={onClose} className="p-2 text-slate-400 hover:text-white transition-colors"><XMarkIcon className="w-6 h-6" /></button>
        </header>

        <div className="flex-1 overflow-hidden relative flex flex-col">
            {view === 'search' ? (
                <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
                    <h3 className="text-xl font-black text-white text-center mb-4">{t.findFriends}</h3>
                    {onlineUsers.length === 0 ? (
                        <div className="text-center py-20 opacity-40">
                            <UsersIcon className="w-16 h-16 mx-auto mb-4 text-slate-600" />
                            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">{language === 'ru' ? 'Никого нет' : t.noUsers}</p>
                        </div>
                    ) : (
                        onlineUsers.map(user => (
                            <div 
                                key={user.id} 
                                onClick={() => handleStartChat(user.id)}
                                className="p-4 hover:bg-white/5 border border-transparent hover:border-white/5 rounded-[1.5rem] flex items-center gap-4 cursor-pointer transition-all bg-white/[0.02]"
                            >
                                <div className="relative">
                                    <img src={user.avatar || ''} className="w-14 h-14 rounded-2xl object-cover bg-slate-800" alt="" />
                                    <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-green-500 border-2 border-[#1e293b] rounded-full"></div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <h5 className="font-bold text-sm text-white truncate">{user.name}</h5>
                                    <p className="text-xs text-slate-400 truncate">{user.city}, {user.country}</p>
                                </div>
                                <button className="px-4 py-2 rounded-xl bg-primary/20 text-primary text-[10px] font-black uppercase tracking-widest">{t.knock}</button>
                            </div>
                        ))
                    )}
                </div>
            ) : (
                <div className="flex-1 flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
                        {messages.map(msg => (
                            <div key={msg.id} className={`flex ${msg.senderId === currentUser.id ? 'justify-end' : 'justify-start'}`}>
                                <div className={`max-w-[80%] p-3 rounded-2xl text-sm ${msg.senderId === currentUser.id ? 'bg-primary text-white rounded-tr-sm' : 'bg-white/10 text-white rounded-tl-sm'}`}>
                                    <p className="leading-relaxed">{msg.text}</p>
                                    <div className="text-[8px] mt-1 opacity-50 text-right">
                                        {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                    </div>
                                </div>
                            </div>
                        ))}
                        <div ref={messagesEndRef} />
                    </div>
                    
                    <div className="p-4 bg-black/20 border-t border-white/5 space-y-4">
                        {showEmojiPicker && (
                            <div className="flex flex-wrap gap-2 p-2 bg-slate-800 rounded-xl mb-2">
                                {EMOJIS.map(e => (
                                    <button key={e} onClick={() => { setInputText(p => p + e); setShowEmojiPicker(false); }} className="text-xl hover:scale-125 transition-transform">{e}</button>
                                ))}
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            <button onClick={() => setShowEmojiPicker(!showEmojiPicker)} className="p-2 text-slate-400 hover:text-white"><FaceSmileIcon className="w-6 h-6" /></button>
                            <input 
                                value={inputText} 
                                onChange={e => setInputText(e.target.value)} 
                                onKeyDown={e => e.key === 'Enter' && handleSendMessage()}
                                placeholder={t.tellUs}
                                className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-white outline-none" 
                            />
                            <button onClick={handleSendMessage} className="p-2 text-primary hover:scale-110 transition-transform"><PaperAirplaneIcon className="w-6 h-6" /></button>
                        </div>
                    </div>
                </div>
            )}
        </div>

        <div className="px-4 py-3 bg-[var(--player-bar-bg)] border-t border-[var(--panel-border)] shrink-0">
            <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-3 w-full">
                    <button className="p-2 text-slate-400 hover:text-white"><VolumeIcon className="w-5 h-5" /></button>
                    <div className="h-8 flex-1 bg-black/30 rounded-lg overflow-hidden relative border border-white/5 flex items-center justify-center px-3">
                        <span className="text-[9px] font-black text-white truncate">{currentStation?.name || 'Radio'}</span>
                        {isPlaying && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse ml-2"></span>}
                    </div>
                    <button onClick={() => setIsPlayerOpen(!isPlayerOpen)} className="p-2 text-slate-400">
                        {isPlayerOpen ? <ChevronDownIcon className="w-5 h-5" /> : <ChevronUpIcon className="w-5 h-5" />}
                    </button>
                </div>
            </div>
            {isPlayerOpen && (
                <div className="flex items-center justify-center gap-6 py-2">
                    <button onClick={onPrevStation} className="text-slate-400 hover:text-white"><PreviousIcon className="w-5 h-5" /></button>
                    <button onClick={onTogglePlay} className="w-10 h-10 bg-white text-black rounded-full flex items-center justify-center shadow-lg">
                        {isPlaying ? <PauseIcon className="w-5 h-5" /> : <PlayIcon className="w-5 h-5 ml-0.5" />}
                    </button>
                    <button onClick={onNextStation} className="text-slate-400 hover:text-white"><NextIcon className="w-5 h-5" /></button>
                </div>
            )}
            <div className="mt-2 hidden md:block">
                <input type="range" min="0" max="1" step="0.01" value={volume} onChange={(e) => onVolumeChange(parseFloat(e.target.value))} className="w-full h-1 bg-white/10 accent-primary" />
            </div>
        </div>
    </aside>
  );
};

export default ChatPanel;
