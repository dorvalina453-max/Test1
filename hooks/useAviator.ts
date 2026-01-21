
import { useState, useEffect, useCallback, useRef } from 'react';
import { GameStatus, GameHistory } from '../types';
import { WAIT_TIME, TICK_RATE } from '../constants';

// Helper para hashing SHA-256
async function sha256(message: string) {
  const msgBuffer = new TextEncoder().encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

export const useAviator = (rtp: number = 97) => {
  const [status, setStatus] = useState<GameStatus>(GameStatus.WAITING);
  const [multiplier, setMultiplier] = useState(1.00);
  const [history, setHistory] = useState<GameHistory[]>([]);
  const [countdown, setCountdown] = useState(WAIT_TIME);
  const [nextRoundServerSeedHash, setNextRoundServerSeedHash] = useState('');
  
  const crashPointRef = useRef(1.00);
  const forcedCrashPointRef = useRef<number | null>(null); // Controle Admin
  
  const startTimeRef = useRef(0);
  const currentSeedsRef = useRef({ server: '', client: 'AeroFla-Client-Seed-1', round: 0, hash: '' });
  const nextServerSeedRef = useRef('');
  const hasRecordedRound = useRef(false);

  // Função para o Admin forçar o resultado da próxima rodada
  const setNextRoundResult = useCallback((val: number) => {
    forcedCrashPointRef.current = val;
  }, []);

  // Função para o Admin forçar Crash imediato
  const forceCrashNow = useCallback(() => {
    if (status === GameStatus.FLYING) {
      crashPointRef.current = multiplier; // Crashar no valor atual
    }
  }, [status, multiplier]);

  const prepareNextRound = useCallback(async () => {
    const serverSeed = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    nextServerSeedRef.current = serverSeed;
    const hash = await sha256(serverSeed);
    setNextRoundServerSeedHash(hash);
  }, []);

  useEffect(() => {
    prepareNextRound();
  }, [prepareNextRound]);

  const generateCrashPoint = useCallback(async () => {
    // Se o admin definiu um valor, usa ele
    if (forcedCrashPointRef.current !== null) {
        const val = forcedCrashPointRef.current;
        forcedCrashPointRef.current = null; // Reseta para o próximo ser aleatório
        
        // Mock seeds para consistência visual
        currentSeedsRef.current = { 
            server: "ADMIN_FORCED", 
            client: "ADMIN", 
            round: Date.now(), 
            hash: "forced_result_hash" 
        };
        return val;
    }

    const serverSeed = nextServerSeedRef.current; 
    const clientSeed = "AeroFla-JS-Demo";
    const roundId = Date.now().toString();
    
    const combined = `${serverSeed}-${clientSeed}-${roundId}`;
    const hash = await sha256(combined);
    
    const hex = hash.substring(0, 8);
    const intValue = parseInt(hex, 16);
    const maxInt = 0xFFFFFFFF;
    const floatValue = intValue / maxInt;
    
    // Lógica Ajustada pelo RTP (Return to Player)
    // O RTP define a "vantagem da casa". 
    // Em termos simples: Multiplicador = (RTP/100) / (1 - random)
    // Se RTP é 97%, modifier é 0.97. Se RTP é 50%, modifier é 0.50 (crashes mais baixos)
    
    const houseEdge = (100 - rtp) / 100; // Ex: 3% = 0.03
    
    // Chance de Crash Instantâneo (1.00x)
    // Se o floatValue for menor que a vantagem da casa, crasha instantaneamente.
    if (floatValue < houseEdge) {
      currentSeedsRef.current = { server: serverSeed, client: clientSeed, round: parseInt(roundId), hash: hash };
      return 1.00;
    }

    // Calculo padrão ajustado pelo modifier do RTP
    // Fórmula base: 0.99 / (1 - floatValue)
    // Ajustamos o 0.99 baseado no RTP.
    const rtpModifier = rtp / 100;
    let cp = Math.max(1.00, rtpModifier / (1 - floatValue));
    
    cp = Math.min(cp, 1000000);

    currentSeedsRef.current = { 
      server: serverSeed, 
      client: clientSeed, 
      round: parseInt(roundId), 
      hash: hash 
    };
    
    return cp;
  }, [rtp]); // Recalcula se o RTP mudar

  const startNewGame = useCallback(async () => {
    crashPointRef.current = await generateCrashPoint();
    await prepareNextRound(); 
    setMultiplier(1.00);
    hasRecordedRound.current = false;
    setStatus(GameStatus.FLYING);
    startTimeRef.current = Date.now();
  }, [generateCrashPoint, prepareNextRound]);

  const resetGame = useCallback(() => {
    setStatus(GameStatus.WAITING);
    setCountdown(WAIT_TIME);
  }, []);

  useEffect(() => {
    let interval: any;

    if (status === GameStatus.FLYING) {
      interval = setInterval(() => {
        const now = Date.now();
        const elapsed = (now - startTimeRef.current) / 1000;
        const nextMultiplier = Math.pow(1.12, elapsed);
        
        if (nextMultiplier >= crashPointRef.current) {
          const finalCP = crashPointRef.current;
          
          if (!hasRecordedRound.current) {
            hasRecordedRound.current = true;
            setMultiplier(finalCP);
            setStatus(GameStatus.CRASHED);
            
            setHistory(prev => {
              const roundIdStr = currentSeedsRef.current.round.toString();
              if (prev.some(h => h.roundId === roundIdStr)) return prev;

              const newEntry = { 
                multiplier: finalCP, 
                color: finalCP < 2 ? '#34b1e2' : finalCP < 10 ? '#913ef2' : '#c111d7',
                hash: currentSeedsRef.current.hash,
                serverSeed: currentSeedsRef.current.server,
                clientSeed: currentSeedsRef.current.client,
                roundId: roundIdStr
              };
              return [newEntry, ...prev].slice(0, 100);
            });
            
            setTimeout(resetGame, 3000);
            clearInterval(interval);
          }
        } else {
          setMultiplier(nextMultiplier);
        }
      }, TICK_RATE);
    } else if (status === GameStatus.WAITING) {
      interval = setInterval(() => {
        setCountdown(prev => {
          if (prev <= 100) {
            clearInterval(interval);
            startNewGame();
            return 0;
          }
          return prev - 100;
        });
      }, 100);
    }

    return () => clearInterval(interval);
  }, [status, startNewGame, resetGame]);

  return { 
    status, 
    multiplier, 
    history, 
    countdown, 
    nextRoundServerSeedHash,
    setNextRoundResult, // Admin Func
    forceCrashNow // Admin Func
  };
};
