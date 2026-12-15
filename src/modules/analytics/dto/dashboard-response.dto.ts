import type { Period } from '../services/dashboard-period.js';

export interface DashboardResponse {
  period: Period;
  timezone: 'Asia/Yangon';
  currency: 'MMK';
  generatedAt: string;
  summary: { sales: string | null; orders: number; customers: number | null };
  tasks: Array<{ key: 'confirm' | 'ship' | 'payment'; count: number }>;
  stock: Array<{ product: string; variant?: string; remaining: number }>;
  orders: Array<{
    id: string;
    customer: string | null;
    amount: string | null;
    status: 'new' | 'confirmed' | 'packed' | 'delivered';
  }>;
}
