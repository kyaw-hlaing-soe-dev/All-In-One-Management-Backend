import { Module } from '@nestjs/common';
import { SessionAuthGuard } from './guards/session-auth.guard.js';
@Module({ providers: [SessionAuthGuard], exports: [SessionAuthGuard] })
export class AuthModule {}
