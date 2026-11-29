import { describe, it, expect } from 'vitest';
import {
  detectCsvDelimiter,
  parseCsvRows,
  parseCoinsValue,
  parseParticipantCsv,
  validateCsvFile,
} from './csvImport';
import { exportToCsv, DEFAULT_SETTINGS } from './raffle';

describe('csvImport', () => {
  describe('validateCsvFile', () => {
    it('accepts valid .csv files within size limits', () => {
      expect(validateCsvFile({ name: 'participantes.csv', size: 1024, type: 'text/csv' })).toEqual({
        ok: true,
      });
      expect(validateCsvFile({ name: 'LISTA.CSV', size: 50, type: '' })).toEqual({ ok: true });
    });

    it('rejects non-csv extensions, empty files, and oversized files', () => {
      expect(validateCsvFile({ name: 'dados.xlsx', size: 500, type: 'application/octet-stream' }).ok).toBe(false);
      expect(validateCsvFile({ name: 'vazio.csv', size: 0, type: 'text/csv' }).ok).toBe(false);
      expect(validateCsvFile({ name: 'gigante.csv', size: 3 * 1024 * 1024, type: 'text/csv' }).ok).toBe(false);
    });
  });

  describe('parseCoinsValue', () => {
    it('parses valid integer, formatted, and unit-suffixed coin values', () => {
      expect(parseCoinsValue('0')).toBe(0);
      expect(parseCoinsValue('350')).toBe(350);
      expect(parseCoinsValue(' 1.500 ')).toBe(1500);
      expect(parseCoinsValue('2,250')).toBe(2250);
      expect(parseCoinsValue('400 moedas')).toBe(400);
      expect(parseCoinsValue('250 coins')).toBe(250);
      expect(parseCoinsValue('100 pts')).toBe(100);
    });

    it('rejects empty, negative, and non-numeric values', () => {
      expect(parseCoinsValue('')).toBeNull();
      expect(parseCoinsValue('-100')).toBeNull();
      expect(parseCoinsValue('abc')).toBeNull();
      expect(parseCoinsValue('12.5')).toBeNull();
    });
  });

  describe('detectCsvDelimiter & parseCsvRows', () => {
    it('detects comma, semicolon, and tab delimiters accurately', () => {
      expect(detectCsvDelimiter('name,coins\nAna,300\nBruno,200')).toBe(',');
      expect(detectCsvDelimiter('Nome;Moedas\nAna;300\nBruno;200')).toBe(';');
      expect(detectCsvDelimiter('Nome\tMoedas\nAna\t300\nBruno\t200')).toBe('\t');
    });

    it('handles RFC 4180 quoted fields with commas, escaped quotes, and BOM', () => {
      const csv = '\uFEFFname,coin\r\n"Silva, Ana",350\r\n"Maria ""Bia"" Costa","1,200"\r\n';
      const { rows, delimiter } = parseCsvRows(csv);
      expect(delimiter).toBe(',');
      expect(rows).toHaveLength(3);
      expect(rows[1].cells).toEqual(['Silva, Ana', '350']);
      expect(rows[2].cells).toEqual(['Maria "Bia" Costa', '1,200']);
    });
  });

  describe('parseParticipantCsv', () => {
    it('parses standard English name,coin CSV headers without importing the header as a participant', () => {
      const csv = [
        'name,coin',
        'Ana Beatriz,350',
        'Carlos Eduardo,500',
        'Mariana Silva,0',
      ].join('\n');

      const result = parseParticipantCsv(csv);
      expect(result.hasHeader).toBe(true);
      expect(result.nameColIdx).toBe(0);
      expect(result.coinsColIdx).toBe(1);
      expect(result.skippedRows).toHaveLength(0);
      expect(result.participants).toEqual([
        { name: 'Ana Beatriz', coins: 350 },
        { name: 'Carlos Eduardo', coins: 500 },
        { name: 'Mariana Silva', coins: 0 },
      ]);
    });

    it('supports Portuguese headers, semicolon delimiter, extra columns, and reversed column order', () => {
      const csv = [
        'ID;Moedas;Email;Nome;Observação',
        '1;450;ana@example.com;Ana Beatriz;VIP',
        '2;1.200;carlos@example.com;Carlos Eduardo;Live',
      ].join('\n');

      const result = parseParticipantCsv(csv);
      expect(result.hasHeader).toBe(true);
      expect(result.delimiter).toBe(';');
      expect(result.nameColIdx).toBe(3);
      expect(result.coinsColIdx).toBe(1);
      expect(result.participants).toEqual([
        { name: 'Ana Beatriz', coins: 450 },
        { name: 'Carlos Eduardo', coins: 1200 },
      ]);
    });

    it('supports headerless 2-column CSVs in either name,coins or coins,name order', () => {
      const normal = parseParticipantCsv('Ana,300\nBruno,150');
      expect(normal.hasHeader).toBe(false);
      expect(normal.participants).toEqual([
        { name: 'Ana', coins: 300 },
        { name: 'Bruno', coins: 150 },
      ]);

      const reversed = parseParticipantCsv('300,Ana\n150,Bruno');
      expect(reversed.hasHeader).toBe(false);
      expect(reversed.nameColIdx).toBe(1);
      expect(reversed.coinsColIdx).toBe(0);
      expect(reversed.participants).toEqual([
        { name: 'Ana', coins: 300 },
        { name: 'Bruno', coins: 150 },
      ]);
    });

    it('respects explicit column index overrides and hasHeader toggle', () => {
      const csv = [
        'ColA,ColB,ColC',
        'Grupo 1,Lucas Gabriel,750',
        'Grupo 2,Juliana Costa,250',
      ].join('\n');

      const result = parseParticipantCsv(csv, {
        hasHeader: true,
        nameColIdx: 1,
        coinsColIdx: 2,
      });

      expect(result.participants).toEqual([
        { name: 'Lucas Gabriel', coins: 750 },
        { name: 'Juliana Costa', coins: 250 },
      ]);
    });

    it('reports skipped rows for missing names, negative values, and non-numeric coins', () => {
      const csv = [
        'name,coins',
        'Ana,300',
        ',200',
        'Bruno,-50',
        'Carla,cem',
        'Diego,',
        'Elena,400',
      ].join('\n');

      const result = parseParticipantCsv(csv);
      expect(result.participants).toEqual([
        { name: 'Ana', coins: 300 },
        { name: 'Elena', coins: 400 },
      ]);
      expect(result.skippedRows).toHaveLength(4);
      expect(result.skippedRows.map((r) => r.rowNumber)).toEqual([3, 4, 5, 6]);
    });

    it('applies defaultCoins to rows with blank coin cells when configured', () => {
      const csv = 'name,coins\nAna,300\nBruno,\n';
      const result = parseParticipantCsv(csv, { defaultCoins: 100 });
      expect(result.participants).toEqual([
        { name: 'Ana', coins: 300 },
        { name: 'Bruno', coins: 100 },
      ]);
      expect(result.skippedRows).toHaveLength(0);
    });

    it('round-trips CSV files exported by exportToCsv (with # comment metadata and semicolon headers)', () => {
      const exported = exportToCsv(
        [
          {
            participant: { id: 'p1', name: 'Ana Beatriz', coins: 350, addedAt: 1 },
            assignedTickets: 3,
            tickets: [1, 2, 3],
            winProbability: 60,
          },
          {
            participant: { id: 'p2', name: 'Carlos Eduardo', coins: 200, addedAt: 2 },
            assignedTickets: 2,
            tickets: [4, 5],
            winProbability: 40,
          },
        ],
        DEFAULT_SETTINGS
      );

      const reimported = parseParticipantCsv(exported);
      expect(reimported.hasHeader).toBe(true);
      expect(reimported.delimiter).toBe(';');
      expect(reimported.participants).toEqual([
        { name: 'Ana Beatriz', coins: 350 },
        { name: 'Carlos Eduardo', coins: 200 },
      ]);
    });
  });
});
