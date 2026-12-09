import {
  Controller,
  Post,
  Get,
  Patch,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  Res,
  ForbiddenException,
  UseInterceptors,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../../auth/tenant-module-validation.guard';
import { PurchaseOrderService } from '../services/purchase-order.service';
import { PurchaseOrderDocumentsService } from '../services/purchase-order-documents.service';
import { PurchaseOrderExportService } from '../services/purchase-order-export.service';
import { PurchaseOrderMovementsService } from '../services/purchase-order-movements.service';
import { PurchaseOrderLocationsService } from '../services/purchase-order-locations.service';
import { SpecialOrderLinesService } from '../services/special-order-lines.service';
import {
  CreatePurchaseOrderDto,
  CreateLineItemDto,
  ReceivePurchaseOrderDto,
  UpdateLineItemDto,
  QueryPurchaseOrderDto,
  CreatePurchaseOrderPaymentDto,
  RegenerateDocumentDto,
  UpdatePurchaseOrderNotesDto,
  UpdatePurchaseOrderPedimentoDto,
  UpdatePurchaseOrderVendorInvoiceDto,
  UpdatePurchaseOrderRealCostDto,
  CorrectPurchaseReceiptDto,
  QueryPurchaseOrderHeaderExportDto,
  QueryPurchaseOrderDetailExportDto,
} from '../dto';
import { userCanViewPurchaseOrderRealCost } from '../constants/purchase-order-real-cost-permission';
import { HideInventoryCostColumnsInterceptor } from '../interceptors/hide-inventory-cost-columns.interceptor';
import { HidePurchaseOrderRealCostInterceptor } from '../interceptors/hide-purchase-order-real-cost.interceptor';
import { userCanViewInventoryMargin } from '../../inventory/constants/inventory-margin-permission';
import { userHasJwtPermission } from '../../rbac/utils/jwt-permission.util';

@Controller('tenant/purchase-orders')
@UseGuards(JwtAuthGuard, TenantModuleValidationGuard)
@UseInterceptors(HidePurchaseOrderRealCostInterceptor, HideInventoryCostColumnsInterceptor)
export class PurchaseOrderController {
  constructor(
    private readonly purchaseOrderService: PurchaseOrderService,
    private readonly documentsService: PurchaseOrderDocumentsService,
    private readonly exportService: PurchaseOrderExportService,
    private readonly movementsService: PurchaseOrderMovementsService,
    private readonly locationsService: PurchaseOrderLocationsService,
    private readonly specialOrderLines: SpecialOrderLinesService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreatePurchaseOrderDto, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.create(dto, tenantId, userId);
  }

  @Get()
  async findAll(@Query() filters: QueryPurchaseOrderDto, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    const includeStats = userHasJwtPermission(req.user, 'purchase_orders', 'ViewStats');
    return this.purchaseOrderService.findAll(tenantId, filters, { includeStats });
  }

  /** Productos Sobre pedido en cotizaciones vigentes (lo que Compras debe conseguir). */
  @Get('special-orders')
  async specialOrders(@Req() req: any) {
    // Solo si la organización tiene prendido el submódulo Sobre pedido (Productos).
    return this.specialOrderLines.pending(req.user.tenant_id);
  }

  @Get('export/excel/headers')
  async exportHeadersExcel(
    @Query() filters: QueryPurchaseOrderHeaderExportDto,
    @Req() req: any,
    @Res() res: any,
  ) {
    const buffer = await this.exportService.exportHeaders(req.user.tenant_id, filters);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${this.exportService.getHeadersFilename()}"`,
    );
    res.send(buffer);
  }

  @Get('export/excel/details')
  async exportDetailsExcel(
    @Query() filters: QueryPurchaseOrderDetailExportDto,
    @Req() req: any,
    @Res() res: any,
  ) {
    const buffer = await this.exportService.exportDetails(
      req.user.tenant_id,
      filters,
      userCanViewInventoryMargin(req.user),
    );
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${this.exportService.getDetailsFilename(filters.created_from, filters.created_to)}"`,
    );
    res.send(buffer);
  }

  @Get('locations')
  async getLocations(@Req() req: any) {
    return this.locationsService.getLocationTree(req.user.tenant_id);
  }

  /* Rutas con más segmentos antes que `:id` suelto (evita conflictos en el router). */

  @Post(':id/receive')
  async receive(
    @Param('id') id: string,
    @Body() dto: ReceivePurchaseOrderDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.receive(id, dto, tenantId, userId);
  }

  @Post(':id/line-items')
  @HttpCode(HttpStatus.CREATED)
  async addLineItem(
    @Param('id') id: string,
    @Body() dto: CreateLineItemDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.addLineItem(id, dto, tenantId, userId);
  }

  @Get(':id/payments')
  async getPayments(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    return this.purchaseOrderService.getPayments(id, tenantId);
  }

  @Get(':id/movements')
  async getMovements(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    return this.movementsService.list(id, tenantId);
  }

  @Post(':id/payments')
  @HttpCode(HttpStatus.CREATED)
  async createPayment(
    @Param('id') id: string,
    @Body() dto: CreatePurchaseOrderPaymentDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.createPayment(id, dto, tenantId, userId);
  }

  @Delete(':id/payments/:paymentId')
  @HttpCode(HttpStatus.OK)
  async deletePayment(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.deletePayment(id, paymentId, tenantId, userId);
  }

  @Post(':id/regenerate-documento-original')
  async regenerateDocumentoOriginal(
    @Param('id') id: string,
    @Body() dto: RegenerateDocumentDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.regenerateDocumentoOriginal(
      id,
      tenantId,
      userId,
      dto.language,
      dto.keep_previous ?? false,
    );
  }

  @Post(':id/regenerate-recepcion')
  async regenerateRecepcion(
    @Param('id') id: string,
    @Body() dto: RegenerateDocumentDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.regenerateRecepcionDocument(
      id,
      tenantId,
      userId,
      dto.language,
      dto.keep_previous ?? false,
    );
  }

  @Patch(':orderId/line-items/:lineItemId')
  async updateLineItem(
    @Param('orderId') orderId: string,
    @Param('lineItemId') lineItemId: string,
    @Body() dto: UpdateLineItemDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.updateLineItem(
      orderId,
      lineItemId,
      dto,
      tenantId,
      userId,
    );
  }

  @Delete(':orderId/line-items/:lineItemId')
  @HttpCode(HttpStatus.OK)
  async removeLineItem(
    @Param('orderId') orderId: string,
    @Param('lineItemId') lineItemId: string,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.removeLineItem(
      orderId,
      lineItemId,
      tenantId,
      userId,
    );
  }

  @Patch(':id/notes')
  async updateNotes(
    @Param('id') id: string,
    @Body() dto: UpdatePurchaseOrderNotesDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.updateNotes(id, dto, tenantId, userId);
  }

  @Patch(':id/pedimento')
  async updatePedimento(
    @Param('id') id: string,
    @Body() dto: UpdatePurchaseOrderPedimentoDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.updatePedimento(id, dto, tenantId, userId);
  }

  @Patch(':id/vendor-invoice')
  async updateVendorInvoice(
    @Param('id') id: string,
    @Body() dto: UpdatePurchaseOrderVendorInvoiceDto,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.updateVendorInvoice(id, dto, tenantId, userId);
  }

  @Put(':id/real-cost')
  async updateRealCost(
    @Param('id') id: string,
    @Body() dto: UpdatePurchaseOrderRealCostDto,
    @Req() req: any,
  ) {
    if (!userCanViewPurchaseOrderRealCost(req.user)) {
      throw new ForbiddenException('No tienes permiso para editar el costo real');
    }
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.updateRealCost(id, dto, tenantId, userId);
  }

  /**
   * Reemplazo completo de la OC (mismo JSON que POST create: cabecera + line_items).
   * Solo estado Creada. PUT y PATCH son equivalentes (dos métodos para registro explícito).
   */
  @Put(':id')
  async replacePurchaseOrderPut(
    @Param('id') id: string,
    @Body() dto: CreatePurchaseOrderDto,
    @Req() req: any,
  ) {
    return this.runReplacePurchaseOrder(id, dto, req);
  }

  @Patch(':id')
  async replacePurchaseOrderPatch(
    @Param('id') id: string,
    @Body() dto: CreatePurchaseOrderDto,
    @Req() req: any,
  ) {
    return this.runReplacePurchaseOrder(id, dto, req);
  }

  private runReplacePurchaseOrder(
    id: string,
    dto: CreatePurchaseOrderDto,
    req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.replacePurchaseOrder(id, dto, tenantId, userId);
  }

  @Post(':id/cancel')
  async cancelOrder(
    @Param('id') id: string,
    @Body() body: { reason?: string } | undefined,
    @Req() req: any,
  ) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.cancel(id, tenantId, userId, body?.reason);
  }

  @Post(':id/reopen')
  async reopenOrder(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.reopen(id, tenantId, userId);
  }

  @Post(':id/reopen-for-receipt')
  async reopenForAdditionalReceipt(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.reopenForAdditionalReceipt(id, tenantId, userId);
  }

  @Post(':id/close-additional-receipt')
  async closeAdditionalReceipt(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.closeAdditionalReceipt(id, tenantId, userId);
  }

  @Patch(':id/receipt-correction')
  async correctReceipt(
    @Param('id') id: string,
    @Body() dto: CorrectPurchaseReceiptDto,
    @Req() req: any,
  ) {
    this.assertCorrectReceiptPermission(req);
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.correctReceipt(id, dto, tenantId, userId);
  }

  @Delete(':id')
  async cancel(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    const userId = req.user.id;
    return this.purchaseOrderService.cancel(id, tenantId, userId);
  }

  /** Debe ir al final: captura cualquier segmento único (p. ej. UUID de la OC). */
  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: any) {
    const tenantId = req.user.tenant_id;
    const purchaseOrder: any = await this.purchaseOrderService.findOne(id, tenantId);
    const paymentData = await this.purchaseOrderService.getPayments(id, tenantId);

    const documents = await this.documentsService.getDocuments(id);
    const movements = await this.movementsService.list(id, tenantId);

    return {
      data: {
        header: purchaseOrder,
        products: purchaseOrder.line_items || [],
        batches: purchaseOrder.batches || [],
        batches_summary: purchaseOrder.batches_summary ?? {
          received_lots: 0,
          migrated_lots: 0,
          received_quantity: '0.000',
          remaining_on_received_lots: '0.000',
          remaining_total: '0.000',
          migrated_quantity: '0.000',
          amount_total: 0,
        },
        documents: documents,
        payments: paymentData.payments,
        payments_summary: paymentData.summary,
        movements: movements.data,
        movements_count: movements.total,
      },
    };
  }

  private assertCorrectReceiptPermission(req: any): void {
    if (req.user?.hasAdminRole) {
      return;
    }
    const permissions = Array.isArray(req.user?.permissions) ? req.user.permissions : [];
    const allowed = permissions.some(
      (permission: unknown) => String(permission).toLowerCase() === 'purchase_orders:correctreceipt',
    );
    if (!allowed) {
      throw new ForbiddenException('No tienes permiso para corregir un recibo de compra');
    }
  }
}
