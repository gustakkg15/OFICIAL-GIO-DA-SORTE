import { Participant, RaffleSettings, ComputedRaffle, Winner } from '../types';
import { generateRaffleCode } from './raffle';

export const DEFAULT_SETTINGS: RaffleSettings = {
  rate: 100,
  total: 100,
  start: 1,
  order: 'asc',
  seed: 42,
  exclude: true,
  currentPrize: '1º Prêmio',
  spinDuration: 3000,
  drawMode: 'drum',
  winnerSound: 'fanfare',
  soundEnabled: true,
  clearParticipantsOnFinish: false,
  raffleCode: generateRaffleCode(),
  organizerName: 'Sorteador Oficial',
  raffleTitle: 'Sorteio Oficial GIO DA SORTE',
  prizeName: 'Prêmio Principal',
  prizeImage: '',
  autoSequentialPrizes: false,
  sequentialPrizeDelayMs: 2500,
  prizes: [
    { id: 'pz1', name: '1º Lugar - Prêmio Principal', rank: 1 },
    { id: 'pz2', name: '2º Lugar - Prêmio Especial', rank: 2 },
    { id: 'pz3', name: '3º Lugar - Prêmio de Participação', rank: 3 },
  ],
};

/**
 * Deterministic PRNG for shuffling numbers if order === 'random'
 */
function mulberry32(seed: number) {
  let a = seed | 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a slice of ticket numbers on-demand for asc/desc orders
 */
export function getTicketNumbers(settings: RaffleSettings, startIdx: number, count: number): number[] {
  const { total, start, order } = settings;
  const actualCount = Math.min(count, Math.max(0, total - startIdx));
  const res: number[] = [];
  if (order === 'desc') {
    for (let i = 0; i < actualCount; i++) {
      res.push(start + total - 1 - (startIdx + i));
    }
  } else {
    for (let i = 0; i < actualCount; i++) {
      res.push(start + startIdx + i);
    }
  }
  return res;
}

/**
 * Generates the sequence of numbers available in the raffle pool (capped safely for random order)
 */
export function generateSequence(settings: RaffleSettings): number[] {
  const { total, start, order, seed } = settings;
  const maxCap = Math.min(total, 10000000); // 10 million max safe array allocation
  const seq: number[] = [];
  for (let i = 0; i < maxCap; i++) {
    seq.push(start + i);
  }

  if (order === 'desc') {
    seq.reverse();
  } else if (order === 'random') {
    const rnd = mulberry32(seed || 1);
    for (let i = seq.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const temp = seq[i];
      seq[i] = seq[j];
      seq[j] = temp;
    }
  }

  return seq;
}

/**
 * Computes all ticket allocations based on coins and rules (memory safe up to 1 billion tickets)
 */
export function computeRaffle(
  participants: Participant[],
  settings: RaffleSettings,
  winners: Winner[]
): ComputedRaffle {
  const { total, order } = settings;
  const safeTotal = Number.isFinite(total) ? Math.max(0, Math.floor(total)) : 0;
  const safeRate = Number.isFinite(settings.rate) && settings.rate > 0 ? settings.rate : 0;
  const normalizedSettings: RaffleSettings =
    safeTotal === total ? settings : { ...settings, total: safeTotal };

  const wonIds = new Set(winners.map((w) => w.participantId));

  let currentIndex = 0;
  const allTickets: { number: number; participantId: string; name: string }[] = [];

  const useOnDemand = order !== 'random';
  const seq = useOnDemand ? [] : generateSequence(normalizedSettings);
  const effectiveCapacity = useOnDemand ? safeTotal : seq.length;

  const preAllocations = participants.map((p) => {
    const safeCoins = Number.isFinite(p.coins) ? Math.max(0, p.coins) : 0;
    const wanted = safeRate > 0 ? Math.floor(safeCoins / safeRate) : 0;
    const remainder = safeRate > 0 ? safeCoins % safeRate : safeCoins;
    const canReceive = Math.min(wanted, Math.max(0, effectiveCapacity - currentIndex));

    const assigned = useOnDemand
      ? getTicketNumbers(normalizedSettings, currentIndex, canReceive)
      : seq.slice(currentIndex, currentIndex + canReceive);
    const actualAssigned = assigned.length;
    currentIndex += actualAssigned;

    assigned.forEach((num) => {
      allTickets.push({ number: num, participantId: p.id, name: p.name });
    });

    return {
      participant: p,
      wantedTickets: wanted,
      assignedTickets: actualAssigned,
      tickets: [...assigned].sort((a, b) => a - b),
      remainderCoins: remainder,
    };
  });

  const totalAssignedTickets = allTickets.length;

  const eligibleTickets = settings.exclude
    ? allTickets.filter((t) => !wonIds.has(t.participantId))
    : allTickets;

  const eligibleCount = eligibleTickets.length;

  const allocations = preAllocations.map((item) => {
    const isExcluded = settings.exclude && wonIds.has(item.participant.id);
    let winProbability = 0;
    if (!isExcluded && eligibleCount > 0) {
      winProbability = (item.assignedTickets / eligibleCount) * 100;
    }

    return {
      ...item,
      winProbability: Math.round(winProbability * 100) / 100,
    };
  });

  return {
    allocations,
    allTickets,
    usedCount: totalAssignedTickets,
    totalCapacity: safeTotal,
    eligibleTickets,
  };
}

/**
 * Normalizes text for searching (lowercased, diacritics removed)
 */
export function normalizeSearch(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}
