
import React, { useState, useEffect, useMemo } from 'react';
import { Mission } from '../types';

interface MissionsModalProps {
  onClose: () => void;
  missions: Mission[];
  onClaim: (missionId: string) => void;
  onStart: (missionId: string) => void; 
  onTrack: (missionId: string) => void; 
  lastDepositTime: number; 
  isSubscribed: boolean; 
  onOpenDeposit: () => void; 
  onOpenSubscription: () => void; // Nova prop para redirecionamento correto
}

const MissionIcon = ({ type, completed, locked, accepted }: { type: string, completed: boolean, locked: boolean, accepted: boolean }) => {
    let baseClass = `w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-all duration-300 relative overflow-hidden `;
    
    if (locked) {
        baseClass += 'bg-[#1b1c1d] border border-white/5 text-white/10';
    } else if (completed) {
        baseClass += 'bg-gradient-to-br from-[#28a745] to-[#1e7e34] text-white shadow-[#28a745]/30';
    } else if (accepted) {
        baseClass += 'bg-gradient-to-br from-[#34b1e2] to-[#2096c4] text-white shadow-[#34b1e2]/20';
    } else {
        baseClass += 'bg-[#1b1c1d] border border-white/10 text-white/30';
    }

    const icon = () => {
        switch (type) {
            case 'multiplier_hit':
                return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>;
            case 'total_wager':
                return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="8"/><path d="M12 16V8"/><path d="M16 12H8"/></svg>;
            default: // bets_count
                return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>;
        }
    }

    return (
        <div className={baseClass}>
            {locked && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[1px] z-10">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e51a31" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </div>
            )}
            {icon()}
        </div>
    );
};

const MissionsModal: React.FC<MissionsModalProps> = ({ 
    onClose, 
    missions, 
    onClaim, 
    onStart, 
    onTrack, 
    lastDepositTime, 
    isSubscribed, 
    onOpenDeposit,
    onOpenSubscription // Recebido aqui
}) => {
  const [timeLeft, setTimeLeft] = useState('');
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'free' | 'premium'>('free');

  const hasDepositedRecently = (Date.now() - lastDepositTime) < (7 * 24 * 60 * 60 * 1000);

  useEffect(() => {
    const updateTimer = () => {
        const now = new Date();
        const endOfDay = new Date();
        endOfDay.setHours(23, 59, 59, 999);
        const diff = endOfDay.getTime() - now.getTime();
        
        const h = Math.floor(diff / (1000 * 60 * 60));
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const s = Math.floor((diff % (1000 * 60)) / 1000);
        
        setTimeLeft(`${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, []);

  const filteredMissions = missions.filter(m => activeTab === 'free' ? m.tier !== 'premium' : m.tier === 'premium');
  
  const completedMissions = filteredMissions.filter(m => {
      const isLocked = activeTab === 'free' ? !hasDepositedRecently : !isSubscribed;
      return m.completed && !m.rewardClaimed && !isLocked;
  });
  const canClaimAll = completedMissions.length > 1;

  const handleClaim = (id: string) => {
      setClaimingId(id);
      setTimeout(() => {
          onClaim(id);
          setClaimingId(null);
      }, 600);
  };

  const handleClaimAll = () => {
      setClaimingId('all');
      setTimeout(() => {
          completedMissions.forEach(m => onClaim(m.id));
          setClaimingId(null);
      }, 800);
  };

  const handleStart = (id: string) => {
      setClaimingId(id); 
      setTimeout(() => {
          onStart(id);
          setClaimingId(null);
      }, 600);
  }

  const sortedMissions = useMemo(() => {
      return [...filteredMissions].sort((a, b) => {
          if (a.completed === b.completed) return 0;
          return a.completed ? -1 : 1;
      });
  }, [filteredMissions]);

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200 font-sans">
      <div className="bg-[#09090b] w-full max-w-2xl rounded-[2rem] border border-white/10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden relative">
        
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-b from-[#e51a31]/10 to-transparent pointer-events-none" />
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-[#e51a31]/20 blur-[60px] pointer-events-none" />

        <div className="p-6 md:p-8 pb-0 relative z-10">
            <div className="flex justify-between items-start mb-6">
                <div>
                    <div className="flex items-center gap-2 mb-1">
                        <div className="w-2 h-2 rounded-full bg-[#28a745] animate-pulse shadow-[0_0_8px_#28a745]" />
                        <span className="text-[10px] font-bold text-[#28a745] uppercase tracking-widest">Sistema Operacional</span>
                    </div>
                    <h2 className="text-3xl font-black text-white italic uppercase tracking-tighter">
                        Centro de <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#e51a31] to-[#ff4d61]">Missões</span>
                    </h2>
                </div>
                <button onClick={onClose} className="bg-white/5 hover:bg-white/10 p-2.5 rounded-xl text-white/50 hover:text-white transition-colors border border-white/5">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
            </div>

            <div className="flex gap-2 mb-6">
                <button 
                    onClick={() => setActiveTab('free')}
                    className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all relative overflow-hidden ${
                        activeTab === 'free' ? 'bg-white text-black shadow-lg' : 'bg-white/5 text-white/40 hover:text-white'
                    }`}
                >
                    Missões Diárias
                </button>
                <button 
                    onClick={() => setActiveTab('premium')}
                    className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all relative overflow-hidden ${
                        activeTab === 'premium' ? 'bg-gradient-to-r from-[#e51a31] to-[#8b0010] text-white shadow-lg' : 'bg-white/5 text-white/40 hover:text-white'
                    }`}
                >
                    <div className="flex items-center justify-center gap-2">
                        {activeTab !== 'premium' && <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}
                        Missões Elite
                    </div>
                </button>
            </div>

            <div className="flex flex-col md:flex-row gap-4 bg-[#141516] p-4 rounded-2xl border border-white/5 shadow-inner mb-4">
                <div className="flex-1 flex items-center justify-between md:justify-start gap-4 border-b md:border-b-0 md:border-r border-white/5 pb-3 md:pb-0 md:pr-4">
                    <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">Reset Diário</span>
                        <div className="text-xl font-mono font-black text-white tabular-nums tracking-widest">{timeLeft}</div>
                    </div>
                    <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-white/20">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                    </div>
                </div>
                
                <div className="flex-1 flex items-center justify-between gap-4">
                    <div className="flex flex-col w-full">
                        <div className="flex justify-between items-end mb-1.5">
                            <span className="text-[9px] font-bold text-white/40 uppercase tracking-widest">Prontidão</span>
                            <span className="text-[10px] font-black text-white">{completedMissions.length} <span className="text-white/40">/ {filteredMissions.length}</span></span>
                        </div>
                        <div className="h-2 w-full bg-black rounded-full overflow-hidden border border-white/5">
                            <div 
                                className="h-full bg-gradient-to-r from-[#e51a31] to-[#ff4d61] transition-all duration-1000 ease-out"
                                style={{ width: `${(completedMissions.length / Math.max(1, filteredMissions.length)) * 100}%` }}
                            />
                        </div>
                    </div>
                    {canClaimAll && (
                        <button 
                            onClick={handleClaimAll}
                            className="bg-[#28a745] hover:bg-[#218838] text-white px-4 py-2 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg active:scale-95 transition-all whitespace-nowrap animate-pulse"
                        >
                            {claimingId === 'all' ? 'Resgatando...' : 'Resgatar Tudo'}
                        </button>
                    )}
                </div>
            </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar p-6 md:p-8 pt-0 space-y-4">
            
            {activeTab === 'free' && !hasDepositedRecently && (
                <div className="bg-[#e51a31]/10 border border-[#e51a31]/30 p-4 rounded-2xl flex items-center gap-4 mb-4">
                    <div className="w-10 h-10 bg-[#e51a31]/20 rounded-full flex items-center justify-center text-[#e51a31] shrink-0">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    </div>
                    <div className="flex-1">
                        <h4 className="text-sm font-bold text-white">Missões Bloqueadas</h4>
                        <p className="text-[10px] text-white/60 leading-tight mt-1">Para acessar as missões gratuitas, é necessário ter feito pelo menos 1 depósito nos últimos 7 dias.</p>
                    </div>
                    <button 
                        onClick={onOpenDeposit}
                        className="bg-[#e51a31] hover:bg-[#ff1f3a] text-white px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all whitespace-nowrap"
                    >
                        Depositar
                    </button>
                </div>
            )}

            {activeTab === 'premium' && !isSubscribed && (
                <div className="bg-[#913ef2]/10 border border-[#913ef2]/30 p-4 rounded-2xl flex items-center gap-4 mb-4">
                    <div className="w-10 h-10 bg-[#913ef2]/20 rounded-full flex items-center justify-center text-[#913ef2] shrink-0">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
                    </div>
                    <div className="flex-1">
                        <h4 className="text-sm font-bold text-white">Acesso Elite Exclusivo</h4>
                        <p className="text-[10px] text-white/60 leading-tight mt-1">Missões com recompensas dobradas disponíveis apenas para assinantes do Clube Elite.</p>
                    </div>
                </div>
            )}

            {sortedMissions.map((mission, index) => {
                const progress = Math.min(100, (mission.current / mission.target) * 100);
                const isClaiming = claimingId === mission.id;
                
                const isLocked = activeTab === 'free' ? !hasDepositedRecently : !isSubscribed;

                // Lógica de CTA: Separar Free (Depósito) de Premium (Assinatura)
                const handleLockedAction = () => {
                    if (activeTab === 'premium' && !isSubscribed) {
                        onOpenSubscription(); // Abre a tela de venda Elite
                    } else {
                        onOpenDeposit(); // Abre a carteira/depósito
                    }
                };

                return (
                    <div 
                        key={mission.id} 
                        className={`relative group bg-[#141516] border transition-all duration-300 rounded-2xl overflow-hidden p-1 ${
                            isLocked ? 'opacity-90 border-white/5' : 
                            mission.completed 
                            ? 'border-[#28a745]/30 shadow-[0_0_20px_rgba(40,167,69,0.1)]' 
                            : 'border-white/5 hover:bg-[#1a1b1d]'
                        }`}
                        style={{ animationDelay: `${index * 50}ms` }}
                    >
                        {mission.completed && !isLocked && (
                            <div className="absolute inset-0 bg-gradient-to-r from-[#28a745]/10 to-transparent opacity-50 pointer-events-none" />
                        )}

                        <div className="relative flex flex-col md:flex-row items-center gap-4 p-4 rounded-xl bg-[#09090b]/50">
                            
                            <MissionIcon type={mission.type} completed={mission.completed} locked={isLocked} accepted={mission.accepted} />

                            <div className="flex-1 w-full text-center md:text-left">
                                <div className="flex flex-col md:flex-row md:items-center gap-2 mb-1">
                                    <h3 className={`text-sm font-black uppercase tracking-tight ${mission.completed && !isLocked ? 'text-white' : 'text-white/80'}`}>
                                        {mission.title}
                                    </h3>
                                    {mission.tier === 'premium' && (
                                        <span className="bg-[#913ef2] text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded">Elite</span>
                                    )}
                                    {mission.entryCost && mission.entryCost > 0 && (
                                        <span className="bg-[#d97d1b] text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded">Pago</span>
                                    )}
                                    {mission.completed && !isLocked && (
                                        <span className="hidden md:inline-block bg-[#28a745] text-black text-[8px] font-black uppercase px-1.5 py-0.5 rounded">
                                            Concluído
                                        </span>
                                    )}
                                    {!mission.accepted && !isLocked && (
                                        <span className="bg-white/10 text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded">Disponível</span>
                                    )}
                                </div>
                                <p className="text-[10px] text-white/40 font-medium mb-1.5">{mission.description}</p>
                                
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {mission.minMultiplier && mission.minMultiplier > 0 && (
                                        <span className="text-[8px] font-bold text-white/30 bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                                            Min Multi: {mission.minMultiplier.toFixed(2)}x
                                        </span>
                                    )}
                                    {mission.entryCost && mission.entryCost > 0 && (
                                        <span className="text-[8px] font-bold text-[#d97d1b] bg-[#d97d1b]/10 px-1.5 py-0.5 rounded border border-[#d97d1b]/20">
                                            Entrada: R$ {mission.entryCost}
                                        </span>
                                    )}
                                </div>

                                {mission.accepted && (
                                    <div className="w-full max-w-sm mx-auto md:mx-0">
                                        <div className="flex justify-between text-[8px] font-bold uppercase text-white/30 mb-1">
                                            <span>Progresso</span>
                                            <span className={mission.completed && !isLocked ? 'text-[#28a745]' : ''}>
                                                {Math.floor(mission.current)} / {mission.target}
                                            </span>
                                        </div>
                                        <div className="h-1.5 w-full bg-black rounded-full overflow-hidden border border-white/5">
                                            <div 
                                                className={`h-full transition-all duration-700 ease-out ${mission.completed ? 'bg-[#28a745]' : 'bg-[#e51a31]'}`}
                                                style={{ width: `${progress}%` }}
                                            />
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-row md:flex-col items-center justify-between w-full md:w-auto gap-4 md:gap-2 mt-2 md:mt-0 border-t md:border-t-0 border-white/5 pt-3 md:pt-0">
                                <div className="flex items-center gap-1.5 opacity-90">
                                    {mission.rewardBalance > 0 && (
                                        <div className={`flex flex-col items-center justify-center w-10 h-10 rounded-xl border ${isLocked ? 'bg-white/5 border-white/10' : 'bg-[#28a745]/10 border-[#28a745]/20'}`}>
                                            <span className={`text-[8px] font-black leading-none ${isLocked ? 'text-white/20' : 'text-[#28a745]'}`}>R$</span>
                                            <span className={`text-[8px] font-black leading-none mt-0.5 ${isLocked ? 'text-white/20' : 'text-white'}`}>{mission.rewardBalance}</span>
                                        </div>
                                    )}
                                    {mission.rewardFlights > 0 && (
                                        <div className={`flex flex-col items-center justify-center w-10 h-10 rounded-xl border ${isLocked ? 'bg-white/5 border-white/10' : 'bg-[#913ef2]/10 border-[#913ef2]/20'}`}>
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={`${isLocked ? 'text-white/20' : 'text-[#913ef2]'} mb-0.5`}><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                                            <span className={`text-[8px] font-black leading-none ${isLocked ? 'text-white/20' : 'text-white'}`}>{mission.rewardFlights}</span>
                                        </div>
                                    )}
                                    {mission.rewardXP > 0 && (
                                        <div className={`flex flex-col items-center justify-center w-10 h-10 rounded-xl border ${isLocked ? 'bg-white/5 border-white/10' : 'bg-yellow-500/10 border-yellow-500/20'}`}>
                                            <span className={`text-[8px] font-black leading-none ${isLocked ? 'text-white/20' : 'text-yellow-500'}`}>XP</span>
                                            <span className={`text-[8px] font-black leading-none mt-0.5 ${isLocked ? 'text-white/20' : 'text-white'}`}>{mission.rewardXP}</span>
                                        </div>
                                    )}
                                </div>

                                {isLocked ? (
                                    <button 
                                        onClick={handleLockedAction}
                                        className={`w-full md:w-auto px-6 py-3 md:py-2 rounded-xl font-black uppercase text-[10px] tracking-widest border border-white/5 flex items-center justify-center gap-2 transition-all ${
                                            activeTab === 'premium' 
                                            ? 'bg-[#e51a31] hover:bg-[#ff1f3a] text-white shadow-lg active:scale-95' 
                                            : 'bg-white/5 text-white/20 cursor-not-allowed'
                                        }`}
                                    >
                                        {activeTab === 'premium' ? (
                                            <>
                                                VIRAR ELITE
                                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M12 5v14M5 12h14"/></svg>
                                            </>
                                        ) : (
                                            <>
                                                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                                Bloqueado
                                            </>
                                        )}
                                    </button>
                                ) : !mission.accepted ? (
                                    <button 
                                        onClick={() => handleStart(mission.id)}
                                        disabled={isClaiming}
                                        className="w-full md:w-auto bg-[#34b1e2] hover:bg-[#2096c4] text-white px-6 py-3 md:py-2 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-[0_0_15px_rgba(52,177,226,0.4)] active:scale-95 transition-all flex items-center justify-center gap-2"
                                    >
                                        {isClaiming ? 'Entrando...' : mission.entryCost ? `Pagar R$ ${mission.entryCost}` : 'Participar'}
                                    </button>
                                ) : mission.completed ? (
                                    <button 
                                        onClick={() => handleClaim(mission.id)}
                                        disabled={isClaiming}
                                        className="w-full md:w-auto bg-[#28a745] hover:bg-[#218838] text-white px-6 py-3 md:py-2 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-[0_0_15px_rgba(40,167,69,0.4)] active:scale-95 transition-all flex items-center justify-center gap-2"
                                    >
                                        {isClaiming ? (
                                            <div className="w-3 h-3 border-2 border-white/50 border-t-white rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                RESGATAR
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><polyline points="20 6 9 17 4 12"/></svg>
                                            </>
                                        )}
                                    </button>
                                ) : (
                                    <button 
                                        onClick={() => onTrack(mission.id)}
                                        className="w-full md:w-auto bg-[#1b1c1d] border border-white/10 hover:bg-white/5 text-white px-6 py-3 md:py-2 rounded-xl font-black uppercase text-[10px] tracking-widest transition-all flex items-center justify-center gap-2"
                                    >
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
                                        Fixar no Jogo
                                    </button>
                                )}
                            </div>

                        </div>
                    </div>
                );
            })}
            
            {sortedMissions.length === 0 && (
                <div className="flex flex-col items-center justify-center h-40 text-white/20">
                    <span className="text-xs font-bold uppercase tracking-widest">Nenhuma missão disponível</span>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default MissionsModal;
