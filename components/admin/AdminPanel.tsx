
import React, { useState } from 'react';
import { Transaction, Mission, GameEvent, GameStatus, WheelPrize } from '../../types';

interface AdminPanelProps {
  onClose: () => void;
  // Game Control
  gameStatus: GameStatus;
  currentMultiplier: number;
  onForceCrash: () => void;
  onSetNextResult: (val: number) => void;
  // RTP Control
  rtp?: number;
  onUpdateRtp?: (val: number) => void;
  // Bankroll Control
  houseBankroll?: number;
  onUpdateHouseBankroll?: (val: number) => void;
  // Data
  users: any[];
  withdrawals: Transaction[]; // Pending withdrawals
  missions: Mission[];
  events: GameEvent[];
  tournaments: GameEvent[];
  // Wheel Data
  wheelPrizes?: WheelPrize[];
  onUpdateWheelPrize?: (prize: WheelPrize) => void;
  // Handlers
  onApproveWithdrawal: (id: string) => void;
  onRejectWithdrawal: (id: string) => void;
  onUpdateUserBalance: (userId: number, newBalance: number) => void;
  onToggleUserBan: (userId: number) => void;
  onCreateMission: (mission: Mission) => void;
  onDeleteMission: (id: string) => void;
  onCreateEvent: (event: GameEvent, isTournament: boolean) => void;
  onDeleteEvent: (id: string, isTournament: boolean) => void;
}

// --- SUB-COMPONENTS UI ---

const StatCard = ({ title, value, subtext, icon, color = "text-white", trend, onEdit }: any) => (
    <div className="bg-[#1b1c1d]/80 backdrop-blur-sm p-6 rounded-2xl border border-white/5 flex items-start justify-between hover:border-white/10 transition-all hover:-translate-y-1 shadow-xl group relative overflow-hidden">
        <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
            {icon}
        </div>
        <div className="relative z-10 w-full">
            <div className="flex justify-between items-center mb-2">
                <p className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{title}</p>
                {onEdit && (
                    <button onClick={onEdit} className="text-white/20 hover:text-white transition-colors" title="Editar">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                    </button>
                )}
            </div>
            <h3 className={`text-2xl md:text-3xl font-black italic tracking-tight ${color}`}>{value}</h3>
            <div className="flex items-center gap-2 mt-2">
                {trend && (
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${trend > 0 ? 'bg-[#28a745]/20 text-[#28a745]' : 'bg-[#e51a31]/20 text-[#e51a31]'}`}>
                        {trend > 0 ? '+' : ''}{trend}%
                    </span>
                )}
                {subtext && <p className="text-[10px] text-white/30 truncate">{subtext}</p>}
            </div>
        </div>
    </div>
);

const SectionHeader = ({ title, subtitle, action }: any) => (
    <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4 border-b border-white/5 pb-6">
        <div>
            <h2 className="text-2xl md:text-3xl font-black italic uppercase tracking-tighter text-white">{title}</h2>
            <p className="text-xs md:text-sm text-white/50 mt-1 max-w-2xl">{subtitle}</p>
        </div>
        {action}
    </div>
);

const AdminPanel: React.FC<AdminPanelProps> = ({ 
  onClose, gameStatus, currentMultiplier, onForceCrash, onSetNextResult,
  rtp, onUpdateRtp,
  houseBankroll, onUpdateHouseBankroll,
  users, withdrawals, missions, events, tournaments, wheelPrizes, onUpdateWheelPrize,
  onApproveWithdrawal, onRejectWithdrawal, onUpdateUserBalance, onToggleUserBan,
  onCreateMission, onDeleteMission, onCreateEvent, onDeleteEvent
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'live' | 'cms' | 'finance' | 'users'>('dashboard');
  const [cmsSection, setCmsSection] = useState<'missions' | 'events' | 'tournaments' | 'wheel'>('missions');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false); // Mobile Sidebar State
  
  // Forms State
  const [nextResultInput, setNextResultInput] = useState('');
  
  // Mission Form State
  const [newMission, setNewMission] = useState<Partial<Mission>>({ 
      title: '', description: '', 
      rewardFlights: 0, rewardXP: 0, rewardBalance: 0,
      target: 10, minMultiplier: 0, entryCost: 0,
      type: 'bets_count', tier: 'free' 
  });

  const [newEvent, setNewEvent] = useState<Partial<GameEvent>>({ title: '', description: '', prizePool: '', endsIn: '', status: 'live' });

  // Calculated Stats
  const totalBalance = users.reduce((acc, u) => acc + u.balance, 0);
  const pendingAmount = withdrawals.reduce((acc, w) => acc + w.amount, 0);
  const activeUsers = users.filter(u => u.status === 'active').length;

  // Handlers
  const handleSetResult = () => {
    const val = parseFloat(nextResultInput);
    if (!isNaN(val) && val >= 1) {
        onSetNextResult(val);
        alert(`Próximo resultado definido para ${val.toFixed(2)}x`);
        setNextResultInput('');
    }
  };

  const handleCreateMission = () => {
      if(!newMission.title) return;
      onCreateMission({
          ...newMission,
          id: `m-${Date.now()}`,
          current: 0,
          completed: false,
          rewardClaimed: false
      } as Mission);
      // Reset
      setNewMission({ 
          title: '', description: '', 
          rewardFlights: 0, rewardXP: 0, rewardBalance: 0,
          target: 10, minMultiplier: 0, entryCost: 0,
          type: 'bets_count', tier: 'free' 
      });
  };

  const handleCreateEvent = (isTournament: boolean) => {
      if(!newEvent.title) return;
      onCreateEvent({
          ...newEvent,
          id: `${isTournament ? 't' : 'e'}-${Date.now()}`,
          bannerGradient: isTournament ? 'from-[#e51a31] to-[#8b0010]' : 'from-[#34b1e2] to-[#1e7e34]',
          participants: 0,
          minEntry: 0
      } as GameEvent, isTournament);
      setNewEvent({ title: '', description: '', prizePool: '', endsIn: '', status: 'live' });
  };

  const handleTabChange = (tab: any) => {
      setActiveTab(tab);
      setIsSidebarOpen(false);
  };

  const SidebarItem = ({ id, label, icon }: any) => (
      <button 
        onClick={() => handleTabChange(id)}
        className={`w-full flex items-center gap-4 px-5 py-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 group ${
            activeTab === id 
            ? 'bg-[#e51a31] text-white shadow-lg shadow-[#e51a31]/20' 
            : 'text-white/40 hover:bg-white/5 hover:text-white'
        }`}
      >
          <div className={`${activeTab === id ? 'text-white' : 'text-white/40 group-hover:text-white'}`}>
             {icon}
          </div>
          {label}
          {activeTab === id && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
      </button>
  );

  // Helper para Roleta (Calcular total)
  const totalProbability = wheelPrizes?.reduce((acc, curr) => acc + (curr.probability || 0), 0) || 0;

  return (
    <div className="fixed inset-0 z-[200] bg-[#09090b] text-white flex flex-row font-sans overflow-hidden selection:bg-[#e51a31] selection:text-white">
      
      {/* --- MOBILE OVERLAY --- */}
      {isSidebarOpen && (
          <div 
            className="fixed inset-0 bg-black/80 backdrop-blur-sm z-40 lg:hidden"
            onClick={() => setIsSidebarOpen(false)}
          />
      )}

      {/* --- SIDEBAR (RESPONSIVE) --- */}
      <aside className={`
          fixed lg:relative inset-y-0 left-0 w-[280px] bg-[#121214] border-r border-white/5 flex flex-col shrink-0 z-50 shadow-2xl transition-transform duration-300 ease-out
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
         
         {/* Logo Area */}
         <div className="p-8 pb-6 border-b border-white/5 flex justify-between items-center">
             <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#e51a31] rounded-xl flex items-center justify-center font-black italic shadow-[0_0_15px_rgba(229,26,49,0.5)] text-xl text-white">A</div>
                <div>
                    <h1 className="font-black italic tracking-tighter text-xl leading-none text-white">Aero<span className="text-[#e51a31]">FLA</span></h1>
                    <span className="text-[9px] font-bold text-white/30 uppercase tracking-[0.25em]">Admin Pro</span>
                </div>
             </div>
             <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 text-white/40 hover:text-white">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
             </button>
         </div>

         {/* Navigation Items */}
         <nav className="flex-1 overflow-y-auto p-4 space-y-1 no-scrollbar">
             <div className="px-4 py-2 text-[9px] font-bold text-white/20 uppercase tracking-widest">Principal</div>
             <SidebarItem id="dashboard" label="Visão Geral" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>} />
             <SidebarItem id="live" label="Controle de Jogo" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>} />
             
             <div className="px-4 py-2 mt-4 text-[9px] font-bold text-white/20 uppercase tracking-widest">Gestão</div>
             <SidebarItem id="finance" label="Financeiro" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1v22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>} />
             <SidebarItem id="cms" label="Missões & Eventos" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>} />
             <SidebarItem id="users" label="Jogadores" icon={<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>} />
         </nav>

         {/* Footer User Info */}
         <div className="p-4 border-t border-white/5 bg-[#0f0f11]">
            <div className="flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-colors cursor-default">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#e51a31] to-[#8b0010] flex items-center justify-center text-white font-bold text-xs shadow-lg">DS</div>
                <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-white truncate">Dono Supremo</div>
                    <div className="text-[10px] text-[#28a745] flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#28a745] animate-pulse"></span>
                        Sistema Online
                    </div>
                </div>
            </div>
            <button onClick={onClose} className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 rounded-lg border border-white/10 hover:bg-white/5 text-white/50 hover:text-white text-[10px] font-bold uppercase tracking-widest transition-all">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                Sair do Painel
            </button>
         </div>
      </aside>

      {/* --- LADO DIREITO: DASHBOARD / CONTEÚDO --- */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#09090b] relative w-full">
          
          <header className="h-16 md:h-20 border-b border-white/5 bg-[#09090b]/80 backdrop-blur-xl px-4 md:px-8 flex items-center justify-between shrink-0 sticky top-0 z-30">
               <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setIsSidebarOpen(true)}
                    className="lg:hidden p-2 -ml-2 text-white/50 hover:text-white"
                  >
                     <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
                  </button>

                  <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-0.5 hidden md:block">Área Administrativa</span>
                      <h2 className="text-base md:text-lg font-black italic text-white uppercase tracking-tight">
                          {activeTab === 'dashboard' && 'Visão Geral'}
                          {activeTab === 'live' && 'Cockpit de Controle'}
                          {activeTab === 'finance' && 'Financeiro & Saques'}
                          {activeTab === 'cms' && 'Gestor de Conteúdo'}
                          {activeTab === 'users' && 'Base de Usuários'}
                      </h2>
                  </div>
               </div>
          </header>

          {/* Main Scrollable Content */}
          <main className="flex-1 overflow-y-auto p-4 md:p-8 relative scroll-smooth bg-gradient-to-b from-[#09090b] to-[#050505]">
              <div className="max-w-[1600px] mx-auto pb-20">
                  
                  {activeTab === 'dashboard' && (
                      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-8">
                          <SectionHeader title="Performance da Plataforma" subtitle="Acompanhe os principais indicadores de desempenho do seu negócio." />
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                              <StatCard 
                                title="Saldo Total (Banca)" 
                                value={`R$ ${houseBankroll ? houseBankroll.toLocaleString() : '---'}`} 
                                icon={<svg className="w-6 h-6 text-[#28a745]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>} 
                                trend={12} 
                                color="text-[#28a745]"
                                onEdit={() => {
                                    const newVal = prompt("Novo saldo da banca (apenas números):", houseBankroll?.toString());
                                    if(newVal && !isNaN(parseFloat(newVal)) && onUpdateHouseBankroll) {
                                        onUpdateHouseBankroll(parseFloat(newVal));
                                    }
                                }}
                              />
                              <StatCard title="Jogadores Ativos" value={activeUsers} icon={<svg className="w-6 h-6 text-[#34b1e2]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>} trend={5} color="text-[#34b1e2]" />
                              <StatCard title="Saques Pendentes" value={`R$ ${pendingAmount.toLocaleString()}`} icon={<svg className="w-6 h-6 text-[#d97d1b]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 1v22"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>} subtext={`${withdrawals.length} solicitações`} color="text-[#d97d1b]" />
                              <StatCard title="Passivo Usuários" value={`R$ ${totalBalance.toLocaleString()}`} icon={<svg className="w-6 h-6 text-[#e51a31]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>} subtext="Soma Saldos Players" trend={-2} color="text-white" />
                          </div>
                      </div>
                  )}

                  {/* ... (LIVE CONTROL & FINANCE REMAIN SAME - SKIPPING FOR BREVITY) ... */}
                  {activeTab === 'live' && (
                      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 max-w-5xl mx-auto">
                          <SectionHeader title="Cockpit de Controle" subtitle="Gerencie o estado do jogo em tempo real. Cuidado com alterações durante voos." />
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                              <div className="bg-[#1b1c1d] rounded-3xl p-8 border border-white/5 flex flex-col items-center justify-center relative overflow-hidden">
                                  <div className="absolute inset-0 bg-gradient-to-br from-[#1b1c1d] to-black opacity-50" />
                                  <div className="relative z-10 text-center">
                                      <span className="text-xs font-bold text-white/30 uppercase tracking-[0.3em] mb-4 block">Estado Atual</span>
                                      <div className={`text-6xl font-black italic tracking-tighter mb-4 ${gameStatus === GameStatus.FLYING ? 'text-[#e51a31] animate-pulse' : gameStatus === GameStatus.CRASHED ? 'text-white/50' : 'text-[#34b1e2]'}`}>
                                          {gameStatus}
                                      </div>
                                      <div className="text-2xl font-mono text-white/80 tabular-nums">
                                          {currentMultiplier.toFixed(2)}x
                                      </div>
                                  </div>
                              </div>
                              <div className="bg-[#1b1c1d] rounded-3xl p-8 border border-white/5 flex flex-col gap-6">
                                  <div>
                                      <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest mb-2 block">Definir Próximo Resultado (Crash Point)</label>
                                      <div className="flex gap-2">
                                          <input type="number" step="0.01" placeholder="Ex: 2.50" value={nextResultInput} onChange={(e) => setNextResultInput(e.target.value)} className="bg-black border border-white/10 rounded-xl px-4 py-3 text-white font-bold w-full focus:border-[#e51a31] outline-none" />
                                          <button onClick={handleSetResult} className="bg-white/10 hover:bg-white/20 text-white font-bold px-6 rounded-xl transition-colors uppercase text-xs tracking-wider">Setar</button>
                                      </div>
                                  </div>
                                  <div>
                                      <div className="flex justify-between items-end mb-2">
                                          <label className="text-[10px] font-bold text-white/30 uppercase tracking-widest block">RTP (Return to Player)</label>
                                          <span className="text-xs font-bold text-[#e51a31]">{rtp}%</span>
                                      </div>
                                      <input type="range" min="0" max="100" step="1" value={rtp || 97} onChange={(e) => onUpdateRtp && onUpdateRtp(parseInt(e.target.value))} className="w-full h-2 bg-black rounded-lg appearance-none cursor-pointer accent-[#e51a31]" />
                                  </div>
                                  <div className="h-px bg-white/5 my-2" />
                                  <div className="flex items-center justify-between">
                                      <span className="text-xs font-bold text-white/50">Ação de Emergência</span>
                                      <button onClick={onForceCrash} disabled={gameStatus !== GameStatus.FLYING} className="bg-[#e51a31] hover:bg-[#ff1f3a] disabled:bg-gray-800 disabled:cursor-not-allowed text-white font-black px-8 py-4 rounded-xl shadow-[0_0_20px_rgba(229,26,49,0.4)] transition-all active:scale-95 uppercase tracking-widest text-xs">FORÇAR CRASH AGORA</button>
                                  </div>
                              </div>
                          </div>
                      </div>
                  )}

                  {activeTab === 'finance' && (
                       <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                           <SectionHeader title="Solicitações de Saque" subtitle="Aprove ou rejeite saques pendentes dos usuários." />
                           <div className="bg-[#1b1c1d] rounded-2xl border border-white/5 overflow-hidden">
                               <table className="w-full text-left text-sm">
                                   <thead className="bg-black/30 text-[10px] font-bold text-white/30 uppercase tracking-widest">
                                       <tr><th className="p-4">ID / Data</th><th className="p-4">Valor</th><th className="p-4">Descrição (Chave)</th><th className="p-4 text-right">Ações</th></tr>
                                   </thead>
                                   <tbody className="divide-y divide-white/5">
                                       {withdrawals.length === 0 ? ( <tr><td colSpan={4} className="p-8 text-center text-white/20 font-bold uppercase text-xs tracking-widest">Nenhum saque pendente</td></tr> ) : (
                                           withdrawals.map((tx) => (
                                               <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors">
                                                   <td className="p-4"><div className="font-mono text-white/50 text-xs">{tx.id}</div><div className="text-[10px] text-white/30">{new Date(tx.date).toLocaleDateString()}</div></td>
                                                   <td className="p-4 font-bold text-[#d97d1b]">R$ {tx.amount.toFixed(2)}</td>
                                                   <td className="p-4 text-white/70 text-xs">{tx.description}</td>
                                                   <td className="p-4 text-right flex justify-end gap-2">
                                                       <button onClick={() => onApproveWithdrawal(tx.id)} className="p-2 bg-[#28a745]/10 hover:bg-[#28a745]/20 text-[#28a745] rounded-lg transition-colors" title="Aprovar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg></button>
                                                       <button onClick={() => onRejectWithdrawal(tx.id)} className="p-2 bg-[#e51a31]/10 hover:bg-[#e51a31]/20 text-[#e51a31] rounded-lg transition-colors" title="Rejeitar"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
                                                   </td>
                                               </tr>
                                           ))
                                       )}
                                   </tbody>
                               </table>
                           </div>
                       </div>
                  )}

                  {activeTab === 'users' && (
                      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                          <SectionHeader title="Base de Jogadores" subtitle="Gerencie contas, saldos e permissões." />
                          <div className="bg-[#1b1c1d] rounded-2xl border border-white/5 overflow-hidden">
                               <table className="w-full text-left text-sm">
                                   <thead className="bg-black/30 text-[10px] font-bold text-white/30 uppercase tracking-widest">
                                       <tr><th className="p-4">ID</th><th className="p-4">Usuário</th><th className="p-4">Saldo (R$)</th><th className="p-4">Status</th><th className="p-4 text-right">Ações</th></tr>
                                   </thead>
                                   <tbody className="divide-y divide-white/5">
                                       {users.map((u) => (
                                           <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                                               <td className="p-4 font-mono text-white/40 text-xs">#{u.id}</td>
                                               <td className="p-4 font-bold text-white">{u.username}{u.role === 'admin' && <span className="ml-2 bg-[#e51a31] text-[8px] px-1.5 py-0.5 rounded text-white uppercase">Admin</span>}</td>
                                               <td className="p-4 font-mono text-[#28a745]">R$ {u.balance.toFixed(2)}</td>
                                               <td className="p-4"><span className={`text-[9px] font-black uppercase px-2 py-1 rounded ${u.status === 'active' ? 'bg-[#28a745]/10 text-[#28a745]' : 'bg-[#e51a31]/10 text-[#e51a31]'}`}>{u.status === 'active' ? 'Ativo' : 'Banido'}</span></td>
                                               <td className="p-4 text-right flex justify-end gap-2">
                                                   <button onClick={() => { const newBal = prompt("Novo saldo:", u.balance.toString()); if(newBal) onUpdateUserBalance(u.id, parseFloat(newBal)); }} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white text-[10px] font-bold uppercase rounded-lg transition-colors">Editar Saldo</button>
                                                   <button onClick={() => onToggleUserBan(u.id)} className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white text-[10px] font-bold uppercase rounded-lg transition-colors">{u.status === 'active' ? 'Banir' : 'Desbanir'}</button>
                                               </td>
                                           </tr>
                                       ))}
                                   </tbody>
                               </table>
                           </div>
                      </div>
                  )}

                   {/* === CMS === */}
                  {activeTab === 'cms' && (
                      <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                          <SectionHeader title="Gestor de Conteúdo" subtitle="Crie missões e eventos para engajar os jogadores." />

                          <div className="flex flex-wrap gap-2 md:gap-4 mb-8">
                              <button onClick={() => setCmsSection('missions')} className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${cmsSection === 'missions' ? 'bg-white text-black shadow-lg' : 'bg-[#1b1c1d] border border-white/5 text-white/40 hover:text-white'}`}>Missões</button>
                              <button onClick={() => setCmsSection('events')} className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${cmsSection === 'events' ? 'bg-white text-black shadow-lg' : 'bg-[#1b1c1d] border border-white/5 text-white/40 hover:text-white'}`}>Eventos</button>
                              <button onClick={() => setCmsSection('tournaments')} className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${cmsSection === 'tournaments' ? 'bg-white text-black shadow-lg' : 'bg-[#1b1c1d] border border-white/5 text-white/40 hover:text-white'}`}>Torneios</button>
                              <button onClick={() => setCmsSection('wheel')} className={`px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest transition-all ${cmsSection === 'wheel' ? 'bg-white text-black shadow-lg' : 'bg-[#1b1c1d] border border-white/5 text-white/40 hover:text-white'}`}>Roleta</button>
                          </div>

                          {cmsSection === 'wheel' ? (
                              <div className="bg-[#1b1c1d] p-6 rounded-2xl border border-white/5 animate-in fade-in">
                                  <div className="flex justify-between items-center mb-6 border-b border-white/5 pb-4">
                                      <h3 className="text-sm font-bold text-white uppercase tracking-widest">Editar Prêmios da Roleta</h3>
                                      <span className="text-[10px] font-bold text-white/40 uppercase">Total Prob: {totalProbability}% (Meta: 100%)</span>
                                  </div>
                                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                                      {wheelPrizes?.map((prize) => (
                                          <div key={prize.id} className="bg-black/20 p-4 rounded-xl border border-white/10 space-y-3">
                                              <div className="flex items-center gap-2 mb-2">
                                                  <input type="color" value={prize.color} onChange={(e) => onUpdateWheelPrize && onUpdateWheelPrize({...prize, color: e.target.value})} className="w-6 h-6 rounded-full overflow-hidden cursor-pointer border-none p-0 bg-transparent" />
                                                  <span className="text-xs font-bold text-white uppercase">Slot #{prize.id}</span>
                                              </div>
                                              <div>
                                                  <label className="text-[9px] font-bold text-white/40 uppercase block mb-1">Rótulo (Texto)</label>
                                                  <input type="text" value={prize.label} onChange={(e) => onUpdateWheelPrize && onUpdateWheelPrize({...prize, label: e.target.value})} className="w-full bg-[#1b1c1d] border border-white/10 rounded px-2 py-1.5 text-xs text-white focus:border-[#e51a31] outline-none" />
                                              </div>
                                              <div>
                                                  <div className="flex justify-between items-end mb-1"><label className="text-[9px] font-bold text-white/40 uppercase block">Chance</label><span className="text-[9px] font-bold text-white">{prize.probability}%</span></div>
                                                  <input type="range" min="0" max="100" step="1" value={prize.probability || 0} onChange={(e) => onUpdateWheelPrize && onUpdateWheelPrize({...prize, probability: parseInt(e.target.value)})} className="w-full h-1 bg-[#1b1c1d] rounded-lg appearance-none cursor-pointer accent-[#e51a31]" />
                                              </div>
                                              <div className="grid grid-cols-2 gap-2">
                                                  <div>
                                                      <label className="text-[9px] font-bold text-white/40 uppercase block mb-1">Tipo</label>
                                                      <select value={prize.type} onChange={(e) => onUpdateWheelPrize && onUpdateWheelPrize({...prize, type: e.target.value as any})} className="w-full bg-[#1b1c1d] border border-white/10 rounded px-2 py-1.5 text-[10px] text-white focus:border-[#e51a31] outline-none">
                                                          <option value="balance">R$</option><option value="flight">Voos</option><option value="none">Nada</option>
                                                      </select>
                                                  </div>
                                                  <div>
                                                      <label className="text-[9px] font-bold text-white/40 uppercase block mb-1">Valor</label>
                                                      <input type="number" value={prize.amount} onChange={(e) => onUpdateWheelPrize && onUpdateWheelPrize({...prize, amount: parseFloat(e.target.value)})} className="w-full bg-[#1b1c1d] border border-white/10 rounded px-2 py-1.5 text-[10px] text-white focus:border-[#e51a31] outline-none" />
                                                  </div>
                                              </div>
                                          </div>
                                      ))}
                                  </div>
                              </div>
                          ) : (
                              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                               {/* Create Form */}
                               <div className="bg-[#1b1c1d] p-6 rounded-2xl border border-white/5 h-fit lg:col-span-1">
                                   <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-6">Criar {cmsSection === 'missions' ? 'Missão' : cmsSection === 'events' ? 'Evento' : 'Torneio'}</h3>
                                   
                                   {cmsSection === 'missions' ? (
                                       <div className="space-y-4">
                                           {/* Mission Type Toggle */}
                                           <div className="bg-black p-1 rounded-xl border border-white/10 flex">
                                               <button 
                                                onClick={() => setNewMission({...newMission, tier: 'free'})}
                                                className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase transition-all ${newMission.tier === 'free' ? 'bg-[#28a745] text-white shadow' : 'text-white/40'}`}
                                               >
                                                   Grátis (Depósito)
                                               </button>
                                               <button 
                                                onClick={() => setNewMission({...newMission, tier: 'premium'})}
                                                className={`flex-1 py-2 rounded-lg text-[10px] font-bold uppercase transition-all ${newMission.tier === 'premium' ? 'bg-[#913ef2] text-white shadow' : 'text-white/40'}`}
                                               >
                                                   Premium (Elite)
                                               </button>
                                           </div>

                                           <div>
                                               <label className="text-[10px] font-bold text-white/30 uppercase block mb-1">Título</label>
                                               <input type="text" value={newMission.title} onChange={e => setNewMission({...newMission, title: e.target.value})} className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/20 outline-none" placeholder="Ex: Caçador de Velas" />
                                           </div>
                                           <div>
                                               <label className="text-[10px] font-bold text-white/30 uppercase block mb-1">Descrição</label>
                                               <input type="text" value={newMission.description} onChange={e => setNewMission({...newMission, description: e.target.value})} className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/20 outline-none" placeholder="Ex: Pegue uma vela de 5x." />
                                           </div>
                                           
                                           <div className="grid grid-cols-2 gap-4 pt-2 border-t border-white/5">
                                               <h4 className="col-span-2 text-[10px] font-bold text-white/50 uppercase tracking-widest">Regras & Metas</h4>
                                               <div>
                                                   <label className="text-[10px] font-bold text-white/30 uppercase block mb-1">Meta (Qtd/Valor)</label>
                                                   <input type="number" value={newMission.target} onChange={e => setNewMission({...newMission, target: parseInt(e.target.value)})} className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/20 outline-none" />
                                               </div>
                                               <div>
                                                   <label className="text-[10px] font-bold text-white/30 uppercase block mb-1">Mínimo Multi (x)</label>
                                                   <input 
                                                        type="number" 
                                                        step="0.1" 
                                                        placeholder="Ex: 2.00" 
                                                        value={newMission.minMultiplier || ''} 
                                                        onChange={e => setNewMission({...newMission, minMultiplier: parseFloat(e.target.value)})} 
                                                        className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/20 outline-none" 
                                                   />
                                               </div>
                                           </div>

                                           {/* Paid Mission Cost */}
                                           {newMission.tier === 'premium' && (
                                               <div>
                                                   <label className="text-[10px] font-bold text-[#d97d1b] uppercase block mb-1">Taxa de Entrada (R$)</label>
                                                   <input 
                                                        type="number" 
                                                        placeholder="0.00 (Grátis)" 
                                                        value={newMission.entryCost || ''} 
                                                        onChange={e => setNewMission({...newMission, entryCost: parseFloat(e.target.value)})} 
                                                        className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-[#d97d1b] font-bold focus:border-[#d97d1b] outline-none" 
                                                   />
                                                   <p className="text-[9px] text-white/30 mt-1">Defina um valor > 0 para criar missões pagas "High Stakes".</p>
                                               </div>
                                           )}
                                           
                                           <div className="space-y-3 pt-2 border-t border-white/5">
                                               <h4 className="text-[10px] font-bold text-white/50 uppercase tracking-widest">Recompensas (Mix)</h4>
                                               <div className="grid grid-cols-3 gap-2">
                                                   <div>
                                                       <label className="text-[9px] font-bold text-[#28a745] uppercase block mb-1">Dinheiro (R$)</label>
                                                       <input type="number" placeholder="0" value={newMission.rewardBalance} onChange={e => setNewMission({...newMission, rewardBalance: parseFloat(e.target.value)})} className="w-full bg-black border border-white/10 rounded-lg p-2 text-xs text-white focus:border-[#28a745] outline-none" />
                                                   </div>
                                                   <div>
                                                       <label className="text-[9px] font-bold text-[#913ef2] uppercase block mb-1">Voos</label>
                                                       <input type="number" placeholder="0" value={newMission.rewardFlights} onChange={e => setNewMission({...newMission, rewardFlights: parseFloat(e.target.value)})} className="w-full bg-black border border-white/10 rounded-lg p-2 text-xs text-white focus:border-[#913ef2] outline-none" />
                                                   </div>
                                                   <div>
                                                       <label className="text-[9px] font-bold text-yellow-500 uppercase block mb-1">XP</label>
                                                       <input type="number" placeholder="0" value={newMission.rewardXP} onChange={e => setNewMission({...newMission, rewardXP: parseFloat(e.target.value)})} className="w-full bg-black border border-white/10 rounded-lg p-2 text-xs text-white focus:border-yellow-500 outline-none" />
                                                   </div>
                                               </div>
                                           </div>

                                           <button onClick={handleCreateMission} className="w-full bg-[#28a745] hover:bg-[#218838] py-4 rounded-xl font-black uppercase text-xs tracking-widest text-white mt-2 shadow-lg active:scale-95 transition-all">Publicar Missão</button>
                                       </div>
                                   ) : (
                                       <div className="space-y-4">
                                           <div>
                                               <label className="text-[10px] font-bold text-white/30 uppercase block mb-1">Título</label>
                                               <input type="text" value={newEvent.title} onChange={e => setNewEvent({...newEvent, title: e.target.value})} className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/20 outline-none" />
                                           </div>
                                           <div>
                                               <label className="text-[10px] font-bold text-white/30 uppercase block mb-1">Descrição</label>
                                               <textarea value={newEvent.description} onChange={e => setNewEvent({...newEvent, description: e.target.value})} className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white h-24 resize-none focus:border-white/20 outline-none" />
                                           </div>
                                           <div>
                                               <label className="text-[10px] font-bold text-white/30 uppercase block mb-1">Premiação (Texto)</label>
                                               <input type="text" value={newEvent.prizePool} onChange={e => setNewEvent({...newEvent, prizePool: e.target.value})} className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/20 outline-none" />
                                           </div>
                                           <div>
                                               <label className="text-[10px] font-bold text-white/30 uppercase block mb-1">Duração (Ex: 2d 10h)</label>
                                               <input type="text" value={newEvent.endsIn} onChange={e => setNewEvent({...newEvent, endsIn: e.target.value})} className="w-full bg-black border border-white/10 rounded-lg p-3 text-sm text-white focus:border-white/20 outline-none" />
                                           </div>
                                           <button onClick={() => handleCreateEvent(cmsSection === 'tournaments')} className="w-full bg-[#34b1e2] hover:bg-[#2096c4] py-4 rounded-xl font-black uppercase text-xs tracking-widest text-white mt-2 shadow-lg active:scale-95 transition-all">Publicar {cmsSection === 'events' ? 'Evento' : 'Torneio'}</button>
                                       </div>
                                   )}
                               </div>

                               {/* Live Preview & List */}
                               <div className="lg:col-span-2 space-y-6">
                                   
                                   {/* Live Preview Card */}
                                   {cmsSection === 'missions' && (
                                       <div className="bg-[#141516] p-4 rounded-2xl border border-white/10 relative overflow-hidden group opacity-80 scale-95 origin-top-left lg:scale-100">
                                           <div className="absolute top-2 right-2 bg-white/10 px-2 py-1 rounded text-[8px] font-bold text-white uppercase">Live Preview</div>
                                           <div className="relative flex items-center gap-4 p-4 rounded-xl bg-[#09090b]/50 border border-white/5">
                                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg bg-[#1b1c1d] border border-white/10 text-white/30`}>
                                                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                                                </div>
                                                <div className="flex-1">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <h3 className="text-sm font-black uppercase tracking-tight text-white/80">{newMission.title || 'Título da Missão'}</h3>
                                                        {newMission.tier === 'premium' && <span className="bg-[#913ef2] text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded">Elite</span>}
                                                        {newMission.entryCost && newMission.entryCost > 0 ? (
                                                            <span className="bg-[#d97d1b] text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded">Entrada: R$ {newMission.entryCost}</span>
                                                        ) : null}
                                                    </div>
                                                    <p className="text-[10px] text-white/40 font-medium mb-1">{newMission.description || 'Descrição da tarefa...'}</p>
                                                    <div className="flex gap-2 mt-2">
                                                        {newMission.rewardBalance && newMission.rewardBalance > 0 ? <span className="text-[9px] font-bold text-[#28a745] bg-[#28a745]/10 px-2 py-0.5 rounded">+R$ {newMission.rewardBalance}</span> : null}
                                                        {newMission.rewardFlights && newMission.rewardFlights > 0 ? <span className="text-[9px] font-bold text-[#913ef2] bg-[#913ef2]/10 px-2 py-0.5 rounded">+{newMission.rewardFlights} Voos</span> : null}
                                                        {newMission.rewardXP && newMission.rewardXP > 0 ? <span className="text-[9px] font-bold text-yellow-500 bg-yellow-500/10 px-2 py-0.5 rounded">+{newMission.rewardXP} XP</span> : null}
                                                    </div>
                                                </div>
                                           </div>
                                       </div>
                                   )}

                                   {/* Active List */}
                                   <div className="space-y-3">
                                       <h4 className="text-xs font-bold text-white/40 uppercase tracking-widest pl-1">Itens Ativos</h4>
                                       {(cmsSection === 'missions' ? missions : (cmsSection === 'events' ? events : tournaments)).map((item: any) => (
                                           <div key={item.id} className="bg-[#1b1c1d] p-4 rounded-2xl border border-white/5 flex items-center justify-between hover:border-white/10 transition-colors">
                                               <div>
                                                   <div className="flex items-center gap-2">
                                                       <h4 className="text-sm font-bold text-white">{item.title}</h4>
                                                       {item.tier === 'premium' && <span className="bg-[#913ef2] text-white text-[7px] font-black uppercase px-1.5 py-0.5 rounded">Elite</span>}
                                                   </div>
                                                   <p className="text-xs text-white/50 max-w-md line-clamp-1">{item.description}</p>
                                                   <div className="flex flex-wrap gap-2 mt-2">
                                                        {item.rewardBalance > 0 && <span className="text-[9px] font-bold text-[#28a745] uppercase bg-[#28a745]/10 px-2 py-0.5 rounded">+R$ {item.rewardBalance}</span>}
                                                        {item.rewardFlights > 0 && <span className="text-[9px] font-bold text-[#913ef2] uppercase bg-[#913ef2]/10 px-2 py-0.5 rounded">+{item.rewardFlights} Voos</span>}
                                                        {item.rewardXP > 0 && <span className="text-[9px] font-bold text-yellow-500 uppercase bg-yellow-500/10 px-2 py-0.5 rounded">+{item.rewardXP} XP</span>}
                                                   </div>
                                               </div>
                                               <button 
                                                onClick={() => cmsSection === 'missions' ? onDeleteMission(item.id) : onDeleteEvent(item.id, cmsSection === 'tournaments')}
                                                className="bg-[#e51a31]/10 hover:bg-[#e51a31]/20 p-2 rounded-lg text-[#e51a31] transition-colors"
                                               >
                                                   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                                               </button>
                                           </div>
                                       ))}
                                       {(cmsSection === 'missions' ? missions : (cmsSection === 'events' ? events : tournaments)).length === 0 && (
                                           <div className="p-12 text-center border-2 border-dashed border-white/5 rounded-2xl text-white/20 font-bold uppercase tracking-widest">
                                               Nenhum item ativo
                                           </div>
                                       )}
                                   </div>
                               </div>
                          </div>
                          )}
                      </div>
                  )}

              </div>
          </main>
      </div>
    </div>
  );
};

export default AdminPanel;
