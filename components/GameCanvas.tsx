
import React, { useMemo, useEffect, useState, useRef } from 'react';
import { GameHistory, GameStatus, UserStats, Mission } from '../types';
import AIPredictor from './AIPredictor';
import BankrollStatus from './BankrollStatus';

interface GameCanvasProps {
  status: GameStatus;
  multiplier: number;
  countdown: number;
  history: GameHistory[];
  stats?: {
    count: number;
    amount: number;
    wins: number;
    winnersCount: number;
  };
  isSubscribed?: boolean;
  onOpenUpgrade?: () => void;
  userStats?: UserStats; // Adicionado para passar status da banca
  trackedMission?: Mission; // Novo
}

const FlamengoIcon = () => (
  <svg width="22" height="26" viewBox="0 0 60 70" className="drop-shadow-[0_0_8px_rgba(229,26,49,0.3)]">
    <path d="M0,5 Q0,0 5,0 L55,0 Q60,0 60,5 L60,45 Q30,70 0,45 Z" fill="#e51a31" />
    <rect x="0" y="12" width="60" height="8" fill="#000" />
    <rect x="0" y="28" width="60" height="8" fill="#000" />
    <rect x="0" y="44" width="60" height="8" fill="#000" />
    <text x="30" y="38" textAnchor="middle" fill="white" fontWeight="900" fontSize="18" fontFamily="serif">CRF</text>
  </svg>
);

const MissionHUD: React.FC<{ mission: Mission }> = ({ mission }) => {
    const progress = Math.min(100, (mission.current / mission.target) * 100);
    // Visual mais "glassy" e menos intrusivo (smaller, transparent bg)
    const barColor = mission.tier === 'premium' ? 'from-[#913ef2] to-[#5b0ca8]' : 'from-[#28a745] to-[#1e7e34]';

    return (
        <div className="absolute top-16 right-4 z-40 bg-black/40 backdrop-blur-md rounded-lg border border-white/5 p-2 w-36 shadow-lg animate-in fade-in slide-in-from-right-2 duration-300">
            <div className="flex justify-between items-center mb-1">
                <span className="text-[7px] font-bold uppercase text-white/50 tracking-wider truncate max-w-[70%]">
                    {mission.title}
                </span>
                <span className="text-[7px] font-black text-white tabular-nums">
                    {Math.floor(mission.current)}/{mission.target}
                </span>
            </div>
            <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                <div 
                    className={`h-full bg-gradient-to-r ${barColor} transition-all duration-500`}
                    style={{ width: `${progress}%` }}
                />
            </div>
            {mission.minMultiplier && mission.minMultiplier > 0 && (
                <div className="flex items-center gap-1 mt-1 text-[6px] text-white/30 uppercase">
                    <div className="w-1 h-1 rounded-full bg-[#d97d1b]" />
                    Min: {mission.minMultiplier.toFixed(2)}x
                </div>
            )}
        </div>
    );
};

const GameCanvas: React.FC<GameCanvasProps> = ({ 
    status, 
    multiplier, 
    countdown, 
    stats, 
    history, 
    isSubscribed = false, 
    onOpenUpgrade = () => {},
    userStats,
    trackedMission
}) => {
  const [isShaking, setIsShaking] = useState(false);
  const [time, setTime] = useState(0);
  const [crashTimeElapsed, setCrashTimeElapsed] = useState(0);
  const [showHud, setShowHud] = useState(true); // Toggle para visibilidade IA/Meta
  
  const gridRef = useRef<HTMLDivElement>(null);
  const requestRef = useRef<number>(null);
  const offsetRef = useRef({ x: 0, y: 0 });
  const prevStatusRef = useRef<GameStatus>(status);
  const crashStartTimeRef = useRef<number | null>(null);
  const flightStartTimeRef = useRef<number | null>(null);
  
  const lastFlightPositionRef = useRef({ x: 160, y: 500, rotation: 0 });

  useEffect(() => {
    if (status === GameStatus.FLYING && prevStatusRef.current !== GameStatus.FLYING) {
        flightStartTimeRef.current = Date.now();
    }
    if (prevStatusRef.current === GameStatus.FLYING && status === GameStatus.CRASHED) {
      setIsShaking(true);
      crashStartTimeRef.current = Date.now();
      setTimeout(() => setIsShaking(false), 500);
    }
    
    if (status === GameStatus.WAITING) {
      crashStartTimeRef.current = null;
      flightStartTimeRef.current = null;
      setCrashTimeElapsed(0);
    }

    prevStatusRef.current = status;
  }, [status]);

  useEffect(() => {
    const animate = (t: number) => {
      setTime(t);
      
      let speed = 0.15;
      if (status === GameStatus.FLYING) {
        const speedMultiplier = 1 + Math.log10(multiplier) * 1.5;
        speed = 2.2 * speedMultiplier;
      } else if (status === GameStatus.CRASHED) {
        speed = 0.8;
        if (crashStartTimeRef.current) {
          setCrashTimeElapsed((Date.now() - crashStartTimeRef.current) / 1000);
        }
      }

      offsetRef.current.x = (offsetRef.current.x + speed) % 1600;
      offsetRef.current.y = (offsetRef.current.y - speed * 0.3) % 1600;

      if (gridRef.current) {
        gridRef.current.style.setProperty('--grid-x', `${-offsetRef.current.x}px`);
        gridRef.current.style.setProperty('--grid-y', `${-offsetRef.current.y}px`);
      }
      
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [status, multiplier]);

  const width = 1000;
  const height = 600; 
  const startX = 160; 
  const floorY = 500;
  const maxX = width - 150;
  const minY = 220;

  const isWaiting = status === GameStatus.WAITING;
  const isFlying = status === GameStatus.FLYING;
  const isCrashed = status === GameStatus.CRASHED;
  
  let flightTimeElapsed = 0;
  if (status === GameStatus.FLYING && flightStartTimeRef.current) {
      flightTimeElapsed = (Date.now() - flightStartTimeRef.current) / 1000;
  }

  const progress = Math.min(1, Math.log10(multiplier) / Math.log10(150));
  
  let planeX = startX;
  let planeY = floorY;
  let rotation = 0;
  let cruisingOscillation = 0;

  if (isFlying) {
    const takeoffSpeed = 250; 
    const timeBasedX = takeoffSpeed * flightTimeElapsed;
    const multiplierBasedX = (width - 400) * Math.pow(progress, 0.7);
    const calculatedX = startX + Math.max(timeBasedX, multiplierBasedX);

    const takeoffAscentRate = 150;
    const timeBasedY = takeoffAscentRate * Math.pow(Math.max(0, flightTimeElapsed - 0.3), 1.5);
    const multiplierBasedY = (height - 300) * Math.pow(progress, 0.85);
    const calculatedY = floorY - Math.max(timeBasedY, multiplierBasedY);

    planeX = Math.min(maxX, calculatedX);
    planeY = Math.max(minY, calculatedY);

    if (calculatedY < minY) {
      cruisingOscillation = Math.sin(time / 450) * 10;
    }
    planeY += cruisingOscillation;

    rotation = -5 - Math.min(25, (planeY < floorY - 5 ? (progress * 20) + (flightTimeElapsed * 2) : 0));
    
    lastFlightPositionRef.current = { x: planeX, y: planeY, rotation };

  } else if (isCrashed) {
    const startCrashX = lastFlightPositionRef.current.x;
    const startCrashY = lastFlightPositionRef.current.y;
    const elapsed = crashTimeElapsed;

    planeX = startCrashX + (elapsed * 2000); 
    planeY = startCrashY - (elapsed * 1000); 
    rotation = lastFlightPositionRef.current.rotation - (elapsed * 50); 
  }
  
  const bobbing = (isFlying || isWaiting) ? (Math.sin(time / 250) * (isWaiting ? 1.5 : 6)) : 0;
  const vibration = isFlying ? (Math.sin(time / 10) * (0.5 + progress * 2)) : 0;

  let curvePath = '';
  let areaPath = '';
  
  if (isFlying && multiplier > 1.00) {
    const finalPathY = planeY; 
    const cp1x = startX + (planeX - startX) * 0.5;
    const cp1y = floorY;
    const cp2x = startX + (planeX - startX) * 0.8;
    const cp2y = floorY - (floorY - finalPathY) * 0.2;
    curvePath = `M ${startX} ${floorY} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${planeX} ${finalPathY}`;
    areaPath = `${curvePath} L ${planeX} ${floorY} Z`;
  } 

  const isRefueling = isWaiting;
  const finalPlaneY = isCrashed ? planeY : planeY + bobbing + vibration;
  const finalPlaneRotation = rotation;

  return (
    <div className={`relative w-full h-full bg-[#050505] flex items-center justify-center overflow-hidden select-none transition-colors duration-1000 ${isCrashed ? 'bg-[#150000]' : ''} ${isShaking ? 'animate-canvas-shake' : ''}`}>
      
      {/* HUD Controls (Eye Toggle) */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50">
          <button 
            onClick={() => setShowHud(!showHud)}
            className="p-1.5 rounded-full bg-black/40 border border-white/10 text-white/30 hover:text-white transition-colors"
            title={showHud ? "Ocultar HUD" : "Mostrar HUD"}
          >
              {showHud ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg>
              ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></svg>
              )}
          </button>
      </div>

      {/* Esquerda: IA Preditiva */}
      {showHud && (
          <AIPredictor 
            status={status} 
            history={history} 
            isSubscribed={isSubscribed} 
            onOpenUpgrade={onOpenUpgrade}
          />
      )}

      {/* Direita: Meta Diária */}
      {showHud && userStats && (
          <BankrollStatus 
            stats={userStats}
            isSubscribed={isSubscribed}
            onOpenManager={onOpenUpgrade}
          />
      )}

      {/* Direita (Abaixo da Meta): Missão Ativa */}
      {showHud && trackedMission && (
          <MissionHUD mission={trackedMission} />
      )}
      
      <div className="absolute inset-0 pointer-events-none">
        <div 
          className="absolute inset-0 opacity-10 transition-all duration-1000"
          style={{
            background: isFlying 
              ? `radial-gradient(circle at ${40 + progress * 20}% ${60 - progress * 30}%, #e51a31 0%, transparent 60%)` 
              : 'radial-gradient(circle at 50% 50%, #1a1a1a 0%, transparent 80%)'
          }}
        />
      </div>

      <div ref={gridRef} className="absolute inset-0 pointer-events-none">
        <div 
          className="absolute inset-[-150%] opacity-10 transition-opacity duration-1000" 
          style={{ 
            backgroundImage: `linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)`, 
            backgroundSize: '120px 120px',
            backgroundPosition: 'var(--grid-x) var(--grid-y)',
          }} 
        />
      </div>
      
      {(isWaiting || isFlying) && stats && stats.count > 0 && (
        <div className="absolute bottom-4 right-4 z-40 bg-black/40 backdrop-blur-md rounded-full border border-white/10 px-4 py-2 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 duration-300 shadow-lg">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-white/50">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
            <circle cx="9" cy="7" r="4"/>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
            <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
          </svg>
          <div className="flex flex-col text-right">
            <span className="text-sm font-black text-white leading-none tabular-nums">
              { isWaiting ? stats.count : stats.count - stats.winnersCount }
            </span>
            <span className="text-[8px] font-bold text-white/40 uppercase tracking-wider leading-none">
              { isWaiting ? 'Jogadores' : 'No Voo' }
            </span>
          </div>
          { isFlying && stats.winnersCount > 0 && (
              <>
                  <div className="h-5 w-px bg-white/10" />
                  <div className="flex flex-col text-right">
                      <span className="text-sm font-black text-[#d97d1b] leading-none tabular-nums">
                          {stats.winnersCount}
                      </span>
                      <span className="text-[8px] font-bold text-[#d97d1b]/60 uppercase tracking-wider leading-none">
                          Sacou
                      </span>
                  </div>
              </>
          )}
        </div>
      )}

      <div className="z-30 text-center select-none pointer-events-none absolute w-full px-4 flex flex-col items-center">
        {isWaiting && (
          <div className="flex flex-col items-center gap-4 animate-in fade-in zoom-in duration-500">
            <div className="flex items-center gap-3 py-1.5 px-5 rounded-full bg-black/40 border border-white/10 backdrop-blur-md shadow-lg">
               <FlamengoIcon />
               <div className="h-3 w-[1px] bg-white/20 mx-1" />
               <div className="flex items-center font-black text-lg italic tracking-tighter uppercase">
                  <span className="text-[#e51a31]">Aero</span>
                  <span className="text-white">FLA</span>
               </div>
            </div>

            <div className="flex flex-col items-center">
               <p className="text-white/20 font-black text-[8px] uppercase tracking-[0.4em] mb-1.5">Aguardando próxima rodada</p>
               <div className="flex items-center gap-3">
                  <div className="text-white font-black text-3xl italic tabular-nums drop-shadow-lg">
                     {(countdown/1000).toFixed(1)}s
                  </div>
                  <div className="w-24 h-1 bg-white/5 rounded-full overflow-hidden relative border border-white/5">
                     <div 
                       className="h-full bg-[#e51a31] transition-all duration-100 ease-linear shadow-[0_0_8px_rgba(229,26,49,0.5)]"
                       style={{ width: `${(countdown / 5000) * 100}%` }}
                     />
                  </div>
               </div>
            </div>
          </div>
        )}

        {isFlying && (
          <div className="flex flex-col items-center justify-center">
            <h1 className="text-white text-7xl md:text-9xl font-black italic tracking-tighter drop-shadow-[0_0_20px_rgba(229,26,49,0.35)]">
                {multiplier.toFixed(2)}x
            </h1>
          </div>
        )}

        {isCrashed && (
          <div className="flex flex-col items-center justify-center animate-in zoom-in duration-300">
            <h2 className="text-[#e51a31] text-4xl md:text-5xl font-black uppercase italic tracking-tighter mb-1 drop-shadow-[0_0_30px_rgba(229,26,49,0.6)]">
              VOOU PARA LONGE!
            </h2>
            <div className="text-white text-7xl md:text-8xl font-black italic opacity-80">
              {multiplier.toFixed(2)}x
            </div>
          </div>
        )}
      </div>

      <svg 
        className="absolute inset-0 w-full h-full pointer-events-none z-10" 
        viewBox={`0 0 ${width} ${height}`} 
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="planeBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff2e48" />
            <stop offset="50%" stopColor="#e51a31" />
            <stop offset="100%" stopColor="#a30014" />
          </linearGradient>
          <filter id="neonGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e51a31" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#e51a31" stopOpacity="0" />
          </linearGradient>
        </defs>

        {isRefueling && (
          <g className="animate-in fade-in duration-500">
            {/* Unidade Técnica de Abastecimento (Caminhão/Box) */}
            <g transform="translate(40, 520)">
              <rect x="0" y="0" width="80" height="30" rx="4" fill="#141516" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <rect x="60" y="-8" width="30" height="35" rx="3" fill="#0c0d0e" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              <rect x="5" y="-12" width="50" height="15" rx="7" fill="#e51a31" stroke="#8b0010" strokeWidth="0.5" />
              <text x="30" y="-2" fill="white" fontSize="6" fontWeight="900" textAnchor="middle" opacity="0.6">GASOLINA</text>
              <circle cx="15" cy="30" r="6" fill="#000" />
              <circle cx="75" cy="30" r="6" fill="#000" />
            </g>
            {/* Mangueira de combustível animada */}
            <path 
              d={`M 110 530 Q 135 540, ${planeX - 45} ${planeY + 12 + bobbing}`} 
              fill="none" 
              stroke="#e51a31" 
              strokeWidth="2" 
              strokeDasharray="4,6" 
              strokeLinecap="round"
              opacity="0.4"
            >
              <animate attributeName="stroke-dashoffset" from="10" to="0" dur="0.5s" repeatCount="indefinite" />
            </path>
            <path 
              d={`M 110 530 Q 135 540, ${planeX - 45} ${planeY + 12 + bobbing}`} 
              fill="none" 
              stroke="#000" 
              strokeWidth="1" 
              opacity="0.2"
            />
          </g>
        )}

        {!isCrashed && (
           <ellipse 
              cx={planeX - 10} cy={floorY + 25} rx={50 * (1 - progress * 0.5)} ry={8 * (1 - progress * 0.5)} 
              fill="rgba(0,0,0,0.3)" filter="blur(8px)"
           />
        )}

        {areaPath && (
          <path
            d={areaPath}
            fill="url(#areaGradient)"
            filter="url(#neonGlow)"
            opacity={0.6}
          />
        )}

        {curvePath && (
          <g>
              <path 
                  d={curvePath} 
                  fill="none" 
                  stroke="#e51a31" 
                  strokeWidth="12" 
                  strokeLinecap="round" 
                  strokeOpacity="0.4" 
                  filter="url(#neonGlow)" 
              />
              <path 
                  d={curvePath} 
                  fill="none" 
                  stroke="#ff6b81" 
                  strokeWidth="3" 
                  strokeLinecap="round"
              />
              <path 
                  d={curvePath} 
                  fill="none" 
                  stroke="white" 
                  strokeWidth="1" 
                  strokeLinecap="round"
                  strokeOpacity="0.7"
              />
          </g>
        )}

        <g 
          transform={`translate(${planeX}, ${finalPlaneY}) rotate(${finalPlaneRotation}) scale(${1.1 + progress * 0.15})`}
          className={isWaiting ? 'animate-in zoom-in fade-in duration-300' : ''}
        >
          <path d="M-55,-5 L-85,-5 L-100,-35 L-75,-35 Z" fill="#e51a31" stroke="#8b0010" strokeWidth="1" />
          <path d="M-60,0 L-5,-8 L55,-12 L75,-2 L82,0 L75,2 L55,12 L-5,8 L-60,0 Z" fill="url(#planeBody)" stroke="#4d0007" strokeWidth="0.5" />
          <path d="M15,-10 C20,-22 45,-22 60,-10 L58,-10 C50,-15 25,-15 20,-10 Z" fill="#75dfff" stroke="#000" strokeWidth="0.5" />
          <path d="M5,2 L-30,48 L10,48 L25,2 Z" fill="#e51a31" stroke="#8b0010" strokeWidth="1" />
          
          <g transform="translate(82,0)">
            <ellipse rx="2" ry="55" fill="rgba(255,255,255,0.25)">
              <animate attributeName="opacity" values="0.1;0.4;0.1" dur="0.04s" repeatCount="indefinite" />
            </ellipse>
            <line x1="0" y1="-55" x2="0" y2="55" stroke="white" strokeWidth="1" opacity="0.4">
              <animateTransform attributeName="transform" type="rotate" from="0 0 0" to="360 0 0" dur="0.03s" repeatCount="indefinite" />
            </line>
            <circle r="4" fill="#333" />
          </g>
        </g>
      </svg>
    </div>
  );
};

export default GameCanvas;
