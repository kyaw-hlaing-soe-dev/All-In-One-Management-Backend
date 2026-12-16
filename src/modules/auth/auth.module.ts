import { Module } from '@nestjs/common';
import { SessionAuthGuard } from './guards/session-auth.guard.js';
import { ClerkIdentity } from './clerk-identity.js';
@Module({
  providers: [ClerkIdentity, SessionAuthGuard],
  exports: [ClerkIdentity, SessionAuthGuard],
})
export class AuthModule {}
