
import React, { useState } from 'react';
import { Language } from '../types';
import { TRANSLATIONS } from '../constants';
import { XMarkIcon, MusicNoteIcon, UsersIcon, AdjustmentsIcon, PaletteIcon, PlayIcon, CloudIcon, GlobeIcon, BellIcon, LifeBuoyIcon, MoonIcon, MapIcon, StopIcon } from './Icons';

interface ManualModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  onShowFeature?: (featureId: string) => void;
}

const ManualModal: React.FC<ManualModalProps> = ({ isOpen, onClose, language, onShowFeature }) => {
  const [activeTab, setActiveTab] = useState<'guide' | 'legal'>('guide');
  const t = TRANSLATIONS[language] || TRANSLATIONS.en;

  if (!isOpen) return null;

  const isRu = language === 'ru';

  const sections = isRu ? [
    { 
        id: 'radio',
        icon: <MusicNoteIcon className="w-6 h-6 text-pink-500" />, 
        title: "Глобальное Радио",
        content: "Это сердце приложения. В вашем распоряжении тысячи станций со всей планеты. Используйте меню слева, чтобы выбрать то, что нужно именно сейчас. Нашли что-то стоящее? Жмите сердечко." 
    },
    { 
        id: 'timer',
        icon: <MoonIcon className="w-6 h-6 text-indigo-400" />, 
        title: "Таймер Сна", 
        content: "Музыка плавно выключится сама, когда вы уже будете видеть сны. Настройте его во вкладке с часами в панели инструментов." 
    },
    { 
        id: 'ambience',
        icon: <CloudIcon className="w-6 h-6 text-blue-400" />, 
        title: "Атмосфера и Фокус", 
        content: "Хотите больше уюта? Иконка облака открывает микшер фоновых звуков. Добавьте шум дождя к джазу или треск костра к эмбиенту." 
    },
    { 
        id: 'chat',
        icon: <UsersIcon className="w-6 h-6 text-purple-500" />, 
        title: "Приватный Чат", 
        content: "Общайтесь 1-на-1 только по взаимному согласию. Все сообщения зашифрованы и живут только в памяти сессии." 
    }
  ] : [
    { 
        id: 'radio',
        icon: <MusicNoteIcon className="w-6 h-6 text-pink-500" />, 
        title: "Radio Stream",
        content: "The core of the app. Browse thousands of stations via the left sidebar. Hit the heart icon to save it to Favorites." 
    },
    { 
        id: 'timer',
        icon: <MoonIcon className="w-6 h-6 text-indigo-400" />, 
        title: "Sleep Timer", 
        content: "Drift off peacefully. The music will stop automatically allowing you to sleep without worry." 
    },
    { 
        id: 'ambience',
        icon: <CloudIcon className="w-6 h-6 text-blue-400" />, 
        title: "Ambience Mixer", 
        content: "Create your perfect atmosphere. Layer sounds like Rain, Fire, or City noise over your music." 
    },
    { 
        id: 'chat',
        icon: <UsersIcon className="w-6 h-6 text-purple-500" />, 
        title: "Chat & Connect", 
        content: "Music connects us. All chats require mutual consent and are strictly ephemeral." 
    }
  ];

  return (
    <div className="fixed inset-0 z-[160] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose}></div>
      <div className="relative w-full max-w-4xl glass-panel rounded-[3rem] overflow-hidden shadow-2xl animate-in zoom-in duration-300 flex flex-col max-h-[90vh]">
          
          <div className="p-8 border-b border-white/5 flex justify-between items-center bg-white/5 shrink-0">
              <div>
                  <h2 className="text-3xl font-extrabold text-white leading-tight">{t.manualTitle}</h2>
                  <div className="flex gap-4 mt-4">
                      <button 
                        onClick={() => setActiveTab('guide')} 
                        className={`text-xs font-black uppercase tracking-widest pb-2 border-b-2 transition-all ${activeTab === 'guide' ? 'border-primary text-white' : 'border-transparent text-slate-500'}`}
                      >
                          {isRu ? 'Инструкция' : 'User Guide'}
                      </button>
                      <button 
                        onClick={() => setActiveTab('legal')} 
                        className={`text-xs font-black uppercase tracking-widest pb-2 border-b-2 transition-all ${activeTab === 'legal' ? 'border-primary text-white' : 'border-transparent text-slate-500'}`}
                      >
                          {t.legalTab}
                      </button>
                  </div>
              </div>
              <button onClick={onClose} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-all">
                  <XMarkIcon className="w-8 h-8 text-white" />
              </button>
          </div>
          
          <div className="p-8 overflow-y-auto no-scrollbar space-y-8 flex-1">
              {activeTab === 'guide' ? (
                  <>
                    <p className="text-slate-300 text-xl leading-relaxed font-medium">{t.manualIntro}</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {sections.map((s, i) => (
                            <div key={i} className="flex flex-col gap-4 p-6 rounded-3xl bg-white/5 border border-white/5 hover:bg-white/10 transition-all h-full relative group">
                                <div className="flex items-center gap-4 mb-2">
                                    <div className="w-14 h-14 shrink-0 rounded-2xl bg-black/40 flex items-center justify-center shadow-inner border border-white/5">
                                        {s.icon}
                                    </div>
                                    <h4 className="text-white font-bold text-xl leading-tight">{s.title}</h4>
                                </div>
                                <p className="text-base text-slate-300 leading-relaxed opacity-90 font-medium pb-8">{s.content}</p>
                                <div className="absolute bottom-4 right-4 opacity-70 group-hover:opacity-100 transition-opacity">
                                    <button 
                                        onClick={() => onShowFeature && onShowFeature(s.id)}
                                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-primary text-xs font-bold uppercase tracking-widest text-white transition-all shadow-lg"
                                    >
                                        <MapIcon className="w-4 h-4" />
                                        {t.showWhere}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                  </>
              ) : (
                  <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
                      <div className="p-8 rounded-[2.5rem] bg-yellow-500/5 border border-yellow-500/20">
                          <h3 className="text-2xl font-black text-white uppercase tracking-tighter flex items-center gap-3 mb-6">
                              <StopIcon className="w-8 h-8 text-yellow-500" />
                              {t.legalPolicyTitle}
                          </h3>
                          <p className="text-slate-300 leading-relaxed text-lg mb-8">
                              {t.legalPolicyDesc}
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                              <div className="p-5 rounded-2xl bg-black/40 border border-white/5">
                                  <h4 className="text-primary font-black text-[10px] uppercase mb-2">Cycle 1: Transmission</h4>
                                  <p className="text-xs text-slate-400">Data is relayed in real-time between browsers via Node.js WebSockets.</p>
                              </div>
                              <div className="p-5 rounded-2xl bg-black/40 border border-white/5">
                                  <h4 className="text-primary font-black text-[10px] uppercase mb-2">Cycle 2: Persistence</h4>
                                  <p className="text-xs text-slate-400">Zero persistence. History exists only in JavaScript RAM. No disks involved.</p>
                              </div>
                              <div className="p-5 rounded-2xl bg-black/40 border border-white/5">
                                  <h4 className="text-primary font-black text-[10px] uppercase mb-2">Cycle 3: Termination</h4>
                                  <p className="text-xs text-slate-400">Upon F5 or Tab Close, the browser garbage collector wipes all session data.</p>
                              </div>
                          </div>
                      </div>

                      <div className="space-y-6 px-4">
                          <h3 className="text-white font-bold text-xl">{isRu ? 'Ключевые принципы' : 'Core Principles'}</h3>
                          <ul className="space-y-4">
                              <li className="flex items-start gap-4">
                                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                                  <p className="text-slate-400 text-sm">
                                      {isRu 
                                        ? 'Мы не храним историю сообщений, аудиозвонки или переданные файлы на своих серверах.' 
                                        : 'We do not store message history, audio calls, or shared files on our servers.'}
                                  </p>
                              </li>
                              <li className="flex items-start gap-4">
                                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                                  <p className="text-slate-400 text-sm">
                                      {isRu 
                                        ? 'Все сессии являются эфемерными: данные удаляются физически при закрытии приложения.' 
                                        : 'All sessions are ephemeral: data is physically deleted when the app is closed.'}
                                  </p>
                              </li>
                              <li className="flex items-start gap-4">
                                  <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                                  <p className="text-slate-400 text-sm">
                                      {isRu 
                                        ? 'Пользователи несут полную юридическую ответственность за контент, передаваемый в режиме реального времени.' 
                                        : 'Users bear full legal responsibility for content shared in real-time.'}
                                  </p>
                              </li>
                          </ul>
                      </div>
                  </div>
              )}
          </div>
          
          <div className="p-6 border-t border-white/5 bg-white/5 text-center shrink-0">
              <p className="text-[10px] text-slate-500 uppercase tracking-[0.3em] font-black">STREAMFLOW PRO ENGINE • ARCHIVE_STATE: NULL</p>
          </div>
      </div>
    </div>
  );
};

export default ManualModal;
