
import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { GameStatus, Bet, LiveBet, GameHistory, UserStats, Transaction, Mission, GameEvent, Achievement, AppNotification, UserProfile, FreeFlightTransaction, WheelPrize, BankrollPlan, PlanHistoryEntry } from './types';
import { useAviator } from './hooks/useAviator';
import { INITIAL_CASH } from './constants';
import GameCanvas from './components/GameCanvas';
import BetControl from './components/BetControl';
import HistoryBar from './components/HistoryBar';
import Sidebar from './components/Sidebar';
import TopBanner from './components/TopBanner';
import FairnessModal from './components/FairnessModal';
import FullHistoryModal from './components/FullHistoryModal';
import { sounds } from './utils/sounds';
import WalletModal from './components/WalletModal';
import FanPage from './components/FanPage';
import SideMenu from './components/SideMenu';
import ProfileModal from './components/ProfileModal';
import MissionsModal from './components/MissionsModal';
import RankingsModal from './components/RankingsModal';
import EventsModal from './components/EventsModal';
import TournamentsModal from './components/TournamentsModal';
import AchievementsModal from './components/AchievementsModal';
import AuthModal from './components/AuthModal';
import AdminPanel from './components/admin/AdminPanel';
import DailyWheelModal from './components/DailyWheelModal';
import FreeFlightsModal from './components/FreeFlightsModal';
import NotificationsModal from './components/NotificationsModal';
import BankrollManagerModal from './components/BankrollManagerModal';
import SubscriptionModal from './components/SubscriptionModal'; // Importado

const MOCK_USERS_INITIAL = [
  { id: 1, username: 'Torcedor_CRF', balance: 3000.00, role: 'user', status: 'active' }, // Usuário "Real"
  { id: 2, username: 'MestreDoAero', balance: 15420.50, role: 'vip', status: 'active' },
  { id: 3, username: 'UrubuRei', balance: 12100.00, role: 'user', status: 'active' },
  { id: 4, username: 'Bot_Teste_01', balance: 50.00, role: 'bot', status: 'banned' },
];

const INITIAL_EVENTS: GameEvent[] = [
  { id: 'e1', title: 'Chuva de PIX', description: 'Bônus aleatórios.', prizePool: 'R$ 10.000', endsIn: '2d 12h', status: 'upcoming', bannerGradient: 'from-[#28a745] to-[#1e7e34]', participants: 5300, minEntry: 0 }
];

const INITIAL_TOURNAMENTS: GameEvent[] = [
  { id: 't1', title: 'Copa dos Multiplicadores', description: 'Maior multiplicador vence.', prizePool: 'R$ 50.000', endsIn: '04h 20m', status: 'live', bannerGradient: 'from-[#e51a31] to-[#8b0010]', participants: 12450, minEntry: 10 }
];

const INITIAL_WHEEL_PRIZES: WheelPrize[] = [
  { id: 1, label: '1 Voo', type: 'flight', amount: 1, color: '#e51a31', text: 'white', probability: 20 },
  { id: 2, label: 'R$ 2.00', type: 'balance', amount: 2, color: '#141516', text: 'white', probability: 20 },
  { id: 3, label: '3 Voos', type: 'flight', amount: 3, color: '#e51a31', text: 'white', probability: 15 },
  { id: 4, label: 'R$ 5.00', type: 'balance', amount: 5, color: '#141516', text: 'white', probability: 10 },
  { id: 5, label: '5 Voos', type: 'flight', amount: 5, color: '#e51a31', text: 'white', probability: 5 },
  { id: 6, label: 'R$ 10.00', type: 'balance', amount: 10, color: '#d97d1b', text: 'black', probability: 5 },
  { id: 7, label: '10 Voos', type: 'flight', amount: 10, color: '#e51a31', text: 'white', probability: 2 },
  { id: 8, label: 'Tente Novamente', type: 'none', amount: 0, color: '#333333', text: 'gray', probability: 23 },
];

const generateNewMission = (level: number, existingIds: string[]): Mission => {
    const types = ['bets_count', 'total_wager', 'multiplier_hit'] as const;
    const type = types[Math.floor(Math.random() * types.length)];
    const difficulty = 1 + (level * 0.05); 
    const rewardType = Math.floor(Math.random() * 3);
    const hasMinMultiplier = Math.random() < 0.2;
    const minMultiplierVal = hasMinMultiplier ? parseFloat((1.5 + Math.random()).toFixed(2)) : 0;
    
    // 30% chance de ser Premium (se nível > 5)
    const tier = (level > 5 && Math.random() > 0.7) ? 'premium' : 'free';

    let mission: Mission = {
        id: `m-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        title: '',
        description: '',
        target: 0,
        current: 0,
        rewardFlights: 0,
        rewardXP: 0,
        rewardBalance: 0, 
        minMultiplier: minMultiplierVal,
        type: type,
        tier: tier,
        completed: false,
        rewardClaimed: false,
        accepted: false // Default
    };

    const multiplierReward = tier === 'premium' ? 2 : 1; 

    if (rewardType === 0 || rewardType === 2) mission.rewardFlights = Math.max(1, Math.floor(5 * difficulty * multiplierReward));
    if (rewardType === 1 || rewardType === 2) mission.rewardXP = Math.floor(200 * difficulty * multiplierReward);

    switch (type) {
        case 'bets_count':
            mission.target = Math.floor(10 * difficulty);
            mission.title = tier === 'premium' ? 'Piloto de Elite' : 'Piloto Dedicado';
            mission.description = minMultiplierVal > 0 ? `Faça ${mission.target} apostas com saque acima de ${minMultiplierVal}x.` : `Faça ${mission.target} apostas.`;
            break;
        case 'total_wager':
            mission.target = Math.floor(100 * difficulty);
            mission.title = tier === 'premium' ? 'Investidor VIP' : 'Investidor da Gávea';
            mission.description = minMultiplierVal > 0 ? `Aposte R$ ${mission.target} total (saques > ${minMultiplierVal}x contam).` : `Aposte um total de R$ ${mission.target}.`;
            break;
        case 'multiplier_hit':
            const multTarget = Math.min(20, 2 + Math.floor(Math.random() * 5) + Math.floor(level / 50));
            mission.target = multTarget; 
            mission.title = tier === 'premium' ? 'Caçador de Lendas' : 'Caçador de Velas';
            mission.description = `Saque com multiplicador acima de ${multTarget.toFixed(2)}x.`;
            mission.minMultiplier = 0; 
            break;
    }
    return mission;
};

const getFlightsForLevel = (lvl: number) => {
    if (lvl <= 100) return 5 + (lvl * 2);
    return 205 + ((lvl - 100) * 5);
};

const App: React.FC = () => {
  // Global Game Settings
  const [rtp, setRtp] = useState(97); 
  const [houseBankroll, setHouseBankroll] = useState(15420000.00); 

  const { status, multiplier, history, countdown, nextRoundServerSeedHash, forceCrashNow, setNextRoundResult } = useAviator(rtp);
  const [balance, setBalance] = useState(INITIAL_CASH);
  const [isSpectator, setIsSpectator] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  
  // Auth State
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showFanPage, setShowFanPage] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [currentUsername, setCurrentUsername] = useState("Torcedor_CRF");
  const [userAvatar, setUserAvatar] = useState("https://api.dicebear.com/7.x/avataaars/svg?seed=FlamengoFan10&backgroundColor=b6e3f4");
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  const [userProfile, setUserProfile] = useState<UserProfile>({
      fullName: '', cpf: '', email: 'torcedor@flamengo.com.br', phone: '', withdrawalPin: null, bankName: ''
  });

  // Real User Stats & History
  const [userStats, setUserStats] = useState<UserStats>({
    totalWagered: 0,
    maxMult: 0,
    totalRounds: 0,
    totalWins: 0,
    freeFlights: 0,
    lastSpinTime: 0, 
    lastDepositTime: Date.now() - (8 * 24 * 60 * 60 * 1000), 
    lastClaimedLevel: 0, 
    subscriptionExpiresAt: 0, 
    autoRenewSubscription: true,
    bankrollPlans: [],
    activePlanId: null, 
    activePlanIds: { slot1: null, slot2: null } 
  });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [freeFlightHistory, setFreeFlightHistory] = useState<FreeFlightTransaction[]>([]); 

  const [xp, setXp] = useState(1200); 
  const [claimedAchievements, setClaimedAchievements] = useState<string[]>([]); 
  
  const [betMode, setBetMode] = useState<'manual' | 'auto' | 'manager'>('manual');

  const [appNotifications, setAppNotifications] = useState<AppNotification[]>([
      { id: 'n1', title: 'Bem-vindo ao AeroFLA!', message: 'Complete missões diárias para ganhar voos grátis.', type: 'system', timestamp: Date.now(), read: false }
  ]);
  
  const MAX_LEVEL = 990;
  const level = Math.min(MAX_LEVEL, Math.floor(xp / 1000) + 1);
  const nextLevelXp = (level) * 1000;
  const prevLevelRef = useRef(level);

  const [missions, setMissions] = useState<Mission[]>([
      generateNewMission(1, []), generateNewMission(1, ['skip']), generateNewMission(1, ['skip', 'skip'])
  ]);
  const [trackedMissionId, setTrackedMissionId] = useState<string | null>(null); // State para missão no HUD

  const [events, setEvents] = useState<GameEvent[]>(INITIAL_EVENTS);
  const [tournaments, setTournaments] = useState<GameEvent[]>(INITIAL_TOURNAMENTS);
  const [wheelPrizes, setWheelPrizes] = useState<WheelPrize[]>(INITIAL_WHEEL_PRIZES); 
  
  const [usersDb, setUsersDb] = useState(MOCK_USERS_INITIAL);
  const [pendingWithdrawals, setPendingWithdrawals] = useState<Transaction[]>([]); 

  // Helpers
  const handleAddNotification = (title: string, message: string, type: AppNotification['type']) => {
      setAppNotifications(prev => [{
          id: `n-${Date.now()}-${Math.random()}`, title, message, type, timestamp: Date.now(), read: false
      }, ...prev]);
  };

  const handleUpdateAvatar = (newUrl: string) => {
      setUserAvatar(newUrl);
      handleAddNotification("Perfil Atualizado", "Sua foto de perfil foi alterada com sucesso.", "system");
  };

  const handleUpdateProfile = (newProfile: Partial<UserProfile>) => {
      setUserProfile(prev => ({ ...prev, ...newProfile }));
      handleAddNotification("Dados Salvos", "Suas informações foram atualizadas com sucesso.", "system");
  };

  const handleMarkAllRead = () => setAppNotifications(prev => prev.map(n => ({...n, read: true})));
  const handleClearNotifications = () => setAppNotifications([]);

  useEffect(() => {
      if (level > prevLevelRef.current) {
          handleAddNotification("Level Up!", `Você atingiu o nível ${level}! Vá ao seu perfil para COLETAR seus Voos Grátis.`, "reward");
          if (!showFanPage) sounds.playCashout(); 
      }
      prevLevelRef.current = level;
  }, [level, showFanPage]);

  const handleClaimLevelReward = (lvlToClaim: number) => {
      if (lvlToClaim > level || lvlToClaim <= userStats.lastClaimedLevel) return;
      const rewardFlights = getFlightsForLevel(lvlToClaim);
      setUserStats(prev => ({ ...prev, freeFlights: prev.freeFlights + rewardFlights, lastClaimedLevel: Math.max(prev.lastClaimedLevel, lvlToClaim) }));
      setFreeFlightHistory(prev => [{ id: `ff-${Date.now()}`, type: 'credit', amount: rewardFlights, source: `Recompensa Nível ${lvlToClaim}`, date: Date.now() }, ...prev]);
      addTransaction('reward', 0, `Nível ${lvlToClaim} Coletado: +${rewardFlights} Voos`);
      sounds.playCashout();
  };

  const [bet1, setBet1] = useState<Bet | null>(null);
  const [bet2, setBet2] = useState<Bet | null>(null);
  const [nextRoundBet1, setNextRoundBet1] = useState<{amount: number, id: string, isFreeFlight?: boolean} | null>(null);
  const [nextRoundBet2, setNextRoundBet2] = useState<{amount: number, id: string, isFreeFlight?: boolean} | null>(null);

  const [liveBets, setLiveBets] = useState<LiveBet[]>([]);
  const [selectedHistory, setSelectedHistory] = useState<GameHistory | null>(null);
  
  const [cashoutNotifications, setCashoutNotifications] = useState<{id: string, amount: number, xp: number}[]>([]);
  const [depositNotifications, setDepositNotifications] = useState<{id: string, amount: number}[]>([]);
  
  // Modal States
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);
  const [isFullHistoryOpen, setIsFullHistoryOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isMissionsModalOpen, setIsMissionsModalOpen] = useState(false);
  const [isEventsModalOpen, setIsEventsModalOpen] = useState(false);
  const [isTournamentsModalOpen, setIsTournamentsModalOpen] = useState(false);
  const [isRankingModalOpen, setIsRankingModalOpen] = useState(false);
  const [isAchievementsModalOpen, setIsAchievementsModalOpen] = useState(false);
  const [isDailyWheelOpen, setIsDailyWheelOpen] = useState(false);
  const [isFreeFlightsModalOpen, setIsFreeFlightsModalOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isBankrollModalOpen, setIsBankrollModalOpen] = useState(false); 
  const [isSubscriptionModalOpen, setIsSubscriptionModalOpen] = useState(false); // Novo State

  const lastStatusRef = useRef<GameStatus>(status);

  useEffect(() => {
      setUsersDb(prev => prev.map(u => u.id === 1 ? { ...u, balance: balance } : u));
  }, [balance]);

  // Derived Active Plans for Each Slot
  const activePlanSlot1 = useMemo(() => {
      return userStats.bankrollPlans.find(p => p.id === userStats.activePlanIds.slot1) || undefined;
  }, [userStats.bankrollPlans, userStats.activePlanIds.slot1]);

  const activePlanSlot2 = useMemo(() => {
      return userStats.bankrollPlans.find(p => p.id === userStats.activePlanIds.slot2) || undefined;
  }, [userStats.bankrollPlans, userStats.activePlanIds.slot2]);

  // Computed Achievements based on UserStats + Claimed State
  const achievements: Achievement[] = useMemo(() => {
    const list = [
      { id: 'ach1', title: 'Primeira Decolagem', description: 'Jogue sua primeira partida.', icon: <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>, unlocked: userStats.totalRounds >= 1, progress: userStats.totalRounds, total: 1, xpReward: 100 },
      // ... (other achievements)
    ];
    return list.map(item => ({ ...item, claimed: claimedAchievements.includes(item.id) }));
  }, [userStats, level, claimedAchievements]);

  const handleClaimAchievement = (id: string, xpReward: number) => {
      setClaimedAchievements(prev => [...prev, id]);
      setXp(prev => prev + xpReward);
      sounds.playCashout();
      addTransaction('reward', 0, `Conquista Resgatada (+${xpReward} XP)`);
      handleAddNotification("Conquista Desbloqueada", `Você resgatou +${xpReward} XP de uma conquista!`, "reward");
  };

  const handleWheelPrize = (type: 'balance' | 'flight', amount: number) => {
      setUserStats(s => ({...s, lastSpinTime: Date.now()}));
      if (type === 'balance') {
          setBalance(b => b + amount);
          addTransaction('reward', amount, 'Prêmio da Roleta');
          handleAddNotification("Sorte Diária", `Você ganhou R$ ${amount.toFixed(2)} na roleta!`, "success");
      } else if (type === 'flight') {
          setUserStats(s => ({...s, freeFlights: s.freeFlights + amount, lastSpinTime: Date.now()}));
          setFreeFlightHistory(prev => [{ id: `ff-wheel-${Date.now()}`, type: 'credit', amount: amount, source: 'Roleta Diária', date: Date.now() }, ...prev]);
          addTransaction('reward', 0, `Prêmio da Roleta: +${amount} Voos`);
          handleAddNotification("Sorte Diária", `Você ganhou +${amount} Voos Grátis na roleta!`, "reward");
      }
      sounds.playCashout();
  };

  const multiplierRef = useRef(multiplier);
  useEffect(() => {
    multiplierRef.current = multiplier;
    if (status === GameStatus.FLYING && !showFanPage) {
      sounds.startEngine(multiplier);
    }
  }, [multiplier, status, showFanPage]);

  // Efeito principal de ciclo de vida do jogo
  useEffect(() => {
    if (status === GameStatus.FLYING && lastStatusRef.current !== GameStatus.FLYING) {
      if (!showFanPage) sounds.startEngine(1.00);
    } else if (status === GameStatus.CRASHED && lastStatusRef.current === GameStatus.FLYING) {
      if (!showFanPage) sounds.playCrash();
      
      let lossAmountSlot1 = 0;
      let lossAmountSlot2 = 0;

      // Handle Bet 1 Loss
      if (bet1 && bet1.status === 'active') {
          setBet1({ ...bet1, status: 'lost' });
          addTransaction('bet', bet1.amount, `Aposta Perdida (Crash @ ${multiplierRef.current.toFixed(2)}x)`);
          if (!bet1.isFreeFlight) lossAmountSlot1 += bet1.amount;
      }
      
      // Handle Bet 2 Loss
      if (bet2 && bet2.status === 'active') {
          setBet2({ ...bet2, status: 'lost' });
          addTransaction('bet', bet2.amount, `Aposta Perdida (Crash @ ${multiplierRef.current.toFixed(2)}x)`);
          if (!bet2.isFreeFlight) lossAmountSlot2 += bet2.amount;
      }

      // ATUALIZAÇÃO DA GESTÃO DE BANCA EM CASO DE PERDA (DUAL SLOT)
      if (lossAmountSlot1 > 0 || lossAmountSlot2 > 0) {
          setUserStats(prev => {
              const plans = [...prev.bankrollPlans];
              
              const processLoss = (planId: string | null, loss: number) => {
                  if (!planId || loss <= 0) return;
                  const pIndex = plans.findIndex(p => p.id === planId);
                  if (pIndex !== -1) {
                      const p = plans[pIndex];
                      p.currentDayProfit -= loss;
                      // History
                      const historyEntry: PlanHistoryEntry = {
                          id: `h-${Date.now()}-${Math.random()}`,
                          timestamp: Date.now(),
                          amount: loss,
                          multiplier: multiplierRef.current,
                          profit: -loss,
                          result: 'loss'
                      };
                      p.history = [...(p.history || []), historyEntry].slice(-50);
                      plans[pIndex] = p;
                  }
              };

              processLoss(prev.activePlanIds.slot1, lossAmountSlot1);
              processLoss(prev.activePlanIds.slot2, lossAmountSlot2);
              
              return { ...prev, bankrollPlans: plans };
          });
      }

    } else if (status === GameStatus.WAITING) {
      sounds.stopEngine();
    }
    lastStatusRef.current = status;
  }, [status, showFanPage]); 

  useEffect(() => {
    sounds.setMute(isMuted);
  }, [isMuted]);

  const roundStats = useMemo(() => {
    const totalAmount = liveBets.reduce((sum, b) => sum + b.amount, 0);
    const totalWins = liveBets.reduce((sum, b) => sum + (b.payout || 0), 0);
    const winnersCount = liveBets.filter(b => b.payout).length;
    return { count: liveBets.length, amount: totalAmount, wins: totalWins, winnersCount };
  }, [liveBets]);

  useEffect(() => {
    if (status === GameStatus.WAITING) {
      setLiveBets([]);
      setBet1(null); 
      setBet2(null);
    }
  }, [status]);

  useEffect(() => {
    if (status === GameStatus.WAITING && countdown > 500) {
      const interval = setInterval(() => {
        const count = Math.floor(Math.random() * 3) + 2;
        const MOCK_NAMES = ['Ricardo', 'Mestre', 'VooAlto', 'Beatriz', 'Vinicius', 'Aviador', 'Sorte', 'Ganhador'];
        const newLiveBets: LiveBet[] = Array.from({ length: count }).map((_, idx) => ({
          id: `mock-${Date.now()}-${idx}`,
          user: MOCK_NAMES[Math.floor(Math.random() * MOCK_NAMES.length)] + Math.floor(Math.random() * 99),
          amount: Math.floor(Math.random() * 150) + 10,
        }));
        setLiveBets(prev => [...prev, ...newLiveBets].slice(-40));
      }, 600);
      return () => clearInterval(interval);
    }
  }, [status, countdown > 500]);

  useEffect(() => {
    if (status === GameStatus.FLYING) {
      const interval = setInterval(() => {
        setLiveBets(prev => prev.map(bet => {
          if (!bet.payout && Math.random() > 0.94 && !bet.isMe) {
             const m = multiplierRef.current;
             return { ...bet, multiplier: m, payout: bet.amount * m };
          }
          return bet;
        }));
      }, 800);
      return () => clearInterval(interval);
    }
  }, [status]);

  useEffect(() => {
    if (status === GameStatus.FLYING) {
      if (nextRoundBet1) { 
        processBet(1, nextRoundBet1.amount, nextRoundBet1.id, nextRoundBet1.isFreeFlight);
        setNextRoundBet1(null); 
      }
      if (nextRoundBet2) { 
        processBet(2, nextRoundBet2.amount, nextRoundBet2.id, nextRoundBet2.isFreeFlight);
        setNextRoundBet2(null); 
      }
    }
  }, [status]);

  // --- MISSIONS LOGIC --- 
  const updateMissions = (type: string, value: number, extra?: number) => {
      setMissions(prev => prev.map(m => {
          if (m.completed || !m.accepted) return m; // SÓ CONTA SE TIVER 'ACCEPTED'
          if (m.minMultiplier && m.minMultiplier > 0) {
              if (type !== 'cashout') return m; 
              if (!extra || extra < m.minMultiplier) return m; 
          }
          let newCurrent = m.current;
          if (m.type === 'bets_count') {
              if (type === 'bet' && (!m.minMultiplier || m.minMultiplier === 0)) newCurrent += 1;
              else if (type === 'cashout' && m.minMultiplier && m.minMultiplier > 0) newCurrent += 1;
          } else if (m.type === 'total_wager') {
              if (type === 'bet' && (!m.minMultiplier || m.minMultiplier === 0)) newCurrent += value;
              else if (type === 'cashout' && m.minMultiplier && m.minMultiplier > 0) newCurrent += value;
          } else if (m.type === 'multiplier_hit' && type === 'cashout') {
              if (extra && extra >= m.target) newCurrent = m.target; 
          }
          return { ...m, current: newCurrent, completed: newCurrent >= m.target };
      }));
  };

  const handleStartMission = (missionId: string) => {
      const mission = missions.find(m => m.id === missionId);
      if(!mission || mission.accepted) return;

      if (mission.entryCost && mission.entryCost > 0) {
          if(balance < mission.entryCost) {
              alert("Saldo insuficiente para iniciar esta missão.");
              return;
          }
          setBalance(b => b - (mission.entryCost || 0));
          addTransaction('bet', mission.entryCost, `Taxa de Entrada: ${mission.title}`);
      }

      setMissions(prev => prev.map(m => m.id === missionId ? { ...m, accepted: true } : m));
      handleAddNotification("Missão Iniciada", `Você aceitou o desafio: ${mission.title}`, "info");
      setTrackedMissionId(missionId); // Auto-track on start
  };

  const handleTrackMission = (missionId: string) => {
      setTrackedMissionId(missionId);
      setIsMissionsModalOpen(false); // Fecha modal para ver o jogo
  };

  const claimMissionReward = (missionId: string) => {
      const mission = missions.find(m => m.id === missionId);
      if (!mission || !mission.completed || mission.rewardClaimed) return;
      
      let msg = 'Missão Completa: ';
      if (mission.rewardFlights > 0) {
          setUserStats(prev => ({...prev, freeFlights: prev.freeFlights + mission.rewardFlights}));
          setFreeFlightHistory(prev => [{ id: `ff-mission-${Date.now()}-${Math.random()}`, type: 'credit', amount: mission.rewardFlights, source: `Missão: ${mission.title}`, date: Date.now() }, ...prev]);
          msg += `+${mission.rewardFlights} Voos `;
      }
      if (mission.rewardXP > 0) {
          setXp(x => x + mission.rewardXP);
          msg += `+${mission.rewardXP} XP `;
      }
      // NEW: Reward Balance Logic
      if (mission.rewardBalance > 0) {
          setBalance(b => b + mission.rewardBalance);
          msg += `+R$ ${mission.rewardBalance.toFixed(2)} `;
      }

      addTransaction('reward', mission.rewardBalance, msg);
      handleAddNotification("Missão Completa", `Você completou '${mission.title}'!`, "reward");
      sounds.playCashout();
      setMissions(prev => {
          const filtered = prev.filter(m => m.id !== missionId);
          const newMission = generateNewMission(level, filtered.map(m => m.id));
          return [...filtered, newMission];
      });
      if(trackedMissionId === missionId) setTrackedMissionId(null);
  };

  const addTransaction = (type: Transaction['type'], amount: number, description: string) => {
      setTransactions(prev => [...prev, { id: `tx-${Date.now()}-${Math.random()}`, type, amount, date: Date.now(), description }].slice(-50));
  };

  const isSubscribed = useMemo(() => { return (userStats.subscriptionExpiresAt || 0) > Date.now(); }, [userStats.subscriptionExpiresAt]);

  const handleSubscriptionPurchase = (autoRenew: boolean) => {
      if (isSubscribed) {
          handleAddNotification("Já Assinante", "Sua assinatura já está ativa e válida.", "info");
          return;
      }

      const COST = 97.90; 
      if (balance >= COST) {
          setBalance(prev => prev - COST);
          const expiresAt = Date.now() + (30 * 24 * 60 * 60 * 1000); 
          setUserStats(prev => ({ ...prev, subscriptionExpiresAt: expiresAt, autoRenewSubscription: autoRenew }));
          addTransaction('subscription', COST, 'Assinatura AeroFLA Elite (30 Dias)');
          handleAddNotification("Assinatura Ativada", "Bem-vindo ao Clube Elite! IA e Gestão liberados.", "success");
          sounds.playCashout();
      }
  };

  const handleToggleAutoRenew = () => {
      setUserStats(prev => {
          const newState = !prev.autoRenewSubscription;
          handleAddNotification(
              "Renovação Automática", 
              newState ? "Ativada com sucesso." : "Desativada com sucesso.", 
              "info"
          );
          return { ...prev, autoRenewSubscription: newState };
      });
  };

  const handleUpdateBankrollPlan = (newPlan: BankrollPlan) => {
      setUserStats(prev => {
          const existingIndex = prev.bankrollPlans.findIndex(p => p.id === newPlan.id);
          let newPlans = [...prev.bankrollPlans];
          if (existingIndex >= 0) {
              newPlans[existingIndex] = newPlan;
              if (prev.activePlanIds.slot1 === newPlan.id || prev.activePlanIds.slot2 === newPlan.id) {
                  handleAddNotification("Meta Atualizada", `A meta '${newPlan.name}' foi recalculada.`, "system");
              }
          } else {
              newPlans.push(newPlan);
              handleAddNotification("Meta Criada", `Nova meta '${newPlan.name}' salva com sucesso.`, "success");
          }
          return { ...prev, bankrollPlans: newPlans };
      });
  };

  // --- NEW: ACTIVATE PLAN SLOT ---
  const handleActivateBankrollPlan = (planId: string, slot: 1 | 2 | 'disable') => {
      setUserStats(prev => {
          const newIds = { ...prev.activePlanIds };
          if (slot === 'disable') {
              if (newIds.slot1 === planId) newIds.slot1 = null;
              if (newIds.slot2 === planId) newIds.slot2 = null;
          } else if (slot === 1) {
              newIds.slot1 = planId;
          } else if (slot === 2) {
              newIds.slot2 = planId;
          }
          return { ...prev, activePlanIds: newIds };
      });
  };

  // NEW: Delete Plan Logic
  const handleDeleteBankrollPlan = (planId: string) => {
      setUserStats(prev => {
          const newPlans = prev.bankrollPlans.filter(p => p.id !== planId);
          // Remove from active slots if present
          const newActiveIds = { ...prev.activePlanIds };
          if (newActiveIds.slot1 === planId) newActiveIds.slot1 = null;
          if (newActiveIds.slot2 === planId) newActiveIds.slot2 = null;
          
          return { ...prev, bankrollPlans: newPlans, activePlanIds: newActiveIds };
      });
      handleAddNotification("Meta Excluída", "A estratégia foi removida com sucesso.", "info");
  };

  // NEW: Reset Plan Day Logic
  const handleResetBankrollPlan = (planId: string) => {
      setUserStats(prev => {
          const plans = [...prev.bankrollPlans];
          const pIndex = plans.findIndex(p => p.id === planId);
          if (pIndex !== -1) {
              plans[pIndex] = { ...plans[pIndex], currentDayProfit: 0 };
          }
          return { ...prev, bankrollPlans: plans };
      });
      handleAddNotification("Dia Reiniciado", "O progresso diário desta meta foi zerado.", "success");
  };

  const processBet = (slot: 1 | 2, amount: number, id: string, isFreeFlight: boolean = false) => {
    const bet: Bet = { id, amount, status: 'active' as const, isFreeFlight };
    slot === 1 ? setBet1(bet) : setBet2(bet);
    setLiveBets(prev => [...prev, { id, user: 'Você', amount, isMe: true }].slice(-40));
    setUserStats(prev => ({ ...prev, totalWagered: prev.totalWagered + amount, totalRounds: prev.totalRounds + 1 }));
    updateMissions('bet', amount);
  };

  const handlePlaceBet = (slot: 1 | 2, amountInput: number, useFreeBet: boolean) => {
    if (isSpectator) return;
    let finalAmount = amountInput;
    let isFree = false;
    if (useFreeBet && userStats.freeFlights > 0) {
        finalAmount = 1.00; 
        isFree = true;
        setUserStats(prev => ({...prev, freeFlights: prev.freeFlights - 1}));
        setFreeFlightHistory(prev => [{ id: `ff-use-${Date.now()}`, type: 'debit', amount: 1, source: 'Aposta em Jogo', date: Date.now() }, ...prev]);
    } else {
        if (balance < finalAmount) return;
        setBalance(prev => prev - finalAmount);
    }
    sounds.playClick();
    const betId = `bet-${slot}-${Date.now()}`;
    if (status === GameStatus.WAITING) {
      processBet(slot, finalAmount, betId, isFree);
    } else {
      const nextBet = {amount: finalAmount, id: betId, isFreeFlight: isFree};
      slot === 1 ? setNextRoundBet1(nextBet) : setNextRoundBet2(nextBet);
    }
  };

  const handleCancelBet = (slot: 1 | 2) => {
    sounds.playClick();
    const bet = slot === 1 ? bet1 : bet2;
    const next = slot === 1 ? nextRoundBet1 : nextRoundBet2;
    const amount = (bet?.amount || next?.amount || 0);
    const idToRemove = (bet?.id || next?.id);
    const isFree = (bet?.isFreeFlight || next?.isFreeFlight);
    if (isFree) {
        setUserStats(prev => ({...prev, freeFlights: prev.freeFlights + 1}));
        setFreeFlightHistory(prev => [{ id: `ff-refund-${Date.now()}`, type: 'credit', amount: 1, source: 'Aposta Cancelada', date: Date.now() }, ...prev]);
    } else {
        setBalance(prev => prev + amount);
    }
    if (slot === 1) { setBet1(null); setNextRoundBet1(null); }
    else { setBet2(null); setNextRoundBet2(null); }
    if (bet && status === GameStatus.WAITING) {
        setUserStats(prev => ({ ...prev, totalWagered: prev.totalWagered - amount, totalRounds: prev.totalRounds - 1 }));
    }
    if (idToRemove) setLiveBets(prev => prev.filter(b => b.id !== idToRemove));
  };

  const handleCashout = useCallback((slot: 1 | 2) => {
    if (status !== GameStatus.FLYING || isSpectator) return;
    const m = multiplierRef.current;
    const bet = slot === 1 ? bet1 : bet2;

    if (bet && bet.status === 'active') {
      if (bet.isFreeFlight && m < 2.00) return;

      sounds.playCashout();
      const payout = bet.amount * m;
      setBalance(curr => curr + payout); 
      const updated = { ...bet, status: 'cashed' as const, payout };
      if (slot === 1) setBet1(updated); else setBet2(updated);
      setLiveBets(prev => prev.map(b => b.id === bet.id ? { ...b, multiplier: m, payout } : b));
      
      // --- LÓGICA DE ATUALIZAÇÃO DO PLANO ATIVO (AGORA SUPORTA 2 SLOTS) ---
      setUserStats(prev => {
          let plans = [...prev.bankrollPlans];
          let addedXp = 0;
          let earnedXpForGoal = false;

          // Determinar qual plano está ativo neste slot
          const activePlanId = slot === 1 ? prev.activePlanIds.slot1 : prev.activePlanIds.slot2;

          if (activePlanId && !bet.isFreeFlight) {
              const pIndex = plans.findIndex(p => p.id === activePlanId);
              if (pIndex !== -1) {
                  const p = plans[pIndex];
                  const profit = payout - bet.amount;
                  const prevProfit = p.currentDayProfit;
                  const newProfit = prevProfit + profit;
                  
                  if (prevProfit < p.dailyGoal && newProfit >= p.dailyGoal) {
                      earnedXpForGoal = true;
                      addedXp = 5;
                  }
                  
                  // Add to history
                  const historyEntry: PlanHistoryEntry = {
                      id: `h-${Date.now()}`,
                      timestamp: Date.now(),
                      amount: bet.amount,
                      multiplier: m,
                      profit: profit,
                      result: 'win'
                  };
                  const newHistory = [...(p.history || []), historyEntry].slice(-50); 

                  plans[pIndex] = { ...p, currentDayProfit: newProfit, history: newHistory };
              }
          }

          const baseXp = m < 10.00 ? 1 : Math.floor(m);
          const totalXpEarned = baseXp + addedXp;
          setXp(currentXp => currentXp + totalXpEarned);
          if (earnedXpForGoal) handleAddNotification("Meta Batida!", "Você atingiu sua meta diária e ganhou +5 XP Bônus!", "reward");

          const notificationId = `cashout-${Date.now()}`;
          setCashoutNotifications(prevN => [...prevN, { id: notificationId, amount: payout, xp: totalXpEarned }]);
          setTimeout(() => setCashoutNotifications(prevN => prevN.filter(n => n.id !== notificationId)), 3000);

          return { ...prev, totalWins: prev.totalWins + payout, maxMult: Math.max(prev.maxMult, m), bankrollPlans: plans };
      });

      addTransaction('cashout', payout, `Saque (Win ${m.toFixed(2)}x)${bet.isFreeFlight ? ' [FREE]' : ''}`);
      updateMissions('cashout', bet.amount, m);
      if (m >= 10.00) handleAddNotification("Grande Vitória!", `Você sacou com multiplicador de ${m.toFixed(2)}x e ganhou R$ ${payout.toFixed(2)}!`, "success");
    }
  }, [status, bet1, bet2, isSpectator]);

  // ... (Other handlers like showFairness, etc. remain same) ...
  const handleShowFairness = () => { if (history.length > 0) setSelectedHistory(history[0]); };
  const handleDepositConfirm = (amount: number) => { setBalance(prev => prev + amount); addTransaction('deposit', amount, 'Depósito via PIX'); handleAddNotification("Depósito Confirmado", `Recebemos seu depósito de R$ ${amount.toFixed(2)}.`, "success"); setUserStats(prev => ({ ...prev, lastDepositTime: Date.now() })); setXp(prev => prev + 50); const notificationId = `deposit-${Date.now()}`; setDepositNotifications(prev => [...prev, { id: notificationId, amount }]); setTimeout(() => { setDepositNotifications(prev => prev.filter(n => n.id !== notificationId)); }, 3000); sounds.playCashout(); };
  const handleWithdrawConfirm = (amount: number, pixKey: string) => { setBalance(prev => prev - amount); const newWithdrawal: Transaction = { id: `wd-${Date.now()}`, type: 'cashout', amount: amount, date: Date.now(), description: `Solicitação de Saque (${pixKey.substring(0,4)}...)` }; setPendingWithdrawals(prev => [...prev, newWithdrawal]); handleAddNotification("Saque Solicitado", `Sua solicitação de R$ ${amount.toFixed(2)} foi enviada para análise.`, "info"); sounds.playCashout(); alert("Saque solicitado! Aguardando aprovação do administrador."); };
  const handleAdminApproveWithdrawal = (id: string) => { const tx = pendingWithdrawals.find(w => w.id === id); if(tx) { addTransaction('cashout', tx.amount, tx.description + ' [APROVADO]'); setPendingWithdrawals(prev => prev.filter(w => w.id !== id)); } };
  const handleAdminRejectWithdrawal = (id: string) => { const tx = pendingWithdrawals.find(w => w.id === id); if(tx) { setBalance(prev => prev + tx.amount); addTransaction('reward', tx.amount, 'Saque Rejeitado (Reembolso)'); setPendingWithdrawals(prev => prev.filter(w => w.id !== id)); } };
  const handleAdminUpdateUserBalance = (userId: number, newBal: number) => { if(userId === 1) { setBalance(newBal); } else { setUsersDb(prev => prev.map(u => u.id === userId ? { ...u, balance: newBal } : u)); } };
  const handleAdminToggleBan = (userId: number) => { setUsersDb(prev => prev.map(u => u.id === userId ? { ...u, status: u.status === 'active' ? 'banned' : 'active' } : u)); };
  const handleUpdateWheelPrize = (updatedPrize: WheelPrize) => { setWheelPrizes(prev => prev.map(p => p.id === updatedPrize.id ? updatedPrize : p)); };
  const handleEnterClick = () => { setShowAuthModal(true); };
  const handleLoginSuccess = (username: string, newProfileData?: Partial<UserProfile>) => { setCurrentUsername(username); if (newProfileData) { setUserProfile(prev => ({ ...prev, ...newProfileData })); } setIsAuthenticated(true); setShowAuthModal(false); setShowFanPage(false); sounds.playClick(); };
  
  if (isAdminOpen) {
      return (
        <AdminPanel 
            onClose={() => setIsAdminOpen(false)} gameStatus={status} currentMultiplier={multiplier} onForceCrash={forceCrashNow} onSetNextResult={setNextRoundResult} rtp={rtp} onUpdateRtp={setRtp} houseBankroll={houseBankroll} onUpdateHouseBankroll={setHouseBankroll} users={usersDb} withdrawals={pendingWithdrawals} missions={missions} events={events} tournaments={tournaments} onApproveWithdrawal={handleAdminApproveWithdrawal} onRejectWithdrawal={handleAdminRejectWithdrawal} onUpdateUserBalance={handleAdminUpdateUserBalance} onToggleUserBan={handleAdminToggleBan} onCreateMission={(m) => setMissions(p => [...p, m])} onDeleteMission={(id) => setMissions(p => p.filter(x => x.id !== id))} onCreateEvent={(e, isTourney) => isTourney ? setTournaments(p => [...p, e]) : setEvents(p => [...p, e])} onDeleteEvent={(id, isTourney) => isTourney ? setTournaments(p => p.filter(x => x.id !== id)) : setEvents(p => p.filter(x => x.id !== id))} wheelPrizes={wheelPrizes} onUpdateWheelPrize={handleUpdateWheelPrize}
        />
      );
  }

  const trackedMission = missions.find(m => m.id === trackedMissionId);

  // 2. Main Game View
  return (
    <div className="min-h-screen lg:h-screen bg-black text-white p-1 md:p-1.5 flex flex-col gap-1 max-w-[1600px] mx-auto overflow-x-hidden lg:overflow-hidden font-sans relative">
      
      {isNotificationsOpen && <NotificationsModal onClose={() => setIsNotificationsOpen(false)} notifications={appNotifications} onMarkAllRead={handleMarkAllRead} onClearAll={handleClearNotifications} />}

      <SideMenu 
        isOpen={isMenuOpen} 
        onClose={() => setIsMenuOpen(false)}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenWallet={() => setIsWalletModalOpen(true)}
        onOpenMissions={() => setIsMissionsModalOpen(true)}
        onOpenEvents={() => setIsEventsModalOpen(true)}
        onOpenTournaments={() => setIsTournamentsModalOpen(true)}
        onOpenRanking={() => setIsRankingModalOpen(true)}
        onOpenHistory={() => setIsFullHistoryOpen(true)}
        onOpenAchievements={() => setIsAchievementsModalOpen(true)}
        onOpenAdmin={() => setIsAdminOpen(true)}
        onOpenDailyWheel={() => setIsDailyWheelOpen(true)}
        onOpenFreeFlights={() => setIsFreeFlightsModalOpen(true)}
        onOpenBankrollManager={() => setIsBankrollModalOpen(true)}
        onOpenSubscription={() => setIsSubscriptionModalOpen(true)} // Passado aqui
        isMuted={isMuted}
        onToggleMute={() => setIsMuted(!isMuted)}
      />

      {isMissionsModalOpen && (
          <MissionsModal 
            onClose={() => setIsMissionsModalOpen(false)} 
            missions={missions} 
            onClaim={claimMissionReward}
            onStart={handleStartMission} // Novo handler de participação
            onTrack={handleTrackMission} // Novo handler de tracking HUD
            lastDepositTime={userStats.lastDepositTime} 
            isSubscribed={isSubscribed} 
            onOpenDeposit={() => { setIsMissionsModalOpen(false); setIsWalletModalOpen(true); }}
            onOpenSubscription={() => { setIsMissionsModalOpen(false); setIsBankrollModalOpen(true); }} 
          />
      )}
      
      {isEventsModalOpen && <EventsModal onClose={() => setIsEventsModalOpen(false)} events={events} />}
      {isTournamentsModalOpen && <TournamentsModal onClose={() => setIsTournamentsModalOpen(false)} tournaments={tournaments} />}
      {isRankingModalOpen && <RankingsModal onClose={() => setIsRankingModalOpen(false)} />}
      {isAchievementsModalOpen && <AchievementsModal onClose={() => setIsAchievementsModalOpen(false)} achievements={achievements} onClaim={handleClaimAchievement} />}
      {isDailyWheelOpen && <DailyWheelModal onClose={() => setIsDailyWheelOpen(false)} onClaimPrize={handleWheelPrize} lastDepositTime={userStats.lastDepositTime} lastSpinTime={userStats.lastSpinTime} onOpenWallet={() => { setIsDailyWheelOpen(false); setIsWalletModalOpen(true); }} prizes={wheelPrizes} />}
      {isFreeFlightsModalOpen && <FreeFlightsModal onClose={() => setIsFreeFlightsModalOpen(false)} freeFlights={userStats.freeFlights} history={freeFlightHistory} />}

      {isBankrollModalOpen && (
          <BankrollManagerModal 
            onClose={() => setIsBankrollModalOpen(false)} 
            isSubscribed={isSubscribed}
            onSubscribe={(autoRenew) => handleSubscriptionPurchase(autoRenew)}
            balance={balance}
            stats={userStats}
            onUpdatePlan={handleUpdateBankrollPlan}
            onActivatePlan={handleActivateBankrollPlan} 
            onDeletePlan={handleDeleteBankrollPlan}
            onResetPlan={handleResetBankrollPlan}
            onSetBetMode={setBetMode} 
          />
      )}

      {isSubscriptionModalOpen && (
          <SubscriptionModal
            onClose={() => setIsSubscriptionModalOpen(false)}
            stats={userStats}
            balance={balance}
            onSubscribe={(autoRenew) => handleSubscriptionPurchase(autoRenew)}
            onToggleAutoRenew={handleToggleAutoRenew}
          />
      )}

      {isProfileModalOpen && (
          <ProfileModal 
            onClose={() => setIsProfileModalOpen(false)} 
            balance={balance} 
            stats={userStats} 
            transactions={transactions} 
            username={currentUsername} 
            level={level} 
            xp={xp} 
            nextLevelXp={nextLevelXp} 
            userAvatar={userAvatar} 
            onUpdateAvatar={handleUpdateAvatar} 
            profile={userProfile} 
            onUpdateProfile={handleUpdateProfile} 
            onClaimLevelReward={handleClaimLevelReward} 
            isSubscribed={isSubscribed} // Passado
            onOpenSubscription={() => { setIsProfileModalOpen(false); setIsSubscriptionModalOpen(true); }} // Redirect
          />
      )}
      
      {isWalletModalOpen && <WalletModal onClose={() => setIsWalletModalOpen(false)} onDepositConfirm={handleDepositConfirm} onWithdrawConfirm={handleWithdrawConfirm} balance={balance} userProfile={userProfile} />}
      {selectedHistory && <FairnessModal history={selectedHistory} onClose={() => setSelectedHistory(null)} />}
      {isFullHistoryOpen && <FullHistoryModal history={history} onClose={() => setIsFullHistoryOpen(false)} />}

      <div className="fixed top-4 left-1/2 -translate-x-1/2 w-full max-w-sm z-[100] pointer-events-none flex flex-col items-center gap-2">
        {cashoutNotifications.map((notification) => (
          <div key={notification.id} className="animate-cashout-toast bg-black/60 backdrop-blur-lg rounded-xl px-5 py-2.5 border border-[#d97d1b]/50 shadow-[0_0_20px_rgba(217,125,27,0.4)] flex items-center justify-between gap-6 pointer-events-auto min-w-[280px]">
            <div className="flex flex-col"><span className="text-[10px] font-bold text-white/60 uppercase tracking-widest leading-none mb-1">Você Ganhou</span><span className="text-xl font-black italic text-[#d97d1b] leading-none">R$ {notification.amount.toFixed(2)}</span></div>
            <div className="flex items-center gap-1.5 bg-[#e51a31]/20 px-3 py-1.5 rounded-lg border border-[#e51a31]/30"><span className="text-xs font-black text-[#e51a31] uppercase">+{notification.xp} XP</span></div>
          </div>
        ))}
        {depositNotifications.map((notification) => (
          <div key={notification.id} className="animate-cashout-toast bg-black/60 backdrop-blur-lg rounded-xl px-5 py-2.5 border border-[#28a745]/50 shadow-[0_0_20px_rgba(40,167,69,0.4)] flex items-center gap-4 pointer-events-auto">
            <span className="text-xs font-bold text-white/60 uppercase tracking-widest">Depósito Recebido</span><span className="text-xl font-black italic text-[#28a745]">R$ {notification.amount.toFixed(2)}</span>
          </div>
        ))}
      </div>

      <TopBanner balance={balance} isMuted={isMuted} onToggleMute={() => setIsMuted(!isMuted)} isSpectator={isSpectator} onToggleSpectator={() => setIsSpectator(!isSpectator)} nextRoundHash={nextRoundServerSeedHash} onShowFairness={handleShowFairness} onWalletClick={() => setIsWalletModalOpen(true)} onMenuClick={() => setIsMenuOpen(true)} onProfileClick={() => setIsProfileModalOpen(true)} onNotificationsClick={() => setIsNotificationsOpen(!isNotificationsOpen)} unreadNotifications={appNotifications.filter(n => !n.read).length} userAvatar={userAvatar} />

      <div className="flex-1 flex flex-col lg:flex-row gap-1">
        <div className="order-1 lg:order-1 flex-1 flex flex-col gap-1 min-w-0">
          <div className="flex-shrink-0 h-[300px] sm:h-[350px] lg:h-auto lg:flex-1 flex flex-col bg-[#1b1c1d] rounded-2xl border border-white/5 overflow-hidden shadow-2xl relative">
             <HistoryBar history={history} onShowFullHistory={() => setIsFullHistoryOpen(true)} />
             <div className="flex-1 relative">
                {isSpectator && (
                  <div className="absolute top-3 right-3 z-50 bg-black/60 backdrop-blur-md px-2 py-1 rounded-full border border-white/10 flex items-center gap-1.5 pointer-events-none animate-pulse">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#e51a31] shadow-[0_0_6px_#e51a31]" />
                    <span className="text-[8px] font-black text-white/80 uppercase tracking-widest">Espectador ao Vivo</span>
                  </div>
                )}
                {/* Passed Tracked Mission to Canvas for HUD */}
                <GameCanvas 
                    status={status} 
                    multiplier={multiplier} 
                    countdown={countdown} 
                    stats={roundStats} 
                    history={history} 
                    isSubscribed={isSubscribed} 
                    onOpenUpgrade={() => setIsBankrollModalOpen(true)} 
                    userStats={userStats} 
                    trackedMission={trackedMission} // NEW
                />
             </div>
          </div>

          <div className="order-2 relative flex-shrink-0 py-1 mb-2 lg:mb-0">
            <div className={`grid grid-cols-1 md:grid-cols-2 gap-2 transition-all duration-500 ${isSpectator ? 'opacity-40 grayscale pointer-events-none scale-[0.98]' : 'opacity-100'}`}>
              <div className="min-h-[220px] lg:min-h-[160px]">
                <BetControl 
                  mode={betMode} setMode={setBetMode} status={status} currentMultiplier={multiplier} balance={balance} freeFlights={userStats.freeFlights}
                  onPlaceBet={(amt, useFreeBet) => handlePlaceBet(1, amt, useFreeBet)} onCancelBet={() => handleCancelBet(1)} onCashout={() => handleCashout(1)}
                  activeBet={bet1} nextRoundBet={nextRoundBet1 ? nextRoundBet1.amount : null} isSubscribed={isSubscribed}
                  bankrollPlan={activePlanSlot1} // Slot 1 Plan
                  onOpenManager={() => setIsBankrollModalOpen(true)} history={history}
                />
              </div>
              <div className="min-h-[220px] lg:min-h-[160px]">
                <BetControl 
                  mode={betMode} setMode={setBetMode} status={status} currentMultiplier={multiplier} balance={balance} freeFlights={userStats.freeFlights}
                  onPlaceBet={(amt, useFreeBet) => handlePlaceBet(2, amt, useFreeBet)} onCancelBet={( ) => handleCancelBet(2)} onCashout={() => handleCashout(2)}
                  activeBet={bet2} nextRoundBet={nextRoundBet2 ? nextRoundBet2.amount : null} isSubscribed={isSubscribed}
                  bankrollPlan={activePlanSlot2} // Slot 2 Plan
                  onOpenManager={() => setIsBankrollModalOpen(true)} history={history}
                />
              </div>
            </div>
            
            {isSpectator && (
              <div className="absolute inset-0 z-40 flex items-center justify-center p-2">
                <div className="bg-[#1b1c1d]/85 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-2xl flex flex-col items-center text-center gap-3 max-w-xs animate-in zoom-in duration-300">
                  <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center mb-1"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#e51a31" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></svg></div>
                  <h4 className="text-lg font-black uppercase italic tracking-tighter leading-tight">Modo Espectador</h4>
                  <p className="text-[11px] text-white/40 font-medium leading-normal">Você está apenas assistindo as rodadas. Entre no modo de aposta para participar!</p>
                  <button onClick={() => setIsSpectator(false)} className="mt-1 bg-[#e51a31] hover:bg-[#ff1f3a] text-white px-8 py-3 rounded-xl font-black uppercase italic tracking-wider transition-all active:scale-95 shadow-lg shadow-[#e51a31]/20 text-[12px]">Ativar Apostas</button>
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="order-3 lg:order-2 lg:w-64 xl:w-72 flex-shrink-0 h-[400px] lg:h-full"><Sidebar allBets={liveBets} gameStatus={status} currentMultiplier={multiplier} stats={roundStats} /></div>
      </div>
    </div>
  );
};

export default App;
