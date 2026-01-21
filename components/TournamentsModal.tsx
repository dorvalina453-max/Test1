
import React from 'react';
import { GameEvent } from '../types';

interface TournamentsModalProps {
  onClose: () => void;
  tournaments: GameEvent[];
}

const TournamentsModal: React.FC<TournamentsModalProps> = ({ onClose, tournaments }) => {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-[#1b1c1d] w-full max-w-lg rounded-3xl border border-white/10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="bg-[#141516] p-6 border-b border-white/5 flex items-center justify-between">
           <div>
              <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter mb-1">
                Torneios <span className="text-[#e51a31]">Oficiais</span>
              </h2>
              <p className="text-xs text-white/60 font-medium">Competições de alto nível valendo prêmios em dinheiro.</p>
           </div>
           <button onClick={onClose} className="bg-white/5 hover:bg-white/10 p-2 rounded-full text-white transition-colors">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
           </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto no-scrollbar flex-1 bg-[#050505]">
           <div className="space-y-4">
              {tournaments.map(tournament => (
                  <div key={tournament.id} className="relative rounded-2xl overflow-hidden group border border-white/10 hover:border-[#e51a31]/50 transition-all">
                      {/* Background Gradient */}
                      <div className={`absolute inset-0 bg-gradient-to-r ${tournament.bannerGradient} opacity-20 group-hover:opacity-30 transition-opacity`} />
                      
                      <div className="relative p-5">
                          <div className="flex justify-between items-start mb-4">
                              <div className="flex flex-col gap-1">
                                  {tournament.status === 'live' && (
                                      <span className="bg-[#e51a31] text-white text-[8px] font-black uppercase px-2 py-0.5 rounded w-fit animate-pulse">
                                          Em Andamento
                                      </span>
                                  )}
                                  {tournament.status === 'upcoming' && (
                                      <span className="bg-[#34b1e2] text-white text-[8px] font-black uppercase px-2 py-0.5 rounded w-fit">
                                          Inscrições Abertas
                                      </span>
                                  )}
                                  <h3 className="text-xl font-black italic text-white uppercase tracking-tight">{tournament.title}</h3>
                              </div>
                              <div className="text-right">
                                  <span className="text-[8px] font-bold text-white/40 uppercase tracking-widest block">Prêmio</span>
                                  <span className="text-lg font-black text-[#d97d1b] italic shadow-orange-glow">{tournament.prizePool}</span>
                              </div>
                          </div>

                          <div className="flex items-center gap-3 mb-4 text-[10px] text-white/60 bg-black/20 p-2 rounded-lg border border-white/5">
                             <div className="flex items-center gap-1.5">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                <span>Fim: <b className="text-white">{tournament.endsIn}</b></span>
                             </div>
                             <div className="w-px h-3 bg-white/10" />
                             <div className="flex items-center gap-1.5">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                                <span>{tournament.participants.toLocaleString()} Competidores</span>
                             </div>
                             <div className="w-px h-3 bg-white/10" />
                             <div className="flex items-center gap-1.5">
                                <span>Entrada: <b className="text-white">R$ {tournament.minEntry.toFixed(2)}</b></span>
                             </div>
                          </div>

                          <p className="text-xs text-white/70 mb-4 font-medium leading-relaxed">
                              {tournament.description}
                          </p>

                          <button className={`w-full py-3 rounded-xl font-black uppercase text-xs tracking-widest transition-all ${
                              tournament.status === 'live' 
                              ? 'bg-[#e51a31] hover:bg-[#ff1f3a] text-white shadow-lg shadow-[#e51a31]/20' 
                              : 'bg-white/5 text-white/30 cursor-not-allowed'
                          }`}>
                              {tournament.status === 'live' ? 'Ver Tabela de Classificação' : 'Detalhes'}
                          </button>
                      </div>
                  </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
};

export default TournamentsModal;
