import { describe, it, expect } from 'vitest';
import { computeRaffle, DEFAULT_SETTINGS } from './raffle';
import { Participant, RaffleSettings, Winner } from '../types';

function makeParticipant(id: string, name: string, coins: number, addedAt = 1_700_000_000_000): Participant {
  return { id, name, coins, addedAt };
}

function makeSettings(overrides: Partial<RaffleSettings> = {}): RaffleSettings {
  return {
    ...DEFAULT_SETTINGS,
    ...overrides,
  };
}

function makeWinner(participantId: string, name: string, number: number, id = `w-${participantId}`): Winner {
  return {
    id,
    participantId,
    name,
    number,
    prize: '1º Prêmio',
    drawnAt: 1_700_000_100_000,
  };
}

describe('computeRaffle', () => {
  describe('coin-to-ticket conversion & remainders', () => {
    it('allocates tickets proportionally with default rate (100 coins = 1 ticket) and tracks individual remainders', () => {
      const participants = [
        makeParticipant('p1', 'Ana Beatriz', 350),
        makeParticipant('p2', 'Carlos Eduardo', 500),
        makeParticipant('p3', 'Mariana Silva', 200),
        makeParticipant('p4', 'Juliana Costa', 80),
      ];

      const result = computeRaffle(participants, makeSettings(), []);

      expect(result.usedCount).toBe(10);
      expect(result.totalCapacity).toBe(100);
      expect(result.allTickets).toHaveLength(10);
      expect(result.eligibleTickets).toHaveLength(10);

      expect(result.allocations[0]).toMatchObject({
        wantedTickets: 3,
        assignedTickets: 3,
        tickets: [1, 2, 3],
        remainderCoins: 50,
        winProbability: 30,
      });
      expect(result.allocations[1]).toMatchObject({
        wantedTickets: 5,
        assignedTickets: 5,
        tickets: [4, 5, 6, 7, 8],
        remainderCoins: 0,
        winProbability: 50,
      });
      expect(result.allocations[2]).toMatchObject({
        wantedTickets: 2,
        assignedTickets: 2,
        tickets: [9, 10],
        remainderCoins: 0,
        winProbability: 20,
      });
      // Below rate: 0 tickets, full 80 coins preserved as individual remainder
      expect(result.allocations[3]).toMatchObject({
        wantedTickets: 0,
        assignedTickets: 0,
        tickets: [],
        remainderCoins: 80,
        winProbability: 0,
      });
    });

    it('supports custom conversion rates (e.g. 50 coins or 250 coins per ticket)', () => {
      const participants = [
        makeParticipant('p1', 'Lucas', 125),
        makeParticipant('p2', 'Beatriz', 275),
      ];

      const rate50 = computeRaffle(participants, makeSettings({ rate: 50 }), []);
      expect(rate50.usedCount).toBe(7);
      expect(rate50.allocations[0]).toMatchObject({
        wantedTickets: 2,
        assignedTickets: 2,
        remainderCoins: 25,
      });
      expect(rate50.allocations[1]).toMatchObject({
        wantedTickets: 5,
        assignedTickets: 5,
        remainderCoins: 25,
      });

      const rate250 = computeRaffle(participants, makeSettings({ rate: 250 }), []);
      expect(rate250.usedCount).toBe(1);
      expect(rate250.allocations[0]).toMatchObject({
        wantedTickets: 0,
        assignedTickets: 0,
        remainderCoins: 125,
        winProbability: 0,
      });
      expect(rate250.allocations[1]).toMatchObject({
        wantedTickets: 1,
        assignedTickets: 1,
        remainderCoins: 25,
        winProbability: 100,
      });
    });

    it('associates each generated ticket in allTickets with the owning participant id and name', () => {
      const participants = [
        makeParticipant('u-alpha', 'Alpha', 200),
        makeParticipant('u-beta', 'Beta', 100),
      ];

      const result = computeRaffle(participants, makeSettings({ start: 10 }), []);

      expect(result.allTickets).toEqual([
        { number: 10, participantId: 'u-alpha', name: 'Alpha' },
        { number: 11, participantId: 'u-alpha', name: 'Alpha' },
        { number: 12, participantId: 'u-beta', name: 'Beta' },
      ]);
    });
  });

  describe('ticket ordering modes (asc, desc, random)', () => {
    it('assigns ascending sequential numbers starting from custom start values (including 0)', () => {
      const participants = [
        makeParticipant('p1', 'Alice', 300),
        makeParticipant('p2', 'Bruno', 200),
      ];

      const fromZero = computeRaffle(participants, makeSettings({ start: 0, total: 50, order: 'asc' }), []);
      expect(fromZero.allocations[0].tickets).toEqual([0, 1, 2]);
      expect(fromZero.allocations[1].tickets).toEqual([3, 4]);

      const from1000 = computeRaffle(participants, makeSettings({ start: 1000, total: 50, order: 'asc' }), []);
      expect(from1000.allocations[0].tickets).toEqual([1000, 1001, 1002]);
      expect(from1000.allocations[1].tickets).toEqual([1003, 1004]);
    });

    it('assigns descending numbers from start + total - 1 downward while sorting each participant ticket list ascending', () => {
      const participants = [
        makeParticipant('p1', 'Alice', 300),
        makeParticipant('p2', 'Bruno', 200),
      ];

      const result = computeRaffle(participants, makeSettings({ start: 1, total: 10, order: 'desc' }), []);

      // allTickets preserves raw allocation order (descending)
      expect(result.allTickets.map((t) => t.number)).toEqual([10, 9, 8, 7, 6]);
      // per-participant tickets array is sorted ascending
      expect(result.allocations[0].tickets).toEqual([8, 9, 10]);
      expect(result.allocations[1].tickets).toEqual([6, 7]);
    });

    it('assigns deterministic, unique, in-range shuffled numbers when order is random', () => {
      const participants = [
        makeParticipant('p1', 'Alice', 400),
        makeParticipant('p2', 'Bruno', 300),
        makeParticipant('p3', 'Carla', 300),
      ];
      const settings = makeSettings({ start: 10, total: 20, order: 'random', seed: 12345 });

      const runA = computeRaffle(participants, settings, []);
      const runB = computeRaffle(participants, settings, []);
      const diffSeed = computeRaffle(participants, { ...settings, seed: 99999 }, []);

      // Exact determinism for same seed
      expect(runA.allTickets).toEqual(runB.allTickets);
      expect(runA.allocations).toEqual(runB.allocations);

      // Total tickets assigned matches wanted tickets
      expect(runA.usedCount).toBe(10);
      expect(runA.allocations[0].assignedTickets).toBe(4);
      expect(runA.allocations[0].tickets).toHaveLength(4);
      expect(runA.allocations[1].assignedTickets).toBe(3);
      expect(runA.allocations[1].tickets).toHaveLength(3);
      expect(runA.allocations[2].assignedTickets).toBe(3);
      expect(runA.allocations[2].tickets).toHaveLength(3);

      // All numbers are unique and strictly within [start, start + total - 1]
      const assignedNumbers = runA.allTickets.map((t) => t.number);
      expect(new Set(assignedNumbers).size).toBe(10);
      for (const n of assignedNumbers) {
        expect(n).toBeGreaterThanOrEqual(10);
        expect(n).toBeLessThanOrEqual(29);
      }

      // Per-participant ticket arrays are sorted ascending
      for (const alloc of runA.allocations) {
        const sorted = [...alloc.tickets].sort((a, b) => a - b);
        expect(alloc.tickets).toEqual(sorted);
      }

      // Different seed produces a different shuffled sequence
      expect(diffSeed.allTickets.map((t) => t.number)).not.toEqual(assignedNumbers);
    });

    it('handles random order with pool exhaustion and seed 0 without duplicates or gaps', () => {
      const participants = [
        makeParticipant('p1', 'Alice', 400),
        makeParticipant('p2', 'Bruno', 400),
      ];

      const result = computeRaffle(
        participants,
        makeSettings({ start: 5, total: 5, order: 'random', seed: 0 }),
        []
      );

      expect(result.usedCount).toBe(5);
      expect(result.allocations[0].assignedTickets).toBe(4);
      expect(result.allocations[1].assignedTickets).toBe(1);

      const allAssignedSorted = result.allTickets.map((t) => t.number).sort((a, b) => a - b);
      expect(allAssignedSorted).toEqual([5, 6, 7, 8, 9]);
    });

    it('sorts per-participant tickets numerically (not lexicographically) across multi-digit boundaries in asc, desc, and random modes', () => {
      const participants = [makeParticipant('p1', 'Alice', 1200)]; // 12 tickets across 1..12

      const asc = computeRaffle(participants, makeSettings({ start: 1, total: 12, order: 'asc' }), []);
      expect(asc.allocations[0].tickets).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

      const desc = computeRaffle(participants, makeSettings({ start: 1, total: 12, order: 'desc' }), []);
      // allTickets keeps descending assignment order while participant.tickets is sorted numerically ascending
      expect(desc.allTickets.map((t) => t.number)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
      expect(desc.allocations[0].tickets).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);

      const rand = computeRaffle(participants, makeSettings({ start: 1, total: 12, order: 'random', seed: 42 }), []);
      expect(rand.allocations[0].tickets).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      expect(rand.allTickets.map((t) => t.number)).not.toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    });
  });

  describe('pool capacity limits & exhaustion', () => {
    it('caps ticket distribution at total capacity, partially allocating boundary participant and zeroing overflow participants', () => {
      const participants = [
        makeParticipant('p1', 'First', 350),  // wants 3, gets 3 (rem 50)
        makeParticipant('p2', 'Second', 420), // wants 4, gets 2 (rem 20)
        makeParticipant('p3', 'Third', 250),  // wants 2, gets 0 (rem 50)
      ];

      const result = computeRaffle(participants, makeSettings({ total: 5, rate: 100 }), []);

      expect(result.usedCount).toBe(5);
      expect(result.totalCapacity).toBe(5);
      expect(result.allTickets.map((t) => t.number)).toEqual([1, 2, 3, 4, 5]);

      expect(result.allocations[0]).toMatchObject({
        wantedTickets: 3,
        assignedTickets: 3,
        tickets: [1, 2, 3],
        remainderCoins: 50,
        winProbability: 60,
      });
      expect(result.allocations[1]).toMatchObject({
        wantedTickets: 4,
        assignedTickets: 2,
        tickets: [4, 5],
        remainderCoins: 20,
        winProbability: 40,
      });
      expect(result.allocations[2]).toMatchObject({
        wantedTickets: 2,
        assignedTickets: 0,
        tickets: [],
        remainderCoins: 50,
        winProbability: 0,
      });
    });

    it('handles exact capacity match cleanly without overflow', () => {
      const participants = [
        makeParticipant('p1', 'A', 200),
        makeParticipant('p2', 'B', 300),
      ];

      const result = computeRaffle(participants, makeSettings({ total: 5 }), []);

      expect(result.usedCount).toBe(5);
      expect(result.allocations[0].assignedTickets).toBe(2);
      expect(result.allocations[1].assignedTickets).toBe(3);
    });

    it('handles zero or negative total capacity safely', () => {
      const participants = [makeParticipant('p1', 'Alice', 500)];

      const zeroCap = computeRaffle(participants, makeSettings({ total: 0 }), []);
      expect(zeroCap.usedCount).toBe(0);
      expect(zeroCap.totalCapacity).toBe(0);
      expect(zeroCap.allTickets).toEqual([]);
      expect(zeroCap.eligibleTickets).toEqual([]);
      expect(zeroCap.allocations[0]).toMatchObject({
        wantedTickets: 5,
        assignedTickets: 0,
        tickets: [],
        winProbability: 0,
      });

      const negCap = computeRaffle(participants, makeSettings({ total: -25 }), []);
      expect(negCap.usedCount).toBe(0);
      expect(negCap.totalCapacity).toBe(0);
      expect(negCap.allocations[0].assignedTickets).toBe(0);

      const nanCap = computeRaffle(participants, makeSettings({ total: Number.NaN }), []);
      expect(nanCap.usedCount).toBe(0);
      expect(nanCap.totalCapacity).toBe(0);

      const fractionalCap = computeRaffle(participants, makeSettings({ total: 3.9 }), []);
      expect(fractionalCap.totalCapacity).toBe(3);
      expect(fractionalCap.usedCount).toBe(3);
      expect(fractionalCap.allocations[0].tickets).toEqual([1, 2, 3]);
    });
  });

  describe('winner exclusion & probability calculation', () => {
    it('treats all assigned tickets as eligible when winners list is empty regardless of exclude flag', () => {
      const participants = [
        makeParticipant('p1', 'Ana', 300),
        makeParticipant('p2', 'Bruno', 100),
      ];

      const withExclude = computeRaffle(participants, makeSettings({ exclude: true }), []);
      const withoutExclude = computeRaffle(participants, makeSettings({ exclude: false }), []);

      expect(withExclude.eligibleTickets).toEqual(withExclude.allTickets);
      expect(withoutExclude.eligibleTickets).toEqual(withoutExclude.allTickets);
      expect(withExclude.allocations[0].winProbability).toBe(75);
      expect(withExclude.allocations[1].winProbability).toBe(25);
      expect(withoutExclude.allocations[0].winProbability).toBe(75);
      expect(withoutExclude.allocations[1].winProbability).toBe(25);
    });

    it('rounds probabilities to 2 decimal places accurately', () => {
      const participants = [
        makeParticipant('p1', 'A', 100),
        makeParticipant('p2', 'B', 100),
        makeParticipant('p3', 'C', 100),
      ];

      const result = computeRaffle(participants, makeSettings(), []);

      expect(result.allocations[0].winProbability).toBe(33.33);
      expect(result.allocations[1].winProbability).toBe(33.33);
      expect(result.allocations[2].winProbability).toBe(33.33);
    });

    it('excludes previous winners from eligibleTickets and redistributes winProbability when exclude is true', () => {
      const participants = [
        makeParticipant('p1', 'Ana', 200),    // 2 tickets -> winner (excluded)
        makeParticipant('p2', 'Bruno', 300),  // 3 tickets -> 75% of remaining 4
        makeParticipant('p3', 'Carla', 100),  // 1 ticket  -> 25% of remaining 4
      ];
      const winners = [makeWinner('p1', 'Ana', 1)];

      const result = computeRaffle(participants, makeSettings({ exclude: true }), winners);

      // Total tickets still preserved for auditability
      expect(result.usedCount).toBe(6);
      expect(result.allTickets).toHaveLength(6);

      // Only non-winner tickets remain eligible
      expect(result.eligibleTickets).toHaveLength(4);
      expect(result.eligibleTickets.every((t) => t.participantId !== 'p1')).toBe(true);

      expect(result.allocations[0].winProbability).toBe(0);
      expect(result.allocations[1].winProbability).toBe(75);
      expect(result.allocations[2].winProbability).toBe(25);
    });

    it('keeps previous winners eligible and retains their probabilities when exclude is false', () => {
      const participants = [
        makeParticipant('p1', 'Ana', 200),
        makeParticipant('p2', 'Bruno', 200),
      ];
      const winners = [makeWinner('p1', 'Ana', 1)];

      const result = computeRaffle(participants, makeSettings({ exclude: false }), winners);

      expect(result.eligibleTickets).toHaveLength(4);
      expect(result.allocations[0].winProbability).toBe(50);
      expect(result.allocations[1].winProbability).toBe(50);
    });

    it('returns empty eligibleTickets and 0% probability for everyone when all ticket holders have won with exclude enabled', () => {
      const participants = [
        makeParticipant('p1', 'Ana', 200),
        makeParticipant('p2', 'Bruno', 100),
        makeParticipant('p3', 'ZeroCoins', 50),
      ];
      const winners = [
        makeWinner('p1', 'Ana', 1, 'w1'),
        makeWinner('p2', 'Bruno', 3, 'w2'),
      ];

      const result = computeRaffle(participants, makeSettings({ exclude: true }), winners);

      expect(result.usedCount).toBe(3);
      expect(result.eligibleTickets).toEqual([]);
      expect(result.allocations.every((a) => a.winProbability === 0)).toBe(true);
    });

    it('gracefully handles duplicate winner records and winners not present in the participants list', () => {
      const participants = [
        makeParticipant('p1', 'Ana', 100),
        makeParticipant('p2', 'Bruno', 100),
      ];
      const winners = [
        makeWinner('p1', 'Ana', 1, 'w1'),
        makeWinner('p1', 'Ana', 1, 'w2'),
        makeWinner('ghost-id', 'Removed User', 99, 'w3'),
      ];

      const result = computeRaffle(participants, makeSettings({ exclude: true }), winners);

      expect(result.eligibleTickets).toHaveLength(1);
      expect(result.eligibleTickets[0].participantId).toBe('p2');
      expect(result.allocations[0].winProbability).toBe(0);
      expect(result.allocations[1].winProbability).toBe(100);
    });
  });

  describe('edge cases, defensive guards & scalability', () => {
    it('handles an empty participants list with empty or populated winners', () => {
      const emptyBoth = computeRaffle([], makeSettings({ total: 100 }), []);
      expect(emptyBoth).toEqual({
        allocations: [],
        allTickets: [],
        usedCount: 0,
        totalCapacity: 100,
        eligibleTickets: [],
      });

      const withStaleWinners = computeRaffle(
        [],
        makeSettings({ total: 100, exclude: true }),
        [makeWinner('p1', 'Former Participant', 1)]
      );
      expect(withStaleWinners).toEqual({
        allocations: [],
        allTickets: [],
        usedCount: 0,
        totalCapacity: 100,
        eligibleTickets: [],
      });
    });

    it('handles very large coin values causing pool overflow without crashing or miscounting', () => {
      const participants = [
        makeParticipant('p1', 'Whale', 1_000_000_075),
        makeParticipant('p2', 'MaxSafe', Number.MAX_SAFE_INTEGER),
        makeParticipant('p3', 'Regular', 500),
      ];

      const result = computeRaffle(participants, makeSettings({ rate: 100, total: 25, start: 1 }), []);

      expect(result.usedCount).toBe(25);
      expect(result.totalCapacity).toBe(25);
      expect(result.allTickets).toHaveLength(25);

      expect(result.allocations[0]).toMatchObject({
        wantedTickets: 10_000_000,
        assignedTickets: 25,
        remainderCoins: 75,
        winProbability: 100,
      });
      expect(result.allocations[0].tickets).toHaveLength(25);
      expect(result.allocations[0].tickets[0]).toBe(1);
      expect(result.allocations[0].tickets[24]).toBe(25);

      expect(result.allocations[1]).toMatchObject({
        wantedTickets: Math.floor(Number.MAX_SAFE_INTEGER / 100),
        assignedTickets: 0,
        tickets: [],
        remainderCoins: Number.MAX_SAFE_INTEGER % 100,
        winProbability: 0,
      });
      expect(result.allocations[2]).toMatchObject({
        wantedTickets: 5,
        assignedTickets: 0,
        tickets: [],
        remainderCoins: 0,
        winProbability: 0,
      });
    });

    it('handles participants with zero, negative, or non-finite coin balances safely', () => {
      const participants = [
        makeParticipant('p1', 'Zero', 0),
        makeParticipant('p2', 'Negative', -250),
        makeParticipant('p3', 'NaNCoins', Number.NaN),
        makeParticipant('p4', 'PosInfinity', Number.POSITIVE_INFINITY),
        makeParticipant('p5', 'NegInfinity', Number.NEGATIVE_INFINITY),
        makeParticipant('p6', 'Valid', 100),
      ];

      const result = computeRaffle(participants, makeSettings({ rate: 100 }), []);

      expect(result.usedCount).toBe(1);
      for (let i = 0; i < 5; i++) {
        expect(result.allocations[i]).toMatchObject({
          wantedTickets: 0,
          assignedTickets: 0,
          remainderCoins: 0,
          winProbability: 0,
        });
      }
      expect(result.allocations[5]).toMatchObject({
        wantedTickets: 1,
        assignedTickets: 1,
        remainderCoins: 0,
        winProbability: 100,
      });
    });

    it('guards against invalid rate values (0, negative, NaN, Infinity) without producing NaN or Infinity', () => {
      const participants = [makeParticipant('p1', 'Alice', 350)];

      for (const badRate of [0, -100, Number.NaN, Number.POSITIVE_INFINITY]) {
        const result = computeRaffle(participants, makeSettings({ rate: badRate }), []);

        expect(result.usedCount).toBe(0);
        expect(result.allTickets).toEqual([]);
        expect(result.allocations[0]).toMatchObject({
          wantedTickets: 0,
          assignedTickets: 0,
          tickets: [],
          remainderCoins: 350,
          winProbability: 0,
        });
      }
    });

    it('supports very large ticket pools (1 billion) on-demand for asc and desc without exhausting memory', () => {
      const participants = [
        makeParticipant('p1', 'HighRoller', 300),
        makeParticipant('p2', 'Challenger', 200),
      ];

      const ascHuge = computeRaffle(
        participants,
        makeSettings({ total: 1_000_000_000, start: 1, order: 'asc' }),
        []
      );
      expect(ascHuge.totalCapacity).toBe(1_000_000_000);
      expect(ascHuge.usedCount).toBe(5);
      expect(ascHuge.allocations[0].tickets).toEqual([1, 2, 3]);
      expect(ascHuge.allocations[1].tickets).toEqual([4, 5]);

      const descHuge = computeRaffle(
        participants,
        makeSettings({ total: 1_000_000_000, start: 1, order: 'desc' }),
        []
      );
      expect(descHuge.usedCount).toBe(5);
      expect(descHuge.allocations[0].tickets).toEqual([999_999_998, 999_999_999, 1_000_000_000]);
      expect(descHuge.allocations[1].tickets).toEqual([999_999_996, 999_999_997]);
    });

    it('does not mutate input participants, settings, or winners', () => {
      const participants = [
        makeParticipant('p1', 'Alice', 300),
        makeParticipant('p2', 'Bruno', 200),
      ];
      const settings = makeSettings({ order: 'random', seed: 77, total: 20 });
      const winners = [makeWinner('p1', 'Alice', 5)];

      const participantsSnapshot = structuredClone(participants);
      const settingsSnapshot = structuredClone(settings);
      const winnersSnapshot = structuredClone(winners);

      computeRaffle(participants, settings, winners);

      expect(participants).toEqual(participantsSnapshot);
      expect(settings).toEqual(settingsSnapshot);
      expect(winners).toEqual(winnersSnapshot);
    });
  });
});
