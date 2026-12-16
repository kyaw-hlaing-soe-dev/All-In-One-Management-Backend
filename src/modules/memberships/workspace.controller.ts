import {
  Controller,
  Get,
  Post,
  Req,
  UseGuards,
  ForbiddenException,
  Inject,
  ConflictException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../../infrastructure/database/prisma.service.js';
import {
  ClerkIdentity,
  clerk,
  SessionAuthGuard,
  type SessionRequest,
} from '../auth/index.js';
@Controller('api/v1')
@UseGuards(SessionAuthGuard)
export class WorkspaceController {
  constructor(
    @Inject(PrismaService) private db: PrismaService,
    @Inject(ClerkIdentity) private identity: ClerkIdentity,
  ) {}
  @Post('auth/sync')
  async sync(@Req() req: SessionRequest) {
    const { subject, organization } = req;
    const identity = await clerk()
      .users.getUser(subject)
      .catch(() => {
        throw new ServiceUnavailableException();
      });
    const email = identity.primaryEmailAddress?.emailAddress;
    if (
      !email ||
      identity.primaryEmailAddress?.verification?.status !== 'verified' ||
      identity.banned ||
      identity.locked
    )
      throw new ForbiddenException();
    const displayName = identity.fullName || email;
    const membership = organization
      ? await this.identity.membership(subject, organization)
      : null;
    if (organization && !membership) throw new ForbiddenException();
    await this.db.$transaction(async (tx) => {
      const user = await tx.user.upsert({
        where: { clerkId: subject },
        create: { clerkId: subject, displayName, email },
        update: { displayName, email },
      });
      if (user.status !== 'ACTIVE') throw new ForbiddenException();
      if (!organization || !membership) return;
      let shop = await tx.business.findUnique({
        where: { clerkOrgId: organization },
      });
      if (!shop) {
        if (membership.role !== 'OWNER')
          throw new ConflictException('Owner must set up this shop first');
        const settings = await tx.platformSetting.findFirst({
          where: { key: 'platform' },
          orderBy: { version: 'desc' },
        });
        const flags = settings?.value as
          { registration?: boolean; defaultActive?: boolean } | undefined;
        if (flags?.registration === false) throw new ForbiddenException();
        shop = await tx.business.create({
          data: {
            clerkOrgId: organization,
            name: membership.name,
            status: flags?.defaultActive === false ? 'SUSPENDED' : 'ACTIVE',
            profile: { create: {} },
          },
        });
      }
      const businessId = shop.id,
        userId = user.id;
      await tx.businessMember.upsert({
        where: { businessId_userId: { businessId, userId } },
        create: { businessId, userId, role: membership.role },
        update: { role: membership.role },
      });
    });
    return this.me(req);
  }
  @Get('auth/me')
  async me(@Req() req: SessionRequest) {
    const u = await this.db.user.findUnique({
      where: { clerkId: req.subject },
      include: {
        memberships: {
          where: {
            status: 'ACTIVE',
            business: { status: 'ACTIVE', clerkOrgId: req.organization ?? '' },
          },
          include: { business: true },
        },
      },
    });
    if (!u || u.status !== 'ACTIVE') throw new ForbiddenException();
    const businesses = u.memberships.map((m) => ({
      id: m.businessId,
      name: m.business.name,
      role: m.role,
      currency: 'MMK',
      timezone: 'Asia/Yangon',
      language: 'my',
      slug: m.businessId,
    }));
    return {
      data: {
        user: { id: u.id, displayName: u.displayName, email: u.email },
        businesses,
        capabilities: Object.fromEntries(
          businesses.map((b) => [
            b.id,
            b.role === 'STAFF'
              ? ['dashboard', 'checkout']
              : ['dashboard', 'orders', 'customers', 'products', 'analytics'],
          ]),
        ),
      },
    };
  }
  @Get('businesses')
  async list(@Req() req: SessionRequest) {
    return { data: (await this.me(req)).data.businesses };
  }
}
