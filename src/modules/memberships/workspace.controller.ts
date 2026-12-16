import {
  Body,
  Controller,
  ConflictException,
  ForbiddenException,
  Get,
  Header,
  Inject,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { parse } from '../../common/pipes/parse.js';
import {
  ClerkIdentity,
  SessionAuthGuard,
  type SessionRequest,
} from '../auth/index.js';
import { ShopService } from './shop.service.js';
import { WorkspaceService } from './services/workspace.service.js';

const memberUpdate = z
  .strictObject({
    role: z.enum(['MANAGER', 'STAFF']).optional(),
    status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
  })
  .refine((value) => value.role !== undefined || value.status !== undefined);

@Controller('api/v1')
@UseGuards(SessionAuthGuard)
export class WorkspaceController {
  constructor(
    @Inject(WorkspaceService) private readonly workspaces: WorkspaceService,
    @Inject(ShopService) private readonly shops: ShopService,
    @Inject(ClerkIdentity)
    private readonly identity: Pick<
      ClerkIdentity,
      'membership' | 'updateMembershipRole'
    >,
  ) {}
  @Post('auth/sync')
  async sync(@Req() req: SessionRequest) {
    return this.workspaces.sync(req.subject, req.organization);
  }

  @Get('auth/me')
  async me(@Req() req: SessionRequest) {
    return this.workspaces.me(req.subject, req.organization);
  }

  @Get('businesses')
  async list(@Req() req: SessionRequest) {
    return this.workspaces.list(req.subject, req.organization);
  }

  @Post('businesses')
  async register(@Req() req: SessionRequest) {
    return this.workspaces.register(req.subject, req.organization);
  }

  @Get('businesses/:businessId/members')
  @Header('Cache-Control', 'private, no-store')
  async members(
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Req() req: SessionRequest,
  ) {
    return this.shops.run(req, businessId, 'manage', async (tx, actor) => {
      if (actor.role !== 'OWNER') throw new ForbiddenException();
      const members = await tx.businessMember.findMany({
        where: { businessId },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: {
          user: {
            select: { id: true, displayName: true, email: true },
          },
        },
      });
      return members.map((member) => ({
        id: member.id,
        userId: member.user.id,
        name: member.user.displayName,
        email: member.user.email,
        role: member.role,
        status: member.status,
        joinedAt: member.createdAt.toISOString(),
      }));
    });
  }

  @Patch('businesses/:businessId/members/:memberId')
  @Header('Cache-Control', 'private, no-store')
  async updateMember(
    @Param('businessId', ParseUUIDPipe) businessId: string,
    @Param('memberId', ParseUUIDPipe) memberId: string,
    @Req() req: SessionRequest,
    @Body() body: unknown,
  ) {
    const change = parse(memberUpdate, body);
    const result = await this.shops.run(
      req,
      businessId,
      'manage',
      async (tx, actor) => {
        if (actor.role !== 'OWNER') throw new ForbiddenException();
        const member = await tx.businessMember.findFirst({
          where: { id: memberId, businessId },
          include: {
            user: {
              select: {
                id: true,
                displayName: true,
                email: true,
                clerkId: true,
              },
            },
          },
        });
        if (!member) throw new NotFoundException();
        if (member.id === actor.id || member.role === 'OWNER')
          throw new ForbiddenException();
        return {
          ...member,
          role: member.role as 'MANAGER' | 'STAFF',
        };
      },
    );
    const previous = result.data;
    const role = change.role ?? previous.role;
    const status = change.status ?? previous.status;
    if (role === previous.role && status === previous.status) {
      return {
        data: {
          id: previous.id,
          userId: previous.user.id,
          name: previous.user.displayName,
          email: previous.user.email,
          role: previous.role,
          status: previous.status,
          joinedAt: previous.createdAt.toISOString(),
        },
      };
    }

    const organization = req.organization;
    const updateProviderRole = role !== previous.role;
    if (updateProviderRole) {
      if (!organization || !previous.user.clerkId)
        throw new ConflictException('Provider membership is unavailable');
      await this.identity.updateMembershipRole(
        previous.user.clerkId,
        organization,
        role,
      );
    }
    try {
      return await this.shops.run(
        req,
        businessId,
        'manage',
        async (tx, actor) => {
          if (actor.role !== 'OWNER') throw new ForbiddenException();
          const member = await tx.businessMember.findFirst({
            where: { id: memberId, businessId },
            include: {
              user: {
                select: { id: true, displayName: true, email: true },
              },
            },
          });
          if (
            !member ||
            member.role !== previous.role ||
            member.status !== previous.status
          )
            throw new ConflictException('Membership changed; reload and retry');
          const updated = await tx.businessMember.update({
            where: { id: member.id },
            data: { role, status },
            include: {
              user: {
                select: { id: true, displayName: true, email: true },
              },
            },
          });
          await tx.businessAuditLog.create({
            data: {
              businessId,
              actorId: actor.id,
              action: 'membership.updated',
              resourceType: 'membership',
              resourceId: member.id,
              previousValues: {
                role: member.role,
                status: member.status,
              },
              newValues: { role, status },
              requestId: randomUUID(),
            },
          });
          return {
            id: updated.id,
            userId: updated.user.id,
            name: updated.user.displayName,
            email: updated.user.email,
            role: updated.role,
            status: updated.status,
            joinedAt: updated.createdAt.toISOString(),
          };
        },
      );
    } catch (error) {
      if (updateProviderRole && organization && previous.user.clerkId) {
        const currentMembership = await this.identity
          .membership(previous.user.clerkId, organization)
          .catch(() => null);
        if (currentMembership?.role === role)
          await this.identity
            .updateMembershipRole(
              previous.user.clerkId,
              organization,
              previous.role,
            )
            .catch(() => undefined);
      }
      throw error;
    }
  }
}
