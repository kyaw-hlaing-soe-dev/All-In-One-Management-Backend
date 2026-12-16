import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';

export const DATABASE_READINESS = Symbol('DATABASE_READINESS');

export interface DatabaseReadiness {
  check(): Promise<void>;
}

@Injectable()
export class HealthService {
  constructor(
    @Inject(DATABASE_READINESS)
    private readonly database: DatabaseReadiness,
  ) {}

  live() {
    return { status: 'ok' as const };
  }

  async ready() {
    try {
      await this.database.check();
    } catch (error) {
      throw new ServiceUnavailableException('Database is unavailable', {
        cause: error,
      });
    }
    return { status: 'ok' as const, checks: { database: 'ok' as const } };
  }
}
