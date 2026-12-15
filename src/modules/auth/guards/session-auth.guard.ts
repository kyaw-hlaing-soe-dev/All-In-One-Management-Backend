import {
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';

export type SessionRequest = Request & { subject: string };

function accessToken(request: Request) {
  const header = request.headers.authorization;
  const token =
    header === undefined
      ? request.headers.cookie
          ?.split(';')
          .map((part) => part.trim())
          .find((part) => part.startsWith('ordexa_access='))
          ?.slice('ordexa_access='.length)
      : /^Bearer (\S+)$/i.exec(header)?.[1];
  if (!token || !/^[-\w]+\.[-\w]+\.[-\w]+$/.test(token))
    throw new UnauthorizedException();
  return token;
}

@Injectable()
export class SessionAuthGuard implements CanActivate {
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<SessionRequest>();
    const token = accessToken(request);
    const issuer = process.env.SUPABASE_URL?.replace(/\/+$/, '');
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!issuer || !key) throw new ServiceUnavailableException();
    // Only trust an identity returned by the configured Auth service for this exact token.
    let response: Response;
    try {
      response = await fetch(issuer + '/auth/v1/user', {
        headers: { apikey: key, Authorization: 'Bearer ' + token },
        redirect: 'error',
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new ServiceUnavailableException();
    }
    if (!response.ok) {
      if ([400, 401, 403].includes(response.status))
        throw new UnauthorizedException();
      throw new ServiceUnavailableException();
    }
    const user = (await response.json()) as {
      id?: string;
      is_anonymous?: boolean;
    };
    try {
      const claims = JSON.parse(
        Buffer.from(token.split('.')[1], 'base64url').toString(),
      ) as Record<string, unknown>;
      if (
        !user.id ||
        user.is_anonymous ||
        claims.sub !== user.id ||
        claims.iss !== issuer + '/auth/v1' ||
        claims.aud !== 'authenticated' ||
        typeof claims.exp !== 'number' ||
        claims.exp <= Date.now() / 1000
      )
        throw new UnauthorizedException();
      request.subject = user.id;
      return true;
    } catch {
      throw new UnauthorizedException();
    }
  }
}
