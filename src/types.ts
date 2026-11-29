export interface Participant {
  id: string;
  name: string;
  coins: number;
  addedAt: number;
}

export type TicketOrder = 'asc' | 'desc' | 'random';
export type DrawMode = 'drum' | 'wheel' | 'battleroyale';
export type WinnerSoundEffect =
  | 'fanfare'
  | 'applause'
  | 'bell'
  | 'jackpot'
  | 'victory_synth'
  | 'classic'
  | 'futuristic'
  | 'animated';

export interface PrizeTier {
  id: string;
  name: string;
  rank: number; // 1 = 1º Lugar, 2 = 2º Lugar, etc.
  winnerId?: string;
  winnerName?: string;
  ticketNumber?: number;
}

export interface RaffleSettings {
  rate: number;         // Moedas por número (default: 100)
  total: number;        // Total de números disponíveis (default: 100)
  start: number;        // Primeiro número (default: 1)
  order: TicketOrder;   // Ordem dos números
  seed: number;         // Seed para ordem aleatória determinística
  exclude: boolean;     // Excluir quem já ganhou de sorteios subsequentes
  currentPrize: string; // Nome do prêmio atual
  spinDuration: number; // Duração da rotação em ms (1500, 3000, 5000)
  prizes: PrizeTier[];  // Lista de prêmios escalonados
  drawMode: DrawMode;   // 'drum' (bilhete) | 'wheel' (roleta) | 'battleroyale'
  winnerSound?: WinnerSoundEffect; // Efeito sonoro de conclusão do sorteio
  soundEnabled?: boolean; // Habilitar ou desabilitar efeitos sonoros nesta sala de sorteio
  clearParticipantsOnFinish?: boolean; // Limpar participantes automaticamente após concluir um ciclo de sorteio
  supportPixKey?: string; // Chave Pix para colaboração espontânea
  supportPaypalEmail?: string; // E-mail ou link PayPal para colaboração internacional/cartão
  raffleCode?: string; // Código de consulta amigável para participantes (ex: GIO-7492)
  organizerName?: string; // Nome do sorteador ou canal (ex: Gusta Games)
  raffleTitle?: string; // Título do sorteio atual
  prizeName?: string; // Nome do prêmio principal do sorteio
  prizeImage?: string; // Imagem/foto do prêmio (URL ou base64 data)
  autoSequentialPrizes?: boolean; // Sortear prêmios automaticamente em sequência (Modo Drum)
  sequentialPrizeDelayMs?: number; // Atraso em ms entre sorteios sequenciais automáticos
}

export interface PublicRaffle {
  code: string;
  userId?: string;
  title: string;
  organizerName: string;
  settings: RaffleSettings;
  participants: Participant[];
  winners: Winner[];
  usedCount?: number;
  isSanitizedPublicView?: boolean;
  updatedAt: string;
  isLive?: boolean;
}

export interface PublicRaffleLookupMatch {
  matchType?: 'exact' | 'partial';
  name: string;
  coins?: number;
  assignedTickets: number;
  tickets?: number[];
  remainderCoins?: number;
  winProbability?: number;
  hasWon: boolean;
}

export interface Winner {
  id: string;
  participantId: string;
  name: string;
  number: number;
  prize: string;
  drawnAt: number;
}

export interface TicketAllocation {
  participant: Participant;
  wantedTickets: number;
  assignedTickets: number;
  tickets: number[];
  remainderCoins: number;
  winProbability: number; // 0 to 100 %
}

export interface ComputedRaffle {
  allocations: TicketAllocation[];
  allTickets: { number: number; participantId: string; name: string }[];
  usedCount: number;
  totalCapacity: number;
  eligibleTickets: { number: number; participantId: string; name: string }[];
}

export interface MonteCarloResult {
  participantId: string;
  name: string;
  coins: number;
  tickets: number;
  simulatedWins: number;
  simulatedPct: number;
  theoreticalPct: number;
  difference: number;
}

export interface RaffleWorkspace {
  id: string; // Matches ^[a-zA-Z0-9_\-]+$ (primary is 'default')
  name: string;
  accentColor: string;
  settings: RaffleSettings;
  participants: Participant[];
  winners: Winner[];
  createdAt: number;
  updatedAt: number;
}

export type MesaViewMode = 'single' | 'multi';

export interface SequentialRunContext {
  currentStep: number;       // 1-indexed position in queue (0 if current prize is outside queue)
  totalPrizes: number;
  currentIndex: number;      // 0-indexed position in queue (-1 if outside queue)
  currentPrizeName: string;
  upcomingPrizeName?: string;
  delayMs: number;
  prizes: PrizeTier[];
}

export interface SequentialTransitionState {
  status: 'countdown' | 'completed';
  totalPrizes: number;
  completedStep: number;
  nextStep?: number;
  completedPrizeName: string;
  nextPrizeName?: string;
  nextPrizeIndex?: number;
  delayMs: number;
  remainingMs: number;
  startedAt: number;
  prizes: PrizeTier[];
}

