
import React from 'react';

export enum GameStatus {
  WAITING = 'WAITING',
  FLYING = 'FLYING',
  CRASHED = 'CRASHED'
}

export interface Bet {
  id: string;
  amount: number;
  cashoutAt?: number;
  status: 'active' | 'cashed' | 'lost';
  payout?: number;
  isFreeFlight?: boolean; // Nova propriedade para identificar voo grátis
}

export interface GameHistory {
  multiplier: number;
  color: string;
  hash: string;
  serverSeed: string;
  clientSeed: string;
  roundId: string;
}

export interface LiveBet {
  id: string;
  user: string;
  amount: number;
  multiplier?: number;
  payout?: number;
  isMe?: boolean;
}

export interface PlanHistoryEntry {
  id: string;
  timestamp: number;
  amount: number;
  multiplier: number;
  profit: number;
  result: 'win' | 'loss';
}

export interface BankrollPlan {
  id: string;   // Identificador único
  name: string; // Nome da Meta (ex: "Alavancagem Manhã")
  timeframe: 'daily' | 'weekly' | 'biweekly' | 'monthly';
  goalType: 'conservative' | 'moderate' | 'aggressive';
  operationMode: 'manual' | 'auto'; // NOVO: Define se é manual ou robô
  totalGoal: number; // Meta total do período
  dailyGoal: number; // Meta fatiada para o dia
  entryPercentage: number; // % da banca por entrada
  entryAmount: number; // Valor calculado em R$
  targetMultiplier: number; // Odd alvo calculado
  winsNeeded: number; // Configuração de volume
  stopLoss: number; // Valor calculado em R$
  currentDayProfit: number;
  active: boolean; // Depreciado visualmente, usamos activePlanIds nos stats
  history: PlanHistoryEntry[]; // Histórico de entradas desta meta
  createdAt: number;
}

export interface UserStats {
  totalWagered: number;
  maxMult: number;
  totalRounds: number;
  totalWins: number; // Valor monetário total ganho
  freeFlights: number; // Quantidade de voos grátis disponíveis
  lastSpinTime: number; // Timestamp do último giro da roleta
  lastDepositTime: number; // Timestamp do último depósito confirmado
  lastClaimedLevel: number; // Último nível que o usuário coletou a recompensa
  subscriptionExpiresAt?: number; // Timestamp de expiração da assinatura IA/Gestão
  autoRenewSubscription?: boolean; // Se a renovação automática está ativa
  bankrollPlans: BankrollPlan[]; // Lista de planos criados
  activePlanIds: {
      slot1: string | null;
      slot2: string | null;
  }; 
}

export interface UserProfile {
  fullName: string;
  cpf: string;
  email: string;
  phone: string;
  withdrawalPin: string | null; // Senha de 6 dígitos
  bankName: string;
}

export interface Transaction {
  id: string;
  type: 'deposit' | 'cashout' | 'bet' | 'reward' | 'subscription';
  amount: number;
  date: number; // Timestamp
  description: string;
}

export interface FreeFlightTransaction {
  id: string;
  type: 'credit' | 'debit'; // Ganhou ou Usou
  amount: number; // Quantidade de voos
  source: string; // Origem (ex: "Nível 5", "Roleta", "Missão", "Aposta")
  date: number;
}

export interface Mission {
  id: string;
  title: string;
  description: string;
  target: number;
  current: number;
  rewardFlights: number; // Quantidade de voos (pode ser 0)
  rewardXP: number;      // Quantidade de XP (pode ser 0)
  rewardBalance: number; // NOVO: Recompensa em Dinheiro
  entryCost?: number;    // NOVO: Custo para participar (Missões Pagas)
  minMultiplier?: number; // Requisito de saque mínimo para contar
  type: 'bets_count' | 'total_wager' | 'multiplier_hit' | 'win_streak';
  tier: 'free' | 'premium'; // Define se é missão grátis ou premium
  completed: boolean;
  rewardClaimed: boolean;
  accepted: boolean; // NOVO: Usuário precisa aceitar para começar a contar
}

export interface GameEvent {
  id: string;
  title: string;
  description: string;
  prizePool: string;
  endsIn: string;
  status: 'live' | 'upcoming' | 'ended';
  bannerGradient: string;
  participants: number;
  minEntry: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  unlocked: boolean;
  progress: number;
  total: number;
  xpReward: number; // Novo: Recompensa em XP
  claimed: boolean; // Novo: Se já foi resgatado
  secret?: boolean;
}

// Nova interface para Notificações do Sistema
export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'system' | 'success' | 'warning' | 'info' | 'reward';
  timestamp: number;
  read: boolean;
}

// Nova interface para Prêmios da Roleta
export interface WheelPrize {
  id: number;
  label: string;
  type: 'balance' | 'flight' | 'none';
  amount: number;
  color: string;
  text: string; // Cor do texto (white/black/gray)
  probability: number; // Porcentagem de chance (0-100)
}
