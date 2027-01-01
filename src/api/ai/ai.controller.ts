import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Put,
  Query,
  Req,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionGuard } from '../rbac/guards/permission.guard';
import { RequireAnyPermissions, RequirePermissions } from '../rbac/decorators/require-permissions.decorator';
import { AiSettingsService } from './services/ai-settings.service';
import { AiClientService } from './services/ai-client.service';
import { DriverLicenseReaderService } from './services/driver-license-reader.service';
import { BankCoverReaderService } from './services/bank-cover-reader.service';
import { UpdateAiSettingsDto } from './dto/update-ai-settings.dto';
import { SalesOrderAssistantLearnDto, SalesOrderAssistantTurnDto, SalesOrderAssistantUnitsDto } from './dto/sales-order-assistant.dto';
import { AssistantDraftLine, AssistantHistoryItem } from './services/order-assistant.base';
import { SalesOrderAssistantService } from './services/sales-order-assistant.service';
import { PurchaseOrderAssistantService, PurchaseDraft } from './services/purchase-order-assistant.service';
import { PurchaseOrderAssistantLearnDto, PurchaseOrderAssistantReviewDto, PurchaseOrderAssistantTurnDto } from './dto/purchase-order-assistant.dto';
import { PURCHASE_ORDER_AI_ACTION, PURCHASE_ORDER_AI_ENTITY } from './ai.constants';
import { CentralAssistantHistoryItem, CentralAssistantService } from './services/central-assistant.service';
import { AssistantWhatsappSendDto, CentralAssistantTurnDto } from './dto/central-assistant.dto';

/** Inteligencia artificial por organización: configuración (proveedor y llave) y funciones. */
@UseGuards(JwtAuthGuard, PermissionGuard)
@Controller('tenant/ai')
@ApiTags('AI')
@ApiBearerAuth()
export class AiController {
  constructor(
    private readonly settings: AiSettingsService,
    private readonly client: AiClientService,
    private readonly driverLicense: DriverLicenseReaderService,
    private readonly bankCover: BankCoverReaderService,
    private readonly orderAssistant: SalesOrderAssistantService,
    private readonly centralAssistant: CentralAssistantService,
    private readonly purchaseAssistant: PurchaseOrderAssistantService,
  ) {}

  @Post('assistant/whatsapp')
  @HttpCode(HttpStatus.ACCEPTED)
  @RequirePermissions({ entityType: 'whatsapp', action: 'Create' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 16 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Asistente IA: enviar por WhatsApp lo confirmado en la tarjeta',
    description: 'Texto y/o un archivo (imagen o PDF). Con save_phone="true" y customer_id guarda el número en el cliente.',
  })
  assistantWhatsapp(@Body() dto: AssistantWhatsappSendDto, @UploadedFile() file: Express.Multer.File | undefined, @Req() req) {
    const user = req.user ?? {};
    return this.centralAssistant.sendWhatsapp(
      { tenantId: this.tenantId(req), userId: user.user_id ?? user.id, name: '' },
      dto,
      file,
    );
  }

  @Post('assistant/turn')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(FilesInterceptor('files', 4, { limits: { fileSize: 11 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Asistente IA: un mensaje del chat (texto + fotos o PDF)',
    description:
      'Solo con el submódulo ai_assistant. Las herramientas dependen de los permisos del usuario; las altas regresan como tarjetas que el usuario confirma.',
  })
  assistantTurn(@Body() dto: CentralAssistantTurnDto, @UploadedFiles() files: Express.Multer.File[], @Req() req) {
    const user = req.user ?? {};
    return this.centralAssistant.turn(
      {
        tenantId: this.tenantId(req),
        userId: user.user_id ?? user.id,
        name: [user.first_name, user.last_name].filter(Boolean).join(' ') || user.email || '',
      },
      { message: dto.message ?? '', history: parseJsonArray<CentralAssistantHistoryItem>(dto.history) },
      files ?? [],
    );
  }

  @Post('bank-cover')
  @HttpCode(HttpStatus.OK)
  @RequireAnyPermissions({ entityType: 'vendors', action: 'Create' }, { entityType: 'vendors', action: 'Update' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Leer la carátula bancaria de un proveedor: banco, CLABE, cuenta y titular. No la guarda' })
  readBankCover(@UploadedFile() file: Express.Multer.File | undefined, @Req() req) {
    return this.bankCover.read(this.tenantId(req), file);
  }

  @Get('settings')
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Configuración de IA (proveedor, modelo, últimos 4 de la llave)' })
  getSettings(@Req() req) {
    return this.settings.get(this.tenantId(req));
  }

  @Put('settings')
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Guardar proveedor, modelo y llave de IA (la llave se cifra)' })
  updateSettings(@Body() dto: UpdateAiSettingsDto, @Req() req) {
    return this.settings.update(this.tenantId(req), req.user?.id ?? req.user?.user_id ?? null, dto);
  }

  @Delete('settings')
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Quitar la IA de la organización' })
  removeSettings(@Req() req) {
    return this.settings.remove(this.tenantId(req));
  }

  @Post('settings/test')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'settings', action: 'ViewMenu' })
  @ApiOperation({ summary: 'Probar la llave y el modelo de IA' })
  test(@Req() req) {
    return this.client.testConnection(this.tenantId(req));
  }

  @Post('driver-license/read')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'Shipping', action: 'Read' })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 6 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
  @ApiOperation({ summary: 'Leer la foto de la licencia del chofer con la IA de la organización' })
  readDriverLicense(@UploadedFile() file: Express.Multer.File, @Req() req) {
    return this.driverLicense.read(this.tenantId(req), file);
  }

  @Post('sales-order/turn')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'sales_orders', action: 'Create' })
  @UseInterceptors(FilesInterceptor('files', 6, { limits: { fileSize: 11 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Crear orden con IA: un mensaje del chat (texto + fotos, PDF o Excel) → renglones con su producto' })
  salesOrderTurn(@Body() dto: SalesOrderAssistantTurnDto, @UploadedFiles() files: Express.Multer.File[], @Req() req) {
    return this.orderAssistant.turn(
      this.tenantId(req),
      {
        message: dto.message ?? '',
        history: parseJsonArray<AssistantHistoryItem>(dto.history),
        lines: parseJsonArray<AssistantDraftLine>(dto.lines),
        customer_id: dto.customer_id?.trim() || null,
        billing_branch_id: dto.billing_branch_id?.trim() || null,
        notes: dto.notes?.trim() || null,
      },
      files ?? [],
    );
  }

  @Get('sales-order/products')
  @RequirePermissions({ entityType: 'sales_orders', action: 'Create' })
  @ApiOperation({ summary: 'Crear orden con IA: buscar un producto a mano' })
  salesOrderProducts(@Query('search') search: string, @Query('billing_branch_id') branchId: string, @Req() req) {
    return this.orderAssistant.searchProducts(this.tenantId(req), search, branchId?.trim() || null);
  }

  @Post('sales-order/units')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'sales_orders', action: 'Create' })
  @ApiOperation({ summary: 'Crear orden con IA: unidades de cada producto y cuáles tienen precio en la lista del cliente' })
  salesOrderUnits(@Body() dto: SalesOrderAssistantUnitsDto, @Req() req) {
    return this.orderAssistant.customerUnits(this.tenantId(req), dto.customer_id, dto.product_ids);
  }

  @Post('sales-order/learn')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: 'sales_orders', action: 'Create' })
  @ApiOperation({ summary: 'Crear orden con IA: recordar qué producto es cada referencia del cliente' })
  salesOrderLearn(@Body() dto: SalesOrderAssistantLearnDto, @Req() req) {
    return this.orderAssistant.learn(this.tenantId(req), dto.customer_id?.trim() || null, dto.items ?? []);
  }

  @Post('purchase-order/turn')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: PURCHASE_ORDER_AI_ENTITY, action: PURCHASE_ORDER_AI_ACTION })
  @UseInterceptors(FilesInterceptor('files', 6, { limits: { fileSize: 11 * 1024 * 1024 } }))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Crear orden de compra con IA: un mensaje del chat (texto + fotos, PDF o Excel) → proveedor, productos y gastos' })
  purchaseOrderTurn(@Body() dto: PurchaseOrderAssistantTurnDto, @UploadedFiles() files: Express.Multer.File[], @Req() req) {
    return this.purchaseAssistant.turn(
      this.tenantId(req),
      {
        message: dto.message ?? '',
        history: parseJsonArray<AssistantHistoryItem>(dto.history),
        draft: parseJsonObject<PurchaseDraft>(dto.draft),
        vendor_id: dto.vendor_id?.trim() || null,
        billing_branch_id: dto.billing_branch_id?.trim() || null,
      },
      files ?? [],
    );
  }

  @Get('purchase-order/products')
  @RequirePermissions({ entityType: PURCHASE_ORDER_AI_ENTITY, action: PURCHASE_ORDER_AI_ACTION })
  @ApiOperation({ summary: 'Crear orden de compra con IA: buscar un producto a mano' })
  purchaseOrderProducts(@Query('search') search: string, @Query('billing_branch_id') branchId: string, @Req() req) {
    return this.purchaseAssistant.searchProducts(this.tenantId(req), search, branchId?.trim() || null);
  }

  @Post('purchase-order/review')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: PURCHASE_ORDER_AI_ENTITY, action: PURCHASE_ORDER_AI_ACTION })
  @ApiOperation({ summary: 'Crear orden de compra con IA: unidades y último costo de los productos, y facturas ya capturadas' })
  purchaseOrderReview(@Body() dto: PurchaseOrderAssistantReviewDto, @Req() req) {
    return this.purchaseAssistant.review(this.tenantId(req), dto.vendor_id ?? null, dto.product_ids, dto.invoice_numbers);
  }

  @Post('purchase-order/learn')
  @HttpCode(HttpStatus.OK)
  @RequirePermissions({ entityType: PURCHASE_ORDER_AI_ENTITY, action: PURCHASE_ORDER_AI_ACTION })
  @ApiOperation({ summary: 'Crear orden de compra con IA: recordar qué producto es cada referencia del proveedor' })
  purchaseOrderLearn(@Body() dto: PurchaseOrderAssistantLearnDto, @Req() req) {
    return this.purchaseAssistant.learn(this.tenantId(req), dto.vendor_id, dto.items);
  }

  private tenantId(req): string {
    return req.user.tenant_id ?? req.user.tenantId;
  }
}

function parseJsonArray<T>(raw: string | undefined): T[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function parseJsonObject<T>(raw: string | undefined): Partial<T> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Partial<T>) : {};
  } catch {
    return {};
  }
}
