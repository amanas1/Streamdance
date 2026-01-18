import React, { useState, useRef, useEffect, useMemo } from 'react';
import { UserProfile, Language } from '../types';
import { TRANSLATIONS, COUNTRIES_DATA } from '../constants';
import { PhotoIcon, XMarkIcon } from './Icons';

const AGES = Array.from({ length: 63 }, (_, i) => (i + 18).toString()); 

interface DrumPickerProps {
  options: string[];
  value: string;
  onChange: (val: string) => void;
  label: string;
}

const DrumPicker: React.FC<DrumPickerProps> = ({ options, value, onChange, label }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const itemHeight = 44; 
  
  const scrollTimeout = useRef<number | null>(null);
  const handleScroll = () => {
    if (scrollTimeout.current) clearTimeout(scrollTimeout.current);
    scrollTimeout.current = window.setTimeout(() => {
        if (!scrollRef.current) return;
        const scrollTop = scrollRef.current.scrollTop;
        const index = Math.round(scrollTop / itemHeight);
        if (options[index] && options[index] !== value) {
          onChange(options[index]);
        }
    }, 150);
  };
  
  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (!scrollContainer) return;

    const index = options.indexOf(value);
    if (index !== -1) {
      scrollContainer.scrollTo({ top: index * itemHeight, behavior: 'smooth' });
    }
  }, [value, options]);

  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-[10px] font-bold text-slate-500 uppercase ml-2 tracking-widest">{label}</label>
      <div className="relative h-[132px] bg-black/40 border border-white/10 rounded-2xl overflow-hidden shadow-inner">
        <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-slate-900/80 to-transparent z-10 pointer-events-none"></div>
        <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-900/80 to-transparent z-10 pointer-events-none"></div>
        <div className="absolute inset-x-1 top-1/2 -translate-y-1/2 h-[44px] rounded-xl border-2 border-primary pointer-events-none shadow-[0_0_15px_rgba(188,111,241,0.4)]"></div>
        <div ref={scrollRef} onScroll={handleScroll} className="h-full overflow-y-auto snap-y snap-mandatory no-scrollbar py-[44px]">
          {options.map((opt, i) => (
            <div key={i} className={`h-[44px] flex items-center justify-center snap-center transition-colors duration-300 text-lg font-bold ${value === opt ? 'text-white' : 'text-slate-600'}`}>
              {opt}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};


interface ProfileSetupProps {
  onComplete: (profile: UserProfile) => void;
  language: Language;
  initialProfile?: UserProfile;
  onCancel?: () => void;
}

const ProfileSetup: React.FC<ProfileSetupProps> = ({ onComplete, language, initialProfile, onCancel }) => {
  const t = TRANSLATIONS[language];
  const [name, setName] = useState(initialProfile?.name || '');
  const [age, setAge] = useState(initialProfile?.age?.toString() || '18');
  const [country, setCountry] = useState(initialProfile?.country || 'Argentina');
  const [city, setCity] = useState(initialProfile?.city || 'Buenos Aires');
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(initialProfile?.gender || 'male');
  const [avatar, setAvatar] = useState<string | null>(initialProfile?.avatar || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableCities = useMemo(() => {
    const found = COUNTRIES_DATA.find(c => c.name === country);
    return found ? found.cities : ['Other'];
  }, [country]);

  useEffect(() => {
    if (!availableCities.includes(city)) {
        setCity(availableCities[0] || 'Other');
    }
  }, [availableCities, city]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setAvatar(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert(t.displayNameRequired || (language === 'ru' ? 'Пожалуйста, введите ваше имя.' : 'Please enter your name.'));
      return;
    }
    onComplete({
      ...(initialProfile as UserProfile),
      id: initialProfile?.id || `user-${Date.now()}`,
      name,
      avatar,
      age: parseInt(age) || 18,
      country,
      city,
      gender,
      status: 'online',
      hasAgreedToRules: true,
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/90 backdrop-blur-xl overflow-y-auto p-4 md:p-10 no-scrollbar">
      <div className="absolute inset-0 opacity-20 pointer-events-none overflow-hidden">
          <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-primary blur-[180px] rounded-full animate-[spin_20s_linear_infinite]"></div>
          <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-secondary blur-[180px] rounded-full animate-[spin_25s_linear_infinite_reverse]"></div>
      </div>

      <form 
        onSubmit={handleSubmit}
        className="glass-panel w-full max-w-3xl p-6 md:p-10 rounded-[2.5rem] shadow-2xl relative z-10 flex flex-col gap-8 border-white/5 animate-in zoom-in-95 duration-300"
      >
        <div className="text-center relative">
            {onCancel && (
              <button type="button" onClick={onCancel} className="absolute right-0 top-0 p-2 text-slate-500 hover:text-white">
                <XMarkIcon className="w-6 h-6" />
              </button>
            )}
            <h1 className="text-4xl font-extrabold text-white mb-3 tracking-tight">{t.editProfile || 'Edit Profile'}</h1>
            <p className="text-slate-400 text-sm max-w-md mx-auto leading-relaxed">{t.createProfile}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-8 items-start">
            <div className="flex flex-col items-center gap-4 w-full md:w-auto">
                <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-48 h-48 rounded-[1.5rem] bg-black/40 border-2 border-dashed border-white/10 hover:border-primary/50 transition-all cursor-pointer overflow-hidden flex items-center justify-center relative group shadow-inner"
                >
                    {avatar ? (
                        <img src={avatar} className="w-full h-full object-cover" />
                    ) : (
                        <div className="flex flex-col items-center text-slate-500 group-hover:text-primary transition-colors">
                            <div className="w-24 h-24 bg-white/5 rounded-lg"></div>
                        </div>
                    )}
                </div>
                <input type="file" ref={fileInputRef} onChange={handleAvatarChange} className="hidden" accept="image/*" />
                <div className="w-full">
                  <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block ml-2 tracking-widest">{t.gender}</label>
                  <div className="flex bg-black/40 rounded-2xl p-1 border border-white/10">
                    {(['male', 'female'] as const).map(g => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGender(g)}
                        className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all ${gender === g ? 'text-white' : 'text-slate-500'}`}
                      >
                        {t[g]}
                      </button>
                    ))}
                  </div>
                </div>
            </div>

            <div className="flex-1 w-full space-y-6">
                <div>
                    <label className="text-[10px] font-bold text-slate-500 uppercase mb-2 block ml-2 tracking-widest">{t.displayName}</label>
                    <input 
                        type="text" 
                        value={name} 
                        onChange={e => setName(e.target.value)}
                        placeholder="Mara"
                        className="w-full bg-black/40 border border-white/10 rounded-2xl px-5 py-4 outline-none focus:border-primary/50 transition-all placeholder:text-slate-700 font-semibold text-white"
                    />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <DrumPicker label={t.age} options={AGES} value={age} onChange={setAge} />
                    <DrumPicker label={t.country} options={COUNTRIES_DATA.map(c => c.name)} value={country} onChange={setCountry} />
                    <DrumPicker label={t.city} options={availableCities} value={city} onChange={setCity} />
                </div>
            </div>
        </div>
        <button 
            type="submit"
            className="w-full py-5 bg-gradient-to-r from-primary to-secondary text-white rounded-[1.5rem] font-bold text-lg shadow-2xl shadow-primary/30 hover:scale-[1.01] active:scale-[0.98] transition-all mt-2 uppercase tracking-wider"
        >
            {t.saveProfile || 'Save'}
        </button>
      </form>
      <style>{` .no-scrollbar::-webkit-scrollbar { display: none; } .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; } `}</style>
    </div>
  );
};

export default ProfileSetup;
