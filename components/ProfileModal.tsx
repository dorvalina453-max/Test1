
import React, { useState, useRef } from 'react';
import { UserStats, Transaction, UserProfile } from '../types';

interface ProfileModalProps {
  onClose: () => void;
  balance: number;
  stats: UserStats;
  transactions: Transaction[];
  username: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  userAvatar: string; 
  onUpdateAvatar: (newUrl: string) => void;
  profile: UserProfile;
  onUpdateProfile: (newProfile: Partial<UserProfile>) => void;
  onClaimLevelReward: (level: number) => void;
  isSubscribed: boolean; // Novo prop
  onOpenSubscription: () => void; // Novo handler
}

const StatCard = ({ label, value, color = "text-white" }: any) => (
  <div className="bg-black/30 rounded-xl p-3 border border-white/5 flex flex-col items-center justify-center text-center">
    <span className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">{label}</span>
    <span className={`text-lg font-black italic ${color}`}>{value}</span>
  </div>
);

// --- CINEMATIC BADGES (SVG COMPONENTS) ---
const RankBadge = ({ rank, className = "w-20 h-20" }: { rank: string, className?: string }) => {
    // Cores e Gradientes baseados no Rank
    const getColors = () => {
        switch(rank) {
            case 'Iniciante': return { main: '#7a7a7a', sec: '#3d3d3d', glow: '#a3a3a3' }; // Cinza
            case 'Aspirante': return { main: '#28a745', sec: '#1e7e34', glow: '#4cd964' }; // Verde
            case 'Piloto': return { main: '#34b1e2', sec: '#2096c4', glow: '#75dfff' }; // Azul
            case 'Comandante': return { main: '#d97d1b', sec: '#b66614', glow: '#ffb347' }; // Laranja
            case 'Ás': return { main: '#e51a31', sec: '#8b0010', glow: '#ff4d61' }; // Vermelho
            case 'Lenda': return { main: '#913ef2', sec: '#5b0ca8', glow: '#d49eff' }; // Roxo
            case 'Mito': return { main: '#c111d7', sec: '#800091', glow: '#f062ff' }; // Rosa
            default: return { main: '#ffd700', sec: '#b8860b', glow: '#ffff00' }; // Ouro
        }
    };
    const c = getColors();

    return (
        <svg viewBox="0 0 100 100" className={`${className} drop-shadow-lg`}>
            <defs>
                <linearGradient id={`grad-${rank}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor={c.glow} />
                    <stop offset="50%" stopColor={c.main} />
                    <stop offset="100%" stopColor={c.sec} />
                </linearGradient>
                <filter id="glow">
                    <feGaussianBlur stdDeviation="2.5" result="coloredBlur"/>
                    <feMerge>
                        <feMergeNode in="coloredBlur"/>
                        <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                </filter>
            </defs>
            {/* Shape Base */}
            <path d="M50 5 L90 25 L90 60 C90 80 50 95 50 95 C50 95 10 80 10 60 L10 25 L50 5 Z" 
                  fill={`url(#grad-${rank})`} stroke="white" strokeWidth="2" strokeOpacity="0.5" />
            
            {/* Inner Detail */}
            <path d="M50 15 L80 30 L80 55 C80 70 50 85 50 85 C50 85 20 70 20 55 L20 30 L50 15 Z" 
                  fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />

            {/* Wing Icon Center */}
            <g transform="translate(25, 35) scale(0.5)">
               <path d="M50 0 L100 20 L50 40 L0 20 Z" fill="white" opacity="0.9" filter="url(#glow)" />
               <path d="M50 40 L100 60 L50 100 L0 60 Z" fill="white" opacity="0.6" />
            </g>
        </svg>
    );
};

const getRankInfo = (level: number) => {
    if(level < 10) return { name: "Iniciante", color: "bg-gray-500", text: "text-gray-200" };
    if(level < 50) return { name: "Aspirante", color: "bg-[#28a745]", text: "text-[#28a745]" };
    if(level < 100) return { name: "Piloto", color: "bg-[#34b1e2]", text: "text-[#34b1e2]" };
    if(level < 200) return { name: "Comandante", color: "bg-[#d97d1b]", text: "text-[#d97d1b]" };
    if(level < 400) return { name: "Ás", color: "bg-[#e51a31]", text: "text-[#e51a31]" };
    if(level < 600) return { name: "Lenda", color: "bg-[#913ef2]", text: "text-[#913ef2]" };
    if(level < 800) return { name: "Mito", color: "bg-[#c111d7]", text: "text-[#c111d7]" };
    return { name: "Divindade", color: "bg-gradient-to-r from-yellow-400 to-yellow-600", text: "text-yellow-400" };
};

const getFlightsForLevel = (lvl: number) => {
    if (lvl <= 100) return 5 + (lvl * 2);
    return 205 + ((lvl - 100) * 5);
};

const ProfileModal: React.FC<ProfileModalProps> = ({ 
  onClose, 
  balance, 
  stats, 
  transactions,
  username,
  level,
  xp,
  nextLevelXp,
  userAvatar,
  onUpdateAvatar,
  profile,
  onUpdateProfile,
  onClaimLevelReward,
  isSubscribed,
  onOpenSubscription
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'my_data' | 'levels' | 'history'>('overview');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State for My Data
  const [formData, setFormData] = useState(profile);
  const [pinInput, setPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [isPinSet, setIsPinSet] = useState(!!profile.withdrawalPin);

  // --- LÓGICA DE BARRA DE XP RELATIVA ---
  const xpStep = 1000;
  const prevLevelThreshold = (level - 1) * xpStep;
  const currentLevelProgress = xp - prevLevelThreshold;
  const xpPercentage = Math.min(100, (currentLevelProgress / xpStep) * 100);

  const rank = getRankInfo(level);
  const levelTable = Array.from({length: 990}, (_, i) => i + 1);

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
    });
  };

  const handleAvatarClick = () => {
      fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          if (file.size > 2 * 1024 * 1024) { 
              alert("A imagem deve ter no máximo 2MB.");
              return;
          }
          const reader = new FileReader();
          reader.onload = (event) => {
              if (event.target?.result) {
                  onUpdateAvatar(event.target.result as string);
              }
          };
          reader.readAsDataURL(file);
      }
  };

  const handleSaveData = () => {
      if(!formData.fullName || !formData.cpf || !formData.phone) {
          alert("Preencha todos os campos obrigatórios.");
          return;
      }
      onUpdateProfile(formData);
  };

  const handleSetPin = () => {
      if (pinInput.length !== 6 || isNaN(Number(pinInput))) {
          alert("A senha deve ter exatamente 6 números.");
          return;
      }
      if (pinInput !== confirmPinInput) {
          alert("As senhas não coincidem.");
          return;
      }
      onUpdateProfile({ withdrawalPin: pinInput });
      setIsPinSet(true);
      alert("Senha de saque definida com sucesso! Guarde-a bem.");
  };

  // Função para abrir o modal de assinatura Elite
  const handleOpenSubscription = () => {
      onClose();
      onOpenSubscription();
  };

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-[#1b1c1d] w-full max-w-lg rounded-3xl border border-white/10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header Profile */}
        <div className="relative bg-gradient-to-b from-[#2c2d30] to-[#1b1c1d] p-6 pb-8 border-b border-white/5">
          <button onClick={onClose} className="absolute top-4 right-4 p-2 text-white/40 hover:text-white transition-colors">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          </button>
          
          <div className="flex items-center gap-5">
            <div className="relative group cursor-pointer" onClick={handleAvatarClick}>
                <div className={`w-20 h-20 rounded-full p-1 shadow-[0_0_20px_rgba(0,0,0,0.4)] relative overflow-hidden ${isSubscribed ? 'bg-gradient-to-r from-yellow-400 to-yellow-600 shadow-yellow-500/20' : 'bg-[#e51a31]'}`}>
                   <img src={userAvatar} alt="Avatar" className="w-full h-full rounded-full bg-black object-cover" />
                   <div className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                       <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                   </div>
                </div>
                {/* Badge Visual da Patente */}
                <div className={`absolute -bottom-2 -right-2 px-2 py-1 rounded-md text-[8px] font-black uppercase tracking-wider text-white shadow-lg border border-white/20 ${rank.color}`}>
                    {rank.name}
                </div>
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
            </div>
            
            <div className="flex flex-col">
              <div className="flex gap-2 mb-1">
                  <span className="bg-white/10 text-white/80 text-[9px] font-bold px-2 py-0.5 rounded-md w-fit border border-white/10 flex items-center gap-2">
                    NÍVEL {level}
                    <span className="w-1 h-1 rounded-full bg-white/50"></span>
                    <span className={rank.text}>{rank.name.toUpperCase()}</span>
                  </span>
                  {/* ELITE BADGE */}
                  {isSubscribed && (
                      <span className="bg-gradient-to-r from-yellow-500 to-amber-700 text-black text-[9px] font-black px-2 py-0.5 rounded-md w-fit shadow-lg animate-pulse">
                          ELITE MEMBER
                      </span>
                  )}
              </div>
              <h2 className="text-2xl font-black text-white italic tracking-tight">{username}</h2>
              <div className="flex gap-4 mt-1">
                  <span className="text-xs text-white/40 font-mono">ID: {849302 + level}-BR</span>
                  <span className="text-xs font-bold text-[#e51a31]">Voos Grátis: {stats.freeFlights}</span>
              </div>
            </div>
          </div>

          {/* XP Bar */}
          <div className="mt-6">
            <div className="flex justify-between text-[10px] font-bold uppercase text-white/50 mb-1.5">
               <span>XP: {currentLevelProgress} / {xpStep}</span>
               <span>{Math.floor(xpPercentage)}%</span>
            </div>
            <div className="h-2 w-full bg-black rounded-full overflow-hidden border border-white/5 relative">
                <div 
                  className="h-full bg-gradient-to-r from-[#e51a31] to-[#ff4d61] transition-all duration-500" 
                  style={{ width: `${xpPercentage}%` }}
                />
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-white/5 bg-[#141516] overflow-x-auto no-scrollbar">
            {(['overview', 'my_data', 'levels', 'history'] as const).map(tab => (
                <button 
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`flex-1 py-4 px-4 text-[10px] font-black uppercase tracking-widest transition-all relative whitespace-nowrap ${
                      activeTab === tab ? 'text-white bg-white/5' : 'text-white/30 hover:text-white/60'
                  }`}
                >
                    {tab === 'overview' ? 'Visão Geral' : tab === 'my_data' ? 'Meus Dados' : tab === 'levels' ? 'Níveis & Prêmios' : 'Transações'}
                    {activeTab === tab && <div className="absolute bottom-0 left-0 w-full h-0.5 bg-[#e51a31]" />}
                </button>
            ))}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto no-scrollbar flex-1 bg-[#141516]">
            {activeTab === 'overview' && (
                <div className="space-y-6">
                    {!isSubscribed && (
                        <div className="bg-gradient-to-r from-[#e51a31] to-[#b91527] border border-[#e51a31]/50 p-5 rounded-2xl flex justify-between items-center shadow-[0_0_20px_rgba(229,26,49,0.2)]">
                            <div>
                                <h4 className="text-white font-black uppercase text-sm mb-1 italic">Torne-se Elite</h4>
                                <p className="text-[10px] text-white/80 font-medium">Desbloqueie IA, Gestão e Insígnia.</p>
                            </div>
                            <button 
                                onClick={handleOpenSubscription}
                                className="bg-white text-[#e51a31] px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg hover:bg-gray-100 transition-all active:scale-95"
                            >
                                Assinar
                            </button>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-3">
                        <StatCard label="Saldo Atual" value={`R$ ${balance.toFixed(2)}`} color="text-[#28a745]" />
                        <StatCard label="Voos Disponíveis" value={stats.freeFlights} color="text-[#34b1e2]" />
                        <StatCard label="Maior Multiplicador" value={`${stats.maxMult.toFixed(2)}x`} color="text-[#d97d1b]" />
                        <StatCard label="Partidas Jogadas" value={stats.totalRounds} />
                    </div>
                    
                    <div>
                        <h4 className="text-xs font-black text-white uppercase tracking-widest mb-3 border-l-2 border-[#e51a31] pl-2">Sua Patente</h4>
                        <div className="bg-black/20 p-4 rounded-xl border border-white/5 flex items-center justify-between">
                             <div className="flex flex-col gap-1">
                                 <span className="text-[10px] font-bold text-white/40 uppercase">Patente Atual</span>
                                 <span className={`text-xl font-black italic ${rank.text}`}>{rank.name}</span>
                                 <span className="text-[9px] text-white/30 mt-1 max-w-[150px]">Continue jogando para alcançar novos níveis.</span>
                             </div>
                             {/* Badge Renderizado */}
                             <div className="relative group">
                                <div className="absolute inset-0 bg-[#e51a31] blur-2xl opacity-20 rounded-full"></div>
                                <RankBadge rank={rank.name} className="w-24 h-24 relative z-10" />
                             </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ... Other Tabs Content (remains same) ... */}
            {activeTab === 'my_data' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-right-2">
                    
                    {/* Informações Pessoais */}
                    <div className="space-y-4">
                        <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-white/10 pb-2">Informações Pessoais</h4>
                        
                        <div>
                            <label className="text-[10px] font-bold text-white/40 uppercase block mb-1">Nome Completo (Titular)</label>
                            <input 
                                type="text" 
                                value={formData.fullName} 
                                onChange={e => setFormData({...formData, fullName: e.target.value})}
                                disabled={!!profile.fullName}
                                placeholder="Seu nome completo"
                                className={`w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#e51a31] outline-none ${profile.fullName ? 'opacity-50 cursor-not-allowed' : ''}`}
                            />
                            {!profile.fullName && <p className="text-[9px] text-[#d97d1b] mt-1">* Atenção: Não será possível alterar depois.</p>}
                        </div>

                        <div>
                            <label className="text-[10px] font-bold text-white/40 uppercase block mb-1">CPF (Apenas números)</label>
                            <input 
                                type="text" 
                                value={formData.cpf} 
                                onChange={e => setFormData({...formData, cpf: e.target.value.replace(/\D/g,'')})}
                                disabled={!!profile.cpf}
                                placeholder="000.000.000-00"
                                className={`w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#e51a31] outline-none ${profile.cpf ? 'opacity-50 cursor-not-allowed' : ''}`}
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="text-[10px] font-bold text-white/40 uppercase block mb-1">Celular</label>
                                <input 
                                    type="text" 
                                    value={formData.phone} 
                                    onChange={e => setFormData({...formData, phone: e.target.value})}
                                    placeholder="(00) 00000-0000"
                                    className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#e51a31] outline-none"
                                />
                            </div>
                            <div>
                                <label className="text-[10px] font-bold text-white/40 uppercase block mb-1">E-mail</label>
                                <input 
                                    type="email" 
                                    value={formData.email} 
                                    onChange={e => setFormData({...formData, email: e.target.value})}
                                    className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-[#e51a31] outline-none"
                                />
                            </div>
                        </div>

                        <button 
                            onClick={handleSaveData}
                            className="w-full bg-[#e51a31] hover:bg-[#ff1f3a] py-3 rounded-xl font-black uppercase text-xs tracking-widest text-white shadow-lg active:scale-95 transition-all"
                        >
                            Salvar Dados
                        </button>
                    </div>

                    {/* Senha de Saque */}
                    <div className="space-y-4 pt-4 border-t border-white/10">
                        <h4 className="text-xs font-black text-white uppercase tracking-widest border-b border-white/10 pb-2">Segurança de Saque</h4>
                        
                        {isPinSet ? (
                            <div className="bg-[#28a745]/10 border border-[#28a745]/30 p-4 rounded-xl flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-[#28a745]/20 flex items-center justify-center text-[#28a745]">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
                                </div>
                                <div>
                                    <h5 className="text-sm font-bold text-white">Senha Definida</h5>
                                    <p className="text-[10px] text-white/50">Sua senha de saque de 6 dígitos está ativa e segura.</p>
                                </div>
                            </div>
                        ) : (
                            <div className="bg-black/20 p-4 rounded-xl border border-white/5 space-y-3">
                                <p className="text-[10px] text-white/60 mb-2">Defina uma senha numérica de 6 dígitos. <span className="text-[#e51a31] font-bold">Esta senha não poderá ser alterada por você.</span></p>
                                <div className="grid grid-cols-2 gap-3">
                                    <input 
                                        type="password" 
                                        placeholder="Senha (6 dígitos)" 
                                        maxLength={6}
                                        value={pinInput}
                                        onChange={e => setPinInput(e.target.value.replace(/\D/g,''))}
                                        className="bg-[#1b1c1d] border border-white/10 rounded-lg p-3 text-sm text-white text-center tracking-widest outline-none focus:border-[#e51a31]"
                                    />
                                    <input 
                                        type="password" 
                                        placeholder="Confirmar Senha" 
                                        maxLength={6}
                                        value={confirmPinInput}
                                        onChange={e => setConfirmPinInput(e.target.value.replace(/\D/g,''))}
                                        className="bg-[#1b1c1d] border border-white/10 rounded-lg p-3 text-sm text-white text-center tracking-widest outline-none focus:border-[#e51a31]"
                                    />
                                </div>
                                <button 
                                    onClick={handleSetPin}
                                    className="w-full bg-white/10 hover:bg-white/20 text-white py-2 rounded-lg font-bold text-xs uppercase tracking-widest transition-colors"
                                >
                                    Definir Senha Permanente
                                </button>
                            </div>
                        )}
                    </div>

                </div>
            )}

            {activeTab === 'levels' && (
                <div className="flex flex-col h-full">
                    <div className="bg-[#e51a31]/10 border border-[#e51a31]/20 p-4 rounded-xl mb-4 text-center">
                        <h4 className="text-white font-black uppercase italic mb-1">Talão de Recompensas</h4>
                        <p className="text-[10px] text-white/60">Suba de nível jogando para desbloquear voos grátis. Você precisa coletar suas recompensas manualmente.</p>
                    </div>

                    <div className="flex-1 overflow-y-auto rounded-xl border border-white/5 bg-black/20 relative">
                        {/* Table Header */}
                        <div className="sticky top-0 z-10 grid grid-cols-3 bg-[#1b1c1d] border-b border-white/10 px-4 py-3 text-[9px] font-black uppercase text-white/40 tracking-widest text-center shadow-md">
                            <div className="text-left">Nível</div>
                            <div>Patente</div>
                            <div className="text-right">Recompensa</div>
                        </div>
                        
                        {/* Table Rows */}
                        <div className="divide-y divide-white/5">
                            {levelTable.map((lvl) => {
                                const info = getRankInfo(lvl);
                                const reward = getFlightsForLevel(lvl);
                                const isCurrent = lvl === level;
                                const isUnlocked = lvl <= level;
                                const isClaimed = lvl <= stats.lastClaimedLevel;

                                return (
                                    <div 
                                        key={lvl} 
                                        id={isCurrent ? 'current-level' : undefined}
                                        className={`grid grid-cols-3 px-4 py-3 text-xs items-center transition-colors ${
                                            isCurrent ? 'bg-[#e51a31]/10' : 'hover:bg-white/5'
                                        }`}
                                    >
                                        <div className="flex items-center gap-2 font-bold text-white text-left">
                                            <span className={`w-6 text-center ${isCurrent ? 'text-[#e51a31]' : 'text-white/50'}`}>#{lvl}</span>
                                            {isCurrent && <span className="bg-[#e51a31] text-[7px] text-white px-1.5 rounded uppercase">Atual</span>}
                                        </div>
                                        <div className="text-center font-bold">
                                            <span className={`${info.text}`}>{info.name}</span>
                                        </div>
                                        <div className="text-right font-black flex items-center justify-end">
                                            {isUnlocked ? (
                                                isClaimed ? (
                                                    <span className="text-white/30 text-[9px] uppercase font-bold px-2 py-1 bg-white/5 rounded">Coletado</span>
                                                ) : (
                                                    <button 
                                                        onClick={() => onClaimLevelReward(lvl)}
                                                        className="bg-[#28a745] hover:bg-[#218838] text-white text-[9px] uppercase font-bold px-3 py-1.5 rounded shadow-lg animate-pulse active:scale-95 transition-all"
                                                    >
                                                        Coletar +{reward}
                                                    </button>
                                                )
                                            ) : (
                                                <span className="text-white/20 flex items-center gap-1">
                                                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                                    +{reward} Voos
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            )}

            {activeTab === 'history' && (
                <div className="space-y-2">
                    {transactions.length === 0 ? (
                        <div className="text-center py-10 text-white/20 text-xs font-bold uppercase tracking-widest">
                            Nenhuma transação recente
                        </div>
                    ) : (
                        transactions.slice().reverse().map((t) => (
                            <div key={t.id} className="flex items-center justify-between p-3 rounded-xl bg-black/20 border border-white/5">
                                <div className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                                        t.type === 'deposit' ? 'bg-[#28a745]/10 text-[#28a745]' : 
                                        t.type === 'cashout' ? 'bg-[#d97d1b]/10 text-[#d97d1b]' :
                                        t.type === 'reward' ? 'bg-[#34b1e2]/10 text-[#34b1e2]' :
                                        'bg-[#e51a31]/10 text-[#e51a31]'
                                    }`}>
                                        {t.type === 'deposit' ? (
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
                                        ) : t.type === 'cashout' ? (
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M7 13l5 5 5-5M12 6v12"/></svg>
                                        ) : t.type === 'reward' ? (
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>
                                        ) : (
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                                        )}
                                    </div>
                                    <div className="flex flex-col">
                                        <span className="text-xs font-bold text-white">{t.description}</span>
                                        <span className="text-[9px] text-white/40">{formatDate(t.date)}</span>
                                    </div>
                                </div>
                                <span className={`text-sm font-black italic ${
                                    t.type === 'deposit' || t.type === 'cashout' || t.type === 'reward' ? 'text-[#28a745]' : 'text-[#e51a31]'
                                }`}>
                                    {t.type === 'bet' ? '-' : '+'} R$ {t.amount.toFixed(2)}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            )}

        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
