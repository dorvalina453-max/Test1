
import React from 'react';
import { GameEvent } from '../types';

interface EventsModalProps {
  onClose: () => void;
  events: GameEvent[];
}

const EventsModal: React.FC<EventsModalProps> = ({ onClose, events }) => {
  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-[#1b1c1d] w-full max-w-lg rounded-3xl border border-white/10 shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
        
        {/* Header */}
        <div className="bg-[#141516] p-6 border-b border-white/5 flex items-center justify-between">
           <div>
              <h2 className="text-2xl font-black text-white italic uppercase tracking-tighter mb-1">
                Eventos & <span className="text-[#34b1e2]">Promoções</span>
              </h2>
              <p className="text-xs text-white/60 font-medium">Aproveite bônus exclusivos e drops especiais.</p>
           </div>
           <button onClick={onClose} className="bg-white/5 hover:bg-white/10 p-2 rounded-full text-white transition-colors">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
           </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto no-scrollbar flex-1 bg-[#050505]">
           <div className="space-y-4">
              {events.map(event => (
                  <div key={event.id} className="relative rounded-2xl overflow-hidden group border border-white/10 hover:border-[#34b1e2]/50 transition-all">
                      {/* Background Gradient */}
                      <div className={`absolute inset-0 bg-gradient-to-r ${event.bannerGradient} opacity-20 group-hover:opacity-30 transition-opacity`} />
                      
                      <div className="relative p-5">
                          <div className="flex justify-between items-start mb-2">
                              <div className="flex flex-col gap-1">
                                  {event.status === 'live' && (
                                      <span className="bg-[#28a745] text-white text-[8px] font-black uppercase px-2 py-0.5 rounded w-fit animate-pulse">
                                          Ativo Agora
                                      </span>
                                  )}
                                  {event.status === 'upcoming' && (
                                      <span className="bg-[#34b1e2] text-white text-[8px] font-black uppercase px-2 py-0.5 rounded w-fit">
                                          Em Breve
                                      </span>
                                  )}
                                  <h3 className="text-xl font-black italic text-white uppercase tracking-tight">{event.title}</h3>
                              </div>
                          </div>

                          <p className="text-xs text-white/70 mb-4 font-medium leading-relaxed">
                              {event.description}
                          </p>

                          <div className="flex items-center justify-between text-[10px] text-white/40 font-bold uppercase tracking-wide border-t border-white/5 pt-3 mb-3">
                              <div className="flex items-center gap-4">
                                  <span className="flex items-center gap-1.5">
                                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                      Expira em: <span className="text-white">{event.endsIn}</span>
                                  </span>
                              </div>
                              <span className="text-[#d97d1b]">{event.prizePool} em Prêmios</span>
                          </div>

                          <button className={`w-full py-3 rounded-xl font-black uppercase text-xs tracking-widest transition-all ${
                              event.status === 'live' 
                              ? 'bg-[#34b1e2] hover:bg-[#2096c4] text-white shadow-lg shadow-[#34b1e2]/20' 
                              : 'bg-white/5 text-white/30 cursor-not-allowed'
                          }`}>
                              {event.status === 'live' ? 'Participar do Evento' : 'Definir Lembrete'}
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

export default EventsModal;
