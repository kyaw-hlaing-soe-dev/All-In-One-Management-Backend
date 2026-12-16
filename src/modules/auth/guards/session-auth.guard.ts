import {
  Inject,
  Injectable,
  UnauthorizedException,
  ForbiddenException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { ClerkIdentity, type Identity } from '../clerk-identity.js';
export type SessionRequest = Request &
  Identity & { shopRole?: 'OWNER' | 'MANAGER' | 'STAFF' };
@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    @Inject(ClerkIdentity) private readonly identity: ClerkIdentity,
  ) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<SessionRequest>();
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedException();
    const verified = await this.identity.verify(token);
    Object.assign(req, verified);
    if (req.params.businessId) {
      if (!verified.organization) throw new ForbiddenException();
      const member = await this.identity.membership(
        verified.subject,
        verified.organization,
      );
      if (!member) throw new ForbiddenException();
      req.shopRole = member.role;
    }
    return true;
  }
}
