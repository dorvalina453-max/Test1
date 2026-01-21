
import React, { useState, useEffect, useRef } from 'react';
import { GameStatus, Bet, BankrollPlan, GameHistory } from '../types';
import { MIN_BET, MAX_BET } from '../constants';

interface BetControlProps {
  mode: 'manual' | 'auto' | 'manager';
  setMode: (mode: 'manual' | 'auto' | 'manager') => void;
  status: GameStatus;
  currentMultiplier: number;
  balance: number;
  freeFlights: number;
  onPlaceBet: (amount: number, useFreeBet: boolean) => void;
  onCancelBet: () => void;
  onCashout: () => void;
  activeBet: Bet | null;
  nextRoundBet: number | null;
  isSubscribed?: boolean;
  bankrollPlan?: BankrollPlan;
  onOpenManager?: () => void;
  history?: GameHistory[];
}

const BetControl: React.FC<BetControlProps> = ({ 
  mode,
  setMode,
  status, 
  currentMultiplier, 
  balance, 
  freeFlights,
  onPlaceBet, 
  onCancelBet,
  onCashout, 
  activeBet,
  nextRoundBet,
  isSubscribed,
  bankrollPlan,
  onOpenManager,
  history = []
}) => {
  const [amount, setAmount] = useState(1.00);
  const [inputValue, setInputValue] = useState("1.00");
  const [isFocused, setIsFocused] = useState(false);
  const [isOptimisticCashing, setIsOptimisticCashing] = useState(false);
  
  const [useFreeFlightMode, setUseFreeFlightMode] = useState(true);
  
  // Auto Bet State
  const [autoBetEnabled, setAutoBetEnabled] = useState(false);
  const [autoCashOutEnabled, setAutoCashOutEnabled] = useState(false);
  const [autoCashOutValue, setAutoCashOutValue] = useState(2.00);
  const [autoCashOutText, setAutoCashOutText] = useState("2.00");

  // Manager Mode State
  const [isManagerRunning, setIsManagerRunning] = useState(false);
  const [managerMessage, setManagerMessage] = useState<string | null>(null);
  const [aiAnalysisState, setAiAnalysisState] = useState<'idle' | 'scanning' | 'decided'>('idle');
  const [aiConfidence, setAiConfidence] = useState<'low' | 'medium' | 'high'>('medium');
  
  const [aiDecision, setAiDecision] = useState<'analyzing' | 'bet' | 'skip'>('analyzing');
  const analysisTimeoutRef = useRef<any>(null);

  const lastStatusRef = useRef<GameStatus>(status);
  const hasPlacedBetThisRound = useRef(false);

  const hasFreeFlightsAvailable = freeFlights > 0;
  const isFreeBetActive = hasFreeFlightsAvailable && useFreeFlightMode;

  // Sincroniza o valor da aposta com o plano da IA quando em modo Manager
  useEffect(() => {
    if (mode === 'manager' && bankrollPlan) {
        setAmount(bankrollPlan.entryAmount);
        setInputValue(bankrollPlan.entryAmount.toFixed(2));
    }
  }, [mode, bankrollPlan]);

  useEffect(() => {
    if (isFreeBetActive && amount !== 1.00) {
      setAmount(1.00);
      setInputValue("1.00");
    }
  }, [isFreeBetActive, amount]);

  useEffect(() => {
    if (!isFocused) setInputValue(amount.toFixed(2));
  }, [amount, isFocused]);

  useEffect(() => {
    if (!activeBet || activeBet.status !== 'active') {
      setIsOptimisticCashing(false);
    }
  }, [activeBet]);

  // --- LÓGICA AVANÇADA DE TRADER (IA) - SIMULAÇÃO DE ALTA ASSERTIVIDADE ---
  const analyzeMarketTrend = (historyData: GameHistory[]) => {
      // Se não houver histórico suficiente, entra para testar
      if (historyData.length < 5) return { action: 'bet', reason: 'Análise Inicial', confidence: 'medium' }; 

      const last1 = historyData[0];
      const last5 = historyData.slice(0, 5);
      
      // 1. Evita sequência de Crash Duplo (Baixa assertividade em crashes muito baixos)
      // Se o último foi < 1.10x, a chance de outro baixo é estatisticamente relevante em curto prazo.
      if (last1.multiplier < 1.15) {
          return { action: 'skip', reason: 'Pular: Risco de Crash Duplo', confidence: 'high' };
      }

      // 2. Detecta instabilidade (Muitos azuis recentes)
      const bluesInLast5 = last5.filter(h => h.multiplier < 2.00).length;
      if (bluesInLast5 >= 3) {
          // Se estamos numa maré de azar, só entra se o último foi muito alto (quebra de padrão)
          if (last1.multiplier < 2.00) {
              return { action: 'skip', reason: 'Pular: Tendência de Baixa', confidence: 'high' };
          }
      }

      // 3. Padrão Alternado (Perigoso)
      // Ex: 2.00, 1.10, 3.00, 1.20
      const isAlternating = 
          (historyData[0].multiplier > 2 && historyData[1].multiplier < 2 && historyData[2].multiplier > 2) ||
          (historyData[0].multiplier < 2 && historyData[1].multiplier > 2 && historyData[2].multiplier < 2);
      
      if (isAlternating) {
           return { action: 'skip', reason: 'Pular: Mercado Indeciso', confidence: 'medium' };
      }

      // 4. Aproveitar "Trem" (Sequência de Velas)
      // Se tivermos 2 velas roxas seguidas (>2x), a probabilidade de uma terceira é boa para scalping.
      if (historyData[0].multiplier >= 2.00 && historyData[1].multiplier >= 2.00) {
          return { action: 'bet', reason: 'Entrada: Surfando a Tendência', confidence: 'high' };
      }

      // 5. Recuperação Pós-Correção
      // Se tivemos uma sequência ruim (3 azuis) e acabou de vir uma vela rosa (>10x), geralmente estabiliza.
      if (historyData[0].multiplier >= 10.00 && bluesInLast5 >= 3) {
          return { action: 'bet', reason: 'Entrada: Estabilização Pós-Vela', confidence: 'medium' };
      }

      // Padrão: Entrar com confiança média se nada grave foi detectado
      return { action: 'bet', reason: 'Entrada: Padrão Seguro', confidence: 'high' };
  };

  // Executa análise quando entra em WAITING
  useEffect(() => {
      if (status === GameStatus.WAITING && lastStatusRef.current !== GameStatus.WAITING) {
          hasPlacedBetThisRound.current = false;
          
          if (mode === 'manager' && isManagerRunning) {
              setAiDecision('analyzing');
              setAiAnalysisState('scanning');
              setManagerMessage("Lendo Gráfico...");

              const processingTime = 1500 + Math.random() * 2000;
              
              analysisTimeoutRef.current = setTimeout(() => {
                  const decision = analyzeMarketTrend(history);
                  
                  setAiConfidence(decision.confidence as any);

                  if (decision.action === 'skip') {
                      setAiDecision('skip');
                      setManagerMessage(decision.reason);
                      setAiAnalysisState('decided');
                  } else {
                      setAiDecision('bet');
                      setManagerMessage(decision.reason); // Mostra o motivo da entrada
                      setAiAnalysisState('decided');
                  }
              }, processingTime);
          }
      }
      return () => clearTimeout(analysisTimeoutRef.current);
  }, [status, mode, isManagerRunning, history]);


  // --- AUTO BET LOGIC ---
  useEffect(() => {
      if (status === GameStatus.WAITING && !hasPlacedBetThisRound.current && !activeBet && !nextRoundBet) {
          
          if (mode === 'manager' && isManagerRunning && isSubscribed && bankrollPlan) {
              
              // Verifica Meta Batida
              if (bankrollPlan.currentDayProfit >= bankrollPlan.dailyGoal) {
                  setIsManagerRunning(false);
                  setManagerMessage("Meta Batida! Robô parado.");
                  return;
              }
              
              // Verifica Stop Loss (Lógica de Saldo Negativo)
              // Exemplo: Stop Loss = 20. Se CurrentProfit <= -20, para.
              if (bankrollPlan.currentDayProfit <= -bankrollPlan.stopLoss) {
                  setIsManagerRunning(false);
                  setManagerMessage("Stop Loss Atingido! Proteção Ativada.");
                  return;
              }

              // Verifica Saldo
              if (balance < bankrollPlan.entryAmount) {
                  setIsManagerRunning(false);
                  setManagerMessage("Saldo Insuficiente.");
                  return;
              }

              // Executa a Aposta APENAS se a IA decidiu 'bet'
              if (aiDecision === 'bet' && aiAnalysisState === 'decided') {
                  onPlaceBet(bankrollPlan.entryAmount, false);
                  hasPlacedBetThisRound.current = true;
              } 
          }
          else if (mode === 'auto' && autoBetEnabled) {
              if (!isFreeBetActive && balance < amount) return;
              onPlaceBet(amount, isFreeBetActive);
              hasPlacedBetThisRound.current = true;
          }
      }

      lastStatusRef.current = status;
  }, [status, mode, isManagerRunning, isSubscribed, bankrollPlan, balance, activeBet, nextRoundBet, onPlaceBet, amount, isFreeBetActive, autoBetEnabled, aiDecision, aiAnalysisState, history]);


  // --- AUTO CASHOUT LOGIC ---
  useEffect(() => {
      if (status === GameStatus.FLYING && activeBet && activeBet.status === 'active' && !isOptimisticCashing) {
          
          let targetMult = null;

          if (mode === 'manager' && isManagerRunning && bankrollPlan) {
              targetMult = bankrollPlan.targetMultiplier;
          } else if (mode === 'auto' && autoCashOutEnabled) {
              targetMult = autoCashOutValue;
          }

          if (targetMult && currentMultiplier >= targetMult) {
              if (activeBet.isFreeFlight && currentMultiplier < 2.00) return;
              setIsOptimisticCashing(true);
              onCashout();
          }
      }
  }, [status, currentMultiplier, activeBet, mode, isManagerRunning, bankrollPlan, autoCashOutEnabled, autoCashOutValue, isOptimisticCashing, onCashout]);


  // ... Handlers ...
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isFreeBetActive || mode === 'manager') return;
    let val = e.target.value.replace(/,/g, '.').replace(/[^0-9.]/g, '');
    setInputValue(val);
    const num = parseFloat(val);
    if (!isNaN(num)) setAmount(num);
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (isFreeBetActive) {
        setAmount(1.00);
        setInputValue("1.00");
        return;
    }
    let num = parseFloat(inputValue);
    if (isNaN(num) || num < MIN_BET) num = MIN_BET;
    if (num > MAX_BET) num = MAX_BET;
    setAmount(num);
    setInputValue(num.toFixed(2));
  };

  const adjustAmount = (delta: number) => {
    if (isFreeBetActive || mode === 'manager') return;
    const next = Math.min(MAX_BET, Math.max(MIN_BET, amount + delta));
    setAmount(next);
    setInputValue(next.toFixed(2));
  };

  const handleCashoutPointerDown = (e: React.PointerEvent) => {
    if (activeBet?.isFreeFlight && currentMultiplier < 2.00) return;

    if (activeBet?.status === 'active' && status === GameStatus.FLYING && !isOptimisticCashing) {
      setIsOptimisticCashing(true);
      onCashout();
      setTimeout(() => {
          setIsOptimisticCashing(false);
      }, 500);
    }
  };

  const handleAutoCashOutChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    if (/^[0-9]*[.,]?[0-9]*$/.test(val) || val === "") {
      setAutoCashOutText(val);
      const numericVal = parseFloat(val.replace(',', '.'));
      if (!isNaN(numericVal)) {
        setAutoCashOutValue(numericVal);
      }
    }
  };

  const handleAutoCashOutBlur = () => {
    let numericVal = parseFloat(autoCashOutText.replace(',', '.'));
    if (isNaN(numericVal) || numericVal < 1.01) numericVal = 1.01;
    setAutoCashOutValue(numericVal);
    setAutoCashOutText(numericVal.toFixed(2));
  };

  const isCashedOut = activeBet?.status === 'cashed';
  const isActive = activeBet?.status === 'active';
  const isScheduled = !!nextRoundBet;
  const canCancel = (status === GameStatus.WAITING && isActive) || isScheduled;

  const isAutoBetRunning = (mode === 'auto' && autoBetEnabled) || (mode === 'manager' && isManagerRunning);
  const canCashoutFree = isActive && activeBet?.isFreeFlight ? currentMultiplier >= 2.00 : true;
  const isLocked = mode === 'manager' && (!isSubscribed || !bankrollPlan);

  return (
    <div className={`rounded-[24px] p-3 flex flex-col gap-3 border shadow-2xl h-full transition-all duration-300 relative overflow-hidden ${
        isFreeBetActive ? 'bg-[#2a0e3d] border-[#913ef2]/30' : 
        mode === 'manager' && isManagerRunning ? 'bg-[#0c1a24] border-[#34b1e2]/30' :
        'bg-[#1b1c1d] border-white/5'
    }`}>
      {mode === 'auto' && (
        <div className="absolute top-0 right-0 w-32 h-32 bg-[#913ef2]/5 blur-[60px] pointer-events-none" />
      )}
      {mode === 'manager' && isManagerRunning && (
        <div className="absolute top-0 right-0 w-40 h-40 bg-[#34b1e2]/10 blur-[50px] pointer-events-none animate-pulse" />
      )}
      
      {isFreeBetActive && (
          <div className="absolute top-0 left-0 w-full bg-[#913ef2] h-1 animate-pulse" />
      )}

      {/* Header */}
      <div className="flex justify-between items-center z-10 w-full gap-2">
          <div className="flex bg-[#141516] rounded-full p-1 flex-1">
            <button 
              onClick={() => { setMode('manual'); setIsManagerRunning(false); }} 
              className={`flex-1 text-[8px] sm:text-[9px] font-black uppercase py-2 rounded-full transition-all ${mode === 'manual' ? 'bg-[#2c2d30] text-white shadow-lg' : 'text-white/30 hover:text-white/50'}`}
            >
              Manual
            </button>
            <button 
              onClick={() => { setMode('auto'); setIsManagerRunning(false); }} 
              className={`flex-1 text-[8px] sm:text-[9px] font-black uppercase py-2 rounded-full transition-all ${mode === 'auto' ? 'bg-[#913ef2] text-white shadow-[0_0_15px_rgba(145,62,242,0.4)]' : 'text-white/30 hover:text-white/50'}`}
            >
              Auto
            </button>
            <button 
              onClick={() => setMode('manager')} 
              className={`flex-1 text-[8px] sm:text-[9px] font-black uppercase py-2 rounded-full transition-all flex items-center justify-center gap-1 ${mode === 'manager' ? 'bg-[#34b1e2] text-black shadow-[0_0_15px_rgba(52,177,226,0.4)]' : 'text-white/30 hover:text-white/50'}`}
            >
              {!isSubscribed && <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>}
              Gestão
            </button>
          </div>

          {/* Toggle de Voo Grátis */}
          {hasFreeFlightsAvailable && mode !== 'manager' && (
              <div className="flex items-center gap-2 bg-[#141516] pl-2 pr-1 py-1 rounded-full border border-white/5 shrink-0">
                  <span className="text-[8px] font-bold text-[#913ef2] uppercase mr-1 hidden sm:inline">
                      {freeFlights} Voos
                  </span>
                  <button 
                    onClick={() => setUseFreeFlightMode(!useFreeFlightMode)}
                    className={`w-8 h-5 rounded-full relative transition-colors duration-300 ${useFreeFlightMode ? 'bg-[#913ef2]' : 'bg-[#2c2d30]'}`}
                  >
                      <div className={`absolute top-1 w-3 h-3 bg-white rounded-full shadow-md transition-all duration-300 ${useFreeFlightMode ? 'left-4' : 'left-1'}`} />
                  </button>
              </div>
          )}
      </div>

      <div className="flex gap-3 h-full min-h-[125px] z-10 relative">
        {/* LOCK OVERLAY FOR MANAGER */}
        {isLocked && (
            <div className="absolute inset-0 z-20 bg-black/90 backdrop-blur-[2px] rounded-2xl flex flex-col items-center justify-center text-center p-4">
                <button 
                    onClick={onOpenManager}
                    className="bg-[#d97d1b] hover:bg-[#b66614] text-white px-6 py-3 rounded-xl font-black uppercase tracking-widest text-[10px] shadow-[0_0_20px_rgba(217,125,27,0.4)] active:scale-95 transition-all flex items-center gap-2 animate-pulse"
                >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                    DESBLOQUEAR ROBÔ
                </button>
                <p className="text-[9px] text-white/50 mt-2">
                    Automatize suas entradas com IA.
                </p>
            </div>
        )}

        <div className="flex-[1.2] flex flex-col gap-2">
           <div className={`bg-black rounded-2xl p-2.5 flex flex-col items-center justify-between border-2 transition-all h-full ${isFocused ? 'border-[#e51a31]' : isFreeBetActive ? 'border-[#913ef2]/50' : mode === 'manager' && isManagerRunning ? 'border-[#34b1e2]/50' : 'border-white/5 shadow-inner'}`}>
              
              {mode === 'manager' ? (
                  <div className="flex flex-col items-center justify-center h-full w-full">
                      <span className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">Entrada Fixa ({bankrollPlan?.entryPercentage.toFixed(1)}%)</span>
                      <div className="text-2xl font-black text-[#34b1e2] italic">
                          R$ {bankrollPlan ? bankrollPlan.entryAmount.toFixed(2) : '0.00'}
                      </div>
                      <div className="mt-2 px-2 py-1 rounded bg-[#34b1e2]/10 text-[8px] text-[#34b1e2] font-bold uppercase">
                          Alvo: {bankrollPlan?.targetMultiplier.toFixed(2)}x
                      </div>
                  </div>
              ) : (
                  <>
                    <div className="flex items-center justify-between w-full mb-1">
                        <button 
                        disabled={isFreeBetActive}
                        onClick={() => adjustAmount(-1)} 
                        className="w-8 h-8 flex items-center justify-center bg-[#2c2d30] hover:bg-[#3d3f44] disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-full font-bold text-xl active:scale-90 transition-transform"
                        >
                        -
                        </button>
                        <div className="flex flex-col items-center w-full">
                            <input 
                            type="text" 
                            inputMode="decimal"
                            disabled={isFreeBetActive}
                            value={inputValue} 
                            onChange={handleInputChange} 
                            onFocus={(e) => { setIsFocused(true); e.target.select(); }} 
                            onBlur={handleBlur} 
                            className={`bg-transparent text-center font-black text-2xl w-full outline-none tracking-tighter ${isFreeBetActive ? 'text-[#913ef2]' : 'text-white'}`} 
                            />
                            {isFreeBetActive && <span className="text-[8px] font-bold text-[#913ef2] uppercase tracking-widest -mt-1">Voo Grátis</span>}
                        </div>
                        <button 
                        disabled={isFreeBetActive}
                        onClick={() => adjustAmount(1)} 
                        className="w-8 h-8 flex items-center justify-center bg-[#2c2d30] hover:bg-[#3d3f44] disabled:opacity-30 disabled:cursor-not-allowed text-white rounded-full font-bold text-xl active:scale-90 transition-transform"
                        >
                        +
                        </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 w-full">
                        {[10, 20, 50, 100].map(v => (
                        <button 
                            key={v} 
                            disabled={isFreeBetActive}
                            onClick={() => { setAmount(v); setInputValue(v.toFixed(2)); }} 
                            className={`text-[11px] font-black py-2 rounded-xl transition-all active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed ${mode === 'auto' ? 'bg-[#913ef2]/10 text-[#913ef2] hover:bg-[#913ef2]/20' : 'bg-[#2c2d30] text-white/80 hover:bg-[#3d3f44] hover:text-white'}`}
                        >
                            {v.toFixed(2)}
                        </button>
                        ))}
                    </div>
                  </>
              )}
           </div>
        </div>

        <div className="flex-1">
          {isCashedOut ? (
             <div className="w-full h-full bg-black/40 rounded-[28px] flex flex-col items-center justify-center border-2 border-dashed border-white/5 animate-in fade-in zoom-in duration-300">
                <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.2em] mb-1">Sacado</span>
                <span className="text-xl font-black text-[#d97d1b] italic">R$ {(activeBet?.payout || 0).toFixed(2)}</span>
             </div>
          ) : canCancel ? (
            <button 
              onClick={onCancelBet} 
              className="w-full h-full bg-[#cb011a] hover:bg-[#a30115] text-white rounded-[28px] flex flex-col items-center justify-center p-3 transition-all active:scale-95 shadow-[0_8px_25px_rgba(203,1,26,0.4)] group"
            >
              <span className="text-[11px] font-black uppercase tracking-widest mb-1 opacity-80">Cancelar</span>
              <span className="text-2xl font-black italic">R$ { (activeBet?.amount || nextRoundBet || 0).toFixed(0) }</span>
            </button>
          ) : (isActive && status === GameStatus.FLYING) || isOptimisticCashing ? (
            <button 
              onPointerDown={handleCashoutPointerDown} 
              disabled={isOptimisticCashing || !canCashoutFree}
              className={`w-full h-full ${
                  isOptimisticCashing ? 'bg-[#b66614] cursor-wait' : 
                  !canCashoutFree ? 'bg-gray-700 cursor-not-allowed border-2 border-gray-600' :
                  'bg-[#d97d1b] hover:bg-[#c66b16]'
                } text-white rounded-[28px] flex flex-col items-center justify-center p-3 transition-all active:scale-95 shadow-[0_10px_30px_rgba(217,125,27,0.5)]`}
            >
              <span className="text-[11px] font-black uppercase tracking-widest mb-1 opacity-90">
                  {isOptimisticCashing ? 'Sacando...' : !canCashoutFree ? 'Alvo > 2.00x' : 'Sacar'}
              </span>
              <span className={`text-2xl font-black italic leading-tight drop-shadow-lg ${!canCashoutFree ? 'opacity-50' : ''}`}>
                R$ {(activeBet!.amount * currentMultiplier).toFixed(2)}
              </span>
            </button>
          ) : (
            <button 
              disabled={(!isFreeBetActive && balance < amount && mode !== 'manager') || isLocked} 
              onClick={() => {
                  if (mode === 'manager') {
                      setIsManagerRunning(!isManagerRunning);
                      if(!isManagerRunning) {
                          setManagerMessage(null);
                          setAiAnalysisState('idle');
                      }
                  } else {
                      onPlaceBet(amount, isFreeBetActive);
                  }
              }} 
              className={`w-full h-full rounded-[28px] flex flex-col items-center justify-center p-3 transition-all active:scale-95 shadow-xl group
                ${mode === 'manager'
                  ? isManagerRunning 
                    ? 'bg-[#cb011a] hover:bg-[#a30115] shadow-[0_0_20px_rgba(203,1,26,0.6)] animate-pulse'
                    : 'bg-[#34b1e2] hover:bg-[#2096c4] shadow-[0_0_20px_rgba(52,177,226,0.4)] text-black'
                  : isFreeBetActive
                  ? 'bg-[#913ef2] hover:bg-[#7e34d4] shadow-[0_0_20px_rgba(145,62,242,0.6)] animate-pulse'
                  : isAutoBetRunning 
                  ? 'bg-[#913ef2] hover:bg-[#7e34d4] shadow-[0_10px_30px_rgba(145,62,242,0.4)]' 
                  : (balance < amount ? 'bg-gray-800 opacity-50' : 'bg-[#28a745] hover:bg-[#218838] shadow-[0_10px_30px_rgba(40,167,69,0.4)]')
                }`}
            >
              <span className="text-[11px] font-black uppercase tracking-widest mb-1 opacity-80">
                {mode === 'manager' 
                    ? (isManagerRunning ? 'PARAR ROBÔ' : 'ATIVAR GESTÃO') 
                    : isAutoBetRunning 
                        ? 'Aposta Auto' 
                        : isFreeBetActive ? `VOO GRÁTIS` : (status === GameStatus.FLYING ? 'Aposta (Próx.)' : 'Apostar')}
              </span>
              
              {mode === 'manager' ? (
                  <div className="flex flex-col items-center">
                      {isManagerRunning ? (
                          <div className="flex flex-col items-center">
                              <span className="text-white font-bold text-xs uppercase animate-pulse">
                                  {aiAnalysisState === 'scanning' ? 'Lendo...' : 'Operando'}
                              </span>
                              {aiAnalysisState === 'decided' && (
                                  <div className="flex gap-1 mt-0.5">
                                      <div className={`w-1 h-1 rounded-full ${aiConfidence === 'high' ? 'bg-[#28a745]' : 'bg-white/20'}`} />
                                      <div className={`w-1 h-1 rounded-full ${aiConfidence !== 'low' ? 'bg-[#28a745]' : 'bg-white/20'}`} />
                                      <div className={`w-1 h-1 rounded-full ${'bg-[#28a745]'}`} />
                                  </div>
                              )}
                          </div>
                      ) : (
                          <span className="text-xs font-black uppercase">Start</span>
                      )}
                  </div>
              ) : (
                  <span className="text-2xl font-black italic">R$ {amount.toFixed(0)}</span>
              )}
              
              {isAutoBetRunning && <div className="mt-1 w-1.5 h-1.5 rounded-full bg-white animate-pulse" />}
            </button>
          )}
        </div>
      </div>

      {managerMessage && mode === 'manager' && (
          <div className="absolute bottom-2 left-0 right-0 text-center z-30">
              <span className={`text-[9px] font-bold px-2 py-1 rounded text-white border border-white/10 ${managerMessage.includes('Pular') ? 'bg-[#e51a31]/90' : managerMessage.includes('Stop') ? 'bg-[#e51a31]/90' : 'bg-[#34b1e2]/90'}`}>
                  {managerMessage}
              </span>
          </div>
      )}

      {mode === 'auto' && (
        <div className="flex flex-col gap-3 mt-1 pt-4 border-t border-white/5 animate-in slide-in-from-bottom-2 duration-500 z-10">
          {/* ... (Auto controls remain the same) ... */}
          <div className="grid grid-cols-2 gap-3">
            <div className={`flex items-center justify-between px-4 py-2.5 rounded-2xl border transition-all ${autoBetEnabled ? 'bg-[#913ef2]/10 border-[#913ef2]/40' : 'bg-[#141516] border-white/5'}`}>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase text-white/50 tracking-wider">Auto Aposta</span>
                <span className={`text-[8px] font-bold uppercase transition-colors ${autoBetEnabled ? 'text-[#913ef2]' : 'text-white/20'}`}>
                  {autoBetEnabled ? 'Ativado' : 'Desativado'}
                </span>
              </div>
              <button 
                onClick={() => setAutoBetEnabled(!autoBetEnabled)} 
                className={`w-11 h-6 rounded-full relative transition-all shadow-inner ${autoBetEnabled ? 'bg-[#913ef2]' : 'bg-[#2c2d30]'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-md ${autoBetEnabled ? 'left-[24px]' : 'left-1'}`} />
              </button>
            </div>

            <div className={`flex items-center justify-between px-4 py-2.5 rounded-2xl border transition-all ${autoCashOutEnabled ? 'bg-[#d97d1b]/10 border-[#d97d1b]/40' : 'bg-[#141516] border-white/5'}`}>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase text-white/50 tracking-wider">Auto Saque</span>
                <span className={`text-[8px] font-bold uppercase transition-colors ${autoCashOutEnabled ? 'text-[#d97d1b]' : 'text-white/20'}`}>
                  {autoCashOutEnabled ? 'Ativado' : 'Desativado'}
                </span>
              </div>
              <button 
                onClick={() => setAutoCashOutEnabled(!autoCashOutEnabled)} 
                className={`w-11 h-6 rounded-full relative transition-all shadow-inner ${autoCashOutEnabled ? 'bg-[#d97d1b]' : 'bg-[#2c2d30]'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all shadow-md ${autoCashOutEnabled ? 'left-[24px]' : 'left-1'}`} />
              </button>
            </div>
          </div>

          <div className={`transition-all duration-300 ${autoCashOutEnabled ? 'opacity-100 translate-y-0' : 'opacity-30 pointer-events-none -translate-y-2'}`}>
             <div className="bg-black/60 px-4 py-3 rounded-2xl border border-white/5 flex items-center justify-between shadow-2xl">
               <div className="flex flex-col">
                 <span className="text-[10px] font-black uppercase text-[#d97d1b] tracking-[0.2em] mb-0.5">Auto Saque em:</span>
                 <p className="text-[8px] font-bold text-white/30 uppercase">Multiplicador do alvo</p>
               </div>
               <div className="flex items-center gap-2 bg-[#1b1c1d] px-3 py-1.5 rounded-xl border border-white/10">
                  <input 
                    type="text" 
                    inputMode="decimal"
                    value={autoCashOutText} 
                    onChange={handleAutoCashOutChange}
                    onBlur={handleAutoCashOutBlur}
                    onFocus={(e) => e.target.select()}
                    placeholder="0.00"
                    className="bg-transparent w-20 text-center text-[16px] font-black text-white outline-none" 
                  />
                  <span className="text-[12px] font-black text-[#d97d1b]">x</span>
               </div>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BetControl;
