// src/api/auth/auth.controller.ts
import { Controller, Post, Get, Body, UseGuards, Req, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ApiBody, ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { JwtAuthGuard } from './jwt-auth.guard';
import { TenantContextService } from '../rbac/services/tenant-context.service';
import { PermissionService } from '../rbac/services/permission.service';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
        private readonly tenantContextService: TenantContextService,
        private readonly permissionService: PermissionService,
    ) { }

    @Post('login')
    @ApiBody({ type: LoginDto })
    @ApiOperation({ summary: 'Login user' })
    @ApiResponse({
        status: 200,
        description: 'Login successful with permissions',
        schema: {
            example: {
                access_token: 'eyJhbGc...',
                user: {
                    id: 'uuid',
                    email: 'user@example.com',
                    tenant_id: 'uuid',
                    status: 'Active',
                    roles: ['Sales Rep'],
                    is_pos_user: true,
                    pos_user_type: 'COBRANZA',
                    billing_branch_id: 'uuid',
                    fiscal_configuration_id: 'uuid',
                    permissions: {
                        'Lead Management': [
                            { id: 1, action: 'Read', description: 'View leads' },
                            { id: 2, action: 'Create', description: 'Create leads' }
                        ]
                    }
                }
            }
        }
    })
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto.email, dto.password, dto.organization_id);
    }

    @Post('switch-organization')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Cambiar la sesión a otra organización con acceso' })
    switchOrganization(
        @Req() req: { user?: Record<string, unknown> },
        @Body() body: { organization_id?: string },
    ) {
        const { userId } = this.resolveAuthContext(req);
        if (!body?.organization_id) {
            throw new UnauthorizedException('organization_id es requerido');
        }
        return this.authService.switchOrganization(userId, body.organization_id);
    }

    @Post('refresh')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Refresh authentication token with current permissions' })
    @ApiResponse({
        status: 200,
        description: 'Token refreshed successfully with updated permissions',
        schema: {
            example: {
                access_token: 'eyJhbGc...',
                user: {
                    id: 'uuid',
                    email: 'user@example.com',
                    tenant_id: 'uuid',
                    status: 'Active',
                    roles: ['Sales Rep'],
                    permissions_flat: ['customer:read', 'customer:create'],
                    permissions_version: 2
                }
            }
        }
    })
    @ApiResponse({
        status: 401,
        description: 'Invalid or expired token',
        schema: {
            example: {
                statusCode: 401,
                message: 'Invalid or expired token',
                error: 'Unauthorized'
            }
        }
    })
    async refresh(@Req() req: { user?: Record<string, unknown> }) {
        const { userId, tenantId } = this.resolveAuthContext(req);
        return this.authService.refresh(userId, tenantId);
    }

    @Get('me/permissions')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Get current user permissions' })
    @ApiResponse({
        status: 200,
        description: 'User permissions grouped by module',
        schema: {
            example: {
                user_id: 'uuid',
                tenant_id: 'uuid',
                permissions: ['Customer:Read', 'Customer:Create', 'Lead:Read'],
                permissions_by_module: {
                    'Customer Management': [
                        { id: 1, action: 'Read', description: 'View customers' },
                        { id: 2, action: 'Create', description: 'Create customers' }
                    ],
                    'Lead Management': [
                        { id: 3, action: 'Read', description: 'View leads' }
                    ]
                }
            }
        }
    })
    async getCurrentUserPermissions(@Req() req: { user?: Record<string, unknown> }) {
        const { userId, tenantId } = this.resolveAuthContext(req);

        const permissions = await this.permissionService.getUserPermissions(userId, tenantId);

        // Group permissions by module
        const permissionsByModule = permissions.reduce((acc: any, perm: any) => {
            const moduleName = perm.module?.name || 'System';
            if (!acc[moduleName]) {
                acc[moduleName] = [];
            }
            acc[moduleName].push({
                id: perm.id,
                action: perm.action,
                description: perm.description,
            });
            return acc;
        }, {});

        return {
            user_id: userId,
            tenant_id: tenantId,
            permissions: permissions.map(p => `${p.entity_type}:${p.action}`),
            permissions_by_module: permissionsByModule,
        };
    }

    /**
     * Refresh no pasa por PermissionGuard, así que el contexto de organización
     * no se setea. El usuario autenticado vive en request.user (JWT).
     */
    private resolveAuthContext(req?: { user?: Record<string, unknown> }): {
        userId: string;
        tenantId: string;
    } {
        const user = req?.user;
        const userId =
            (typeof user?.id === 'string' && user.id) ||
            (typeof user?.user_id === 'string' && user.user_id) ||
            this.tenantContextService.getCurrentUserId();
        const tenantId =
            (typeof user?.tenant_id === 'string' && user.tenant_id) ||
            (typeof user?.tenantId === 'string' && user.tenantId) ||
            this.tenantContextService.getCurrentTenantId();

        if (!userId || !tenantId) {
            throw new UnauthorizedException('User context is required');
        }

        return { userId, tenantId };
    }
}
