
import React, { useState } from 'react';
import { Achievement } from '../types';

interface AchievementsModalProps {
  onClose: () => void;
  achievements: Achievement[];
  onClaim: (id: string, xp: number) => void;
}

const AchievementsModal: React.FC<AchievementsModalProps> = ({ onClose, achievements, onClaim }) => {
  const [filter, setFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const filteredAchievements = achievements.filter(a => {
      if (filter === 'unlocked') return a.unlocked;
      if (filter === 'locked') return !a.unlocked;
      return true;
  });

  const totalUnlocked = achievements.filter(a => a.unlocked).length;
  const total = achievements.length;
  const progressPercentage = (totalUnlocked / total) * 100;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-[#1b1c1d] w-full max-w-2xl rounded-3xl border border-white/10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="bg-[#141516] p-6 border-b border-white/5">
           <div className="flex justify-between items-start mb-6">
               <div>
                  <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter mb-1">
                    Galeria de <span className="text-yellow-500">Troféus</span>
                  </h2>
                  <p className="text-xs text-white/60 font-medium">Complete desafios para subir de nível no seu perfil.</p>
               </div>
               <button onClick={onClose} className="bg-white/5 hover:bg-white/10 p-2 rounded-full text-white transition-colors">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
               </button>
           </div>

           {/* Overall Progress */}
           <div className="mb-6">
               <div className="flex justify-between text-[10px] font-bold uppercase text-white/40 mb-2">
                   <span>Progresso Total</span>
                   <span>{totalUnlocked} / {total} Desbloqueados</span>
               </div>
               <div className="h-2 w-full bg-black rounded-full overflow-hidden border border-white/5 relative">
                   <div 
                       className="h-full bg-gradient-to-r from-yellow-600 to-yellow-400 transition-all duration-1000 ease-out"
                       style={{ width: `${progressPercentage}%` }}
                   />
               </div>
           </div>

           {/* Filter Tabs */}
           <div className="flex gap-2">
               {(['all', 'unlocked', 'locked'] as const).map(f => (
                   <button 
                       key={f}
                       onClick={() => setFilter(f)}
                       className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                           filter === f 
                           ? 'bg-white text-black shadow-lg' 
                           : 'bg-white/5 text-white/40 hover:text-white hover:bg-white/10'
                       }`}
                   >
                       {f === 'all' ? 'Todos' : f === 'unlocked' ? 'Desbloqueados' : 'Bloqueados'}
                   </button>
               ))}
           </div>
        </div>

        {/* Content Grid */}
        <div className="p-6 overflow-y-auto no-scrollbar flex-1 bg-[#050505]">
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredAchievements.map(achiev => {
                 const percentage = Math.min(100, (achiev.progress / achiev.total) * 100);
                 const isCompleted = achiev.unlocked;
                 
                 return (
                    <div 
                        key={achiev.id} 
                        className={`relative p-5 rounded-2xl border transition-all duration-300 group flex flex-col justify-between ${
                            isCompleted 
                            ? 'bg-gradient-to-br from-[#2c2d30] to-[#1b1c1d] border-yellow-500/30 hover:border-yellow-500/60 shadow-[0_0_15px_rgba(234,179,8,0.1)]' 
                            : 'bg-[#1b1c1d] border-white/5 opacity-80'
                        }`}
                    >
                        {/* Header Part */}
                        <div className="flex gap-4 mb-4">
                            <div className={`w-14 h-14 rounded-xl flex items-center justify-center shrink-0 shadow-lg transition-transform group-hover:scale-105 ${
                                isCompleted 
                                ? 'bg-gradient-to-br from-yellow-500 to-amber-700 text-white' 
                                : 'bg-white/5 text-white/20'
                            }`}>
                                 {achiev.icon}
                            </div>

                            <div className="flex-1 min-w-0">
                                <h3 className={`text-sm font-black uppercase tracking-wide truncate ${isCompleted ? 'text-white' : 'text-white/50'}`}>
                                    {achiev.title}
                                </h3>
                                <p className="text-[10px] text-white/50 mt-1 leading-tight line-clamp-2">
                                    {achiev.secret && !isCompleted ? "Desbloqueie para revelar o segredo." : achiev.description}
                                </p>
                            </div>
                        </div>

                        {/* Progress Part */}
                        <div className="mb-4">
                            <div className="flex justify-between text-[8px] font-bold uppercase text-white/30 mb-1">
                                <span>{isCompleted ? 'Completo' : 'Em Andamento'}</span>
                                <span>{Math.floor(achiev.progress)} / {achiev.total}</span>
                            </div>
                            <div className="h-1.5 w-full bg-black rounded-full overflow-hidden border border-white/5">
                                <div 
                                    className={`h-full transition-all duration-700 ${isCompleted ? 'bg-yellow-500' : 'bg-white/20'}`}
                                    style={{ width: `${percentage}%` }}
                                />
                            </div>
                        </div>

                        {/* Action Footer */}
                        <div className="mt-auto pt-4 border-t border-white/5 flex justify-between items-center">
                            <div className="flex flex-col">
                                <span className="text-[8px] font-bold text-white/30 uppercase tracking-wider">Recompensa</span>
                                <span className={`text-xs font-black ${isCompleted ? 'text-yellow-500' : 'text-white/20'}`}>+{achiev.xpReward} XP</span>
                            </div>

                            {isCompleted ? (
                                achiev.claimed ? (
                                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-white/40">
                                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
                                        <span className="text-[9px] font-black uppercase tracking-widest">Resgatado</span>
                                    </div>
                                ) : (
                                    <button 
                                        onClick={() => onClaim(achiev.id, achiev.xpReward)}
                                        className="bg-yellow-500 hover:bg-yellow-400 text-black px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest shadow-lg shadow-yellow-500/20 active:scale-95 transition-all animate-pulse"
                                    >
                                        Resgatar XP
                                    </button>
                                )
                            ) : (
                                <div className="px-3 py-1.5 rounded-lg bg-black/40 border border-white/5 text-white/20">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                </div>
                            )}
                        </div>
                    </div>
                 );
              })}
           </div>
           
           {filteredAchievements.length === 0 && (
               <div className="flex flex-col items-center justify-center h-40 opacity-30 text-center">
                   <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="mb-2"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>
                   <p className="text-xs font-bold uppercase tracking-widest">Nenhuma conquista encontrada</p>
               </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default AchievementsModal;
