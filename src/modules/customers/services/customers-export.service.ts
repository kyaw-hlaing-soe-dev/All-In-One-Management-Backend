import { Injectable } from '@nestjs/common';

export interface CustomerExportRow {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  createdAt: Date;
}

function csvCell(value: string | null): string {
  const safe = value ?? '';
  const formulaSafe = /^[=+\-@]/.test(safe.trimStart()) ? `'${safe}` : safe;
  return `"${formulaSafe.replaceAll('"', '""')}"`;
}

@Injectable()
export class CustomersExportService {
  toCsv(customers: CustomerExportRow[]): string {
    const rows = [
      ['id', 'name', 'phone', 'address', 'createdAt'],
      ...customers.map((customer) => [
        customer.id,
        customer.name,
        customer.phone,
        customer.address,
        customer.createdAt.toISOString(),
      ]),
    ];
    return (
      '\uFEFF' + rows.map((row) => row.map(csvCell).join(',')).join('\r\n')
    );
  }
}
