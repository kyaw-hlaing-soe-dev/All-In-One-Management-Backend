import { describe, expect, it } from 'vitest';
import { CustomersExportService } from '../services/customers-export.service.js';

describe('CustomersExportService', () => {
  it('prefixes formula-like cells and escapes quotes in UTF-8 BOM CSV output', () => {
    const service = new CustomersExportService();
    const csv = service.toCsv([
      {
        id: 'c-1',
        name: '=cmd|"calc"!A0',
        phone: '+959123456',
        address: 'No "12", Yangon',
        createdAt: new Date('2026-12-16T00:00:00.000Z'),
      },
    ]);

    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('"\'=cmd|""calc""!A0"');
    expect(csv).toContain('"\'+959123456"');
    expect(csv).toContain('"No ""12"", Yangon"');
  });
});
