
import React, { useState, useEffect } from 'react';
import { WheelPrize } from '../types';

interface DailyWheelModalProps {
  onClose: () => void;
  onClaimPrize: (type: 'balance' | 'flight', amount: number) => void;
  lastSpinTime: number;
  lastDepositTime: number;
  onOpenWallet: () => void;
  prizes: WheelPrize[]; // Recebe prêmios via props
}

const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * ONE_DAY_MS;

const DailyWheelModal: React.FC<DailyWheelModalProps> = ({ 
    onClose, 
    onClaimPrize, 
    lastSpinTime, 
    lastDepositTime,
    onOpenWallet,
    prizes
}) => {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [prize, setPrize] = useState<WheelPrize | null>(null);
  const [claimed, setClaimed] = useState(false);
  const [timeLeft, setTimeLeft] = useState<string | null>(null);
  
  // Eligibilidade Checks
  const now = Date.now();
  const hasDepositedRecently = (now - lastDepositTime) < SEVEN_DAYS_MS;
  const isCooldown = (now - lastSpinTime) < ONE_DAY_MS;

  useEffect(() => {
      if (isCooldown) {
          const interval = setInterval(() => {
              const remaining = lastSpinTime + ONE_DAY_MS - Date.now();
              if (remaining <= 0) {
                  setTimeLeft(null);
                  clearInterval(interval);
              } else {
                  const hours = Math.floor(remaining / (1000 * 60 * 60));
                  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
                  const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
                  setTimeLeft(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
              }
          }, 1000);
          return () => clearInterval(interval);
      }
  }, [isCooldown, lastSpinTime]);

  const handleSpin = () => {
    if (spinning || claimed || isCooldown || !hasDepositedRecently) return;

    setSpinning(true);
    
    // --- LÓGICA DE PROBABILIDADE PONDERADA ---
    const totalWeight = prizes.reduce((sum, item) => sum + (item.probability || 0), 0);
    let random = Math.random() * totalWeight;
    let selectedPrize = prizes[0];
    let prizeIndex = 0;

    for (let i = 0; i < prizes.length; i++) {
        if (random < prizes[i].probability) {
            selectedPrize = prizes[i];
            prizeIndex = i;
            break;
        }
        random -= prizes[i].probability;
    }
    // -----------------------------------------
    
    // Cálculo de rotação para SVG
    const sliceAngle = 360 / prizes.length;
    const extraSpins = 360 * 5; // 5 voltas completas
    // O alvo é (360 - (index * sliceAngle)) - metade da fatia para centralizar
    const targetRotation = extraSpins + (360 - (prizeIndex * sliceAngle)) - (sliceAngle / 2); 

    setRotation(targetRotation);

    setTimeout(() => {
      setSpinning(false);
      setPrize(selectedPrize);
      setClaimed(true);
      if (selectedPrize.type !== 'none') {
          onClaimPrize(selectedPrize.type as any, selectedPrize.amount);
      }
    }, 4000); // 4 segundos de giro
  };

  // Helper SVG para criar fatias
  const getCoordinatesForPercent = (percent: number) => {
    const x = Math.cos(2 * Math.PI * percent);
    const y = Math.sin(2 * Math.PI * percent);
    return [x, y];
  };

  const slices = prizes.map((prize, index) => {
      const sliceAngle = 1 / prizes.length;
      const startAngle = index * sliceAngle;
      const endAngle = (index + 1) * sliceAngle;

      // Ajuste para começar do topo (girar -90deg ou -0.25)
      const [startX, startY] = getCoordinatesForPercent(startAngle - 0.25);
      const [endX, endY] = getCoordinatesForPercent(endAngle - 0.25);

      const largeArcFlag = sliceAngle > 0.5 ? 1 : 0;

      const pathData = [
          `M 0 0`,
          `L ${startX} ${startY}`,
          `A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`,
          `L 0 0`,
      ].join(' ');

      // Calcular posição do texto (meio do ângulo)
      const midAngle = (startAngle + endAngle) / 2 - 0.25;
      const textX = Math.cos(2 * Math.PI * midAngle) * 0.65; // Raio 0.65 para texto
      const textY = Math.sin(2 * Math.PI * midAngle) * 0.65;
      const rotationDeg = (midAngle + 0.25) * 360 + 90; // Rotacionar texto para apontar para centro

      // Ajuste de tamanho da fonte se o texto for longo
      const fontSize = prize.label.length > 10 ? "0.065" : "0.11";

      return (
          <g key={prize.id}>
              <path d={pathData} fill={prize.color} stroke="#1b1c1d" strokeWidth="0.02" />
              <text 
                x={textX} 
                y={textY} 
                fill={prize.text} 
                fontSize={fontSize} 
                fontWeight="900" 
                textAnchor="middle" 
                alignmentBaseline="middle"
                transform={`rotate(${rotationDeg}, ${textX}, ${textY})`}
                style={{ textTransform: 'uppercase' }}
              >
                  {prize.label}
              </text>
          </g>
      );
  });

  return (
    <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/95 backdrop-blur-sm animate-in fade-in zoom-in-95 duration-200">
      <div className="bg-[#1b1c1d] w-full max-w-md rounded-3xl border border-white/10 shadow-2xl flex flex-col items-center overflow-hidden relative">
        
        {/* Header */}
        <div className="w-full bg-[#141516] p-4 flex justify-between items-center border-b border-white/5 z-10">
           <h2 className="text-xl font-black text-white italic uppercase tracking-tighter">Sorte Diária</h2>
           <button onClick={onClose} className="text-white/40 hover:text-white">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
           </button>
        </div>

        {/* Wheel Container */}
        <div className="p-8 relative w-full flex justify-center bg-[#09090b]">
            {/* Pointer (Fixo no Topo) */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 drop-shadow-xl">
                <svg width="40" height="40" viewBox="0 0 40 40">
                    <path d="M20 40 L10 10 L30 10 Z" fill="white" stroke="#141516" strokeWidth="2"/>
                </svg>
            </div>

            {/* SVG Wheel */}
            <div className="w-64 h-64 relative shadow-[0_0_50px_rgba(0,0,0,0.5)] rounded-full border-4 border-[#2c2d30]">
                <svg 
                    viewBox="-1 -1 2 2" 
                    className="w-full h-full" 
                    style={{ 
                        transform: `rotate(${rotation}deg)`, 
                        transition: spinning ? 'transform 4s cubic-bezier(0.25, 0.1, 0.25, 1)' : 'none' 
                    }}
                >
                    {slices}
                </svg>
                
                {/* Center Hub */}
                <div className="absolute inset-0 m-auto w-14 h-14 bg-[#141516] rounded-full shadow-lg flex items-center justify-center z-10 border-2 border-white/20">
                    <div className="w-10 h-10 bg-[#e51a31] rounded-full flex items-center justify-center font-black italic text-white text-xs shadow-inner">
                        Aero
                    </div>
                </div>
            </div>
        </div>

        {/* Controls / Status */}
        <div className="w-full p-6 bg-[#141516] border-t border-white/5 text-center relative z-10 min-h-[200px] flex flex-col justify-center">
            {prize ? (
                <div className="animate-in zoom-in slide-in-from-bottom-4 duration-300">
                    {prize.type === 'none' ? (
                        <>
                            <p className="text-xs text-white/50 uppercase font-bold mb-2">Não foi dessa vez</p>
                            <h3 className="text-xl font-black text-white italic mb-2">
                                Amanhã tem mais!
                            </h3>
                            <p className="text-[11px] text-white/60 mb-6 max-w-[80%] mx-auto leading-tight">
                                Não desanime! Volte amanhã para girar novamente e buscar seus prêmios.
                            </p>
                            <button 
                                onClick={onClose}
                                className="w-full bg-white/10 hover:bg-white/20 text-white py-3 rounded-xl font-black uppercase tracking-widest transition-all"
                            >
                                Fechar
                            </button>
                        </>
                    ) : (
                        <>
                            <p className="text-xs text-[#28a745] uppercase font-bold mb-1 tracking-widest animate-pulse">PARABÉNS!</p>
                            <span className="text-[10px] text-white/40 font-bold uppercase">Você ganhou:</span>
                            <h3 className="text-4xl font-black text-white italic mb-6 mt-1 drop-shadow-lg">
                                {prize.label}
                            </h3>
                            <button 
                                onClick={onClose}
                                className="w-full bg-[#28a745] hover:bg-[#218838] text-white py-3 rounded-xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all"
                            >
                                Resgatar Agora
                            </button>
                        </>
                    )}
                </div>
            ) : !hasDepositedRecently ? (
                <div className="animate-in fade-in">
                    <div className="bg-[#e51a31]/10 border border-[#e51a31]/20 p-3 rounded-xl mb-4 flex items-center gap-3">
                        <svg className="text-[#e51a31] shrink-0" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>
                        <p className="text-[10px] text-left text-white/80 leading-tight">
                            Necessário 1 depósito nos últimos 7 dias para desbloquear a roleta.
                        </p>
                    </div>
                    <button 
                        onClick={onOpenWallet}
                        className="w-full bg-[#28a745] hover:bg-[#218838] text-white py-3 rounded-xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all"
                    >
                        Depositar Agora
                    </button>
                </div>
            ) : isCooldown ? (
                <div className="animate-in fade-in">
                    <p className="text-xs text-white/50 uppercase font-bold mb-2">Próximo giro em:</p>
                    <div className="text-4xl font-black text-white font-mono tracking-widest mb-4">
                        {timeLeft || "Calculando..."}
                    </div>
                    <button 
                        disabled
                        className="w-full bg-[#2c2d30] text-white/30 py-3 rounded-xl font-black uppercase tracking-widest cursor-not-allowed"
                    >
                        Volte Amanhã
                    </button>
                </div>
            ) : (
                <div className="animate-in fade-in">
                    <p className="text-xs text-white/50 mb-4">Gire a roleta para ganhar voos grátis ou saldo bônus.</p>
                    <button 
                        onClick={handleSpin}
                        disabled={spinning}
                        className="w-full bg-[#e51a31] hover:bg-[#ff1f3a] disabled:bg-gray-700 disabled:cursor-wait text-white py-4 rounded-xl font-black uppercase tracking-widest shadow-[0_5px_20px_rgba(229,26,49,0.3)] transition-all active:scale-95"
                    >
                        {spinning ? 'Girando...' : 'GIRAR AGORA'}
                    </button>
                </div>
            )}
        </div>

      </div>
    </div>
  );
};

export default DailyWheelModal;
