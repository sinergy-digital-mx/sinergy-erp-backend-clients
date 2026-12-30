import {
  Controller, Post, Get, Put, Patch, Delete, Body, Param, Query,
  UseGuards, Req, HttpCode, HttpStatus, Res, UseInterceptors, UploadedFile,
  UploadedFiles, BadRequestException, ForbiddenException, ParseIntPipe,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { assertAdvanceActionOutsidePos } from '../../billing/utils/advances-pos-only.util';
import { FileFieldsInterceptor, FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { TenantModuleValidationGuard } from '../../auth/tenant-module-validation.guard';
import { RequireAnyPermissions } from '../../rbac/decorators/require-permissions.decorator';
import { JwtPermissionGuard } from '../../rbac/guards/jwt-permission.guard';
import { ORDER_ACCESS } from '../constants/sales-order-permissions';
import { SalesOrderService } from '../services/sales-order.service';
import { SalesOrderDocumentsService } from '../services/sales-order-documents.service';
import { SalesOrderPosReceiptService } from '../services/sales-order-pos-receipt.service';
import { SalesOrderExportService } from '../services/sales-order-export.service';
import { SalesOrderInvoicingService } from '../services/sales-order-invoicing.service';
import { SalesOrderInvoiceEmailService } from '../services/sales-order-invoice-email.service';
import { ShippingsService } from '../../shippings/shippings.service';
import {
  JwtPermissionUser,
  userHasJwtPermission,
} from '../../rbac/utils/jwt-permission.util';
import { assertPosPriceDiscountAllowed } from '../../pos-shifts/utils/pos-price-discount.util';
import { CancelElectronicInvoiceDto } from '../../electronic-invoicing/dto/cancel-electronic-invoice.dto';
import { StampSalesOrderInvoiceDto } from '../dto/stamp-sales-order-invoice.dto';
import { StampSalesOrderCreditNoteDto } from '../dto/stamp-sales-order-credit-note.dto';
import { StampAdvanceInvoiceDto } from '../../electronic-invoicing/dto/stamp-advance-invoice.dto';
import { StampPaymentComplementDto } from '../dto/stamp-payment-complement.dto';
import { ApplyAdvanceInvoiceDto } from '../../electronic-invoicing/dto/apply-advance-invoice.dto';
import { InventoryService } from '../../inventory/inventory.service';
import { SalesOrderProductsPickerService } from '../services/sales-order-products-picker.service';
import {
  CreateSalesOrderDto,
  CreateSalesOrderLineItemDto,
  CloneSalesOrderDto,
  UpdateSalesOrderLineItemDto,
  QuerySalesOrderDto,
  QuerySalesOrderProductsSummaryDto,
  FulfillSalesOrderDto,
  RegenerateDocumentDto,
  UpdateSalesOrderNotesDto,
  UpdateSalesOrderForShippingDto,
  QuerySalesOrderHeaderExportDto,
  QuerySalesOrderDetailExportDto,
  CreateSalesOrderPaymentDto,
  UpdateSalesOrderSellerDto,
  UpdateSalesOrderAssignedSellerDto,
  SendSalesOrderInvoiceEmailDto,
  SendSalesOrderInvoiceWhatsappDto,
  UpdateInvoiceEmailTemplateDto,
  UpdateSalesOrderCreationSettingsDto,
  ApplySalesOrderChangesDto,
} from '../dto';
import { SalesOrderCreationSettingsService } from '../services/sales-order-creation-settings.service';
import { ProductMovementHistoryService } from '../services/product-movement-history.service';
import { SalesOrderConfirmationService } from '../services/sales-order-confirmation.service';
import { SendOrderConfirmationDto } from '../dto/send-order-confirmation.dto';
import { SalesOrderChangeNoticeService } from '../services/sales-order-change-notice.service';
import { SalesOrderRedeliveryService } from '../services/sales-order-redelivery.service';
import { SalesOrderStockWaitService } from '../services/sales-order-stock-wait.service';
import { UpdateSalesOrderStockPolicyDto } from '../dto/update-sales-order-stock-policy.dto';
import { CustomerOptionsService } from '../services/customer-options.service';
import { PosCancellationsService } from '../../pos-cancellations/pos-cancellations.service';
import { UpdateManualCajaSettingsDto } from '../dto/update-manual-caja-settings.dto';

@ApiTags('Sales Orders')
@Controller('tenant/sales-orders')
@UseGuards(JwtAuthGuard, TenantModuleValidationGuard, JwtPermissionGuard)
@RequireAnyPermissions(...ORDER_ACCESS.read)
@ApiBearerAuth()
export class SalesOrderController {
  constructor(
    private readonly salesOrderService: SalesOrderService,
    private readonly documentsService: SalesOrderDocumentsService,
    private readonly posReceiptService: SalesOrderPosReceiptService,
    private readonly inventoryService: InventoryService,
    private readonly productsPicker: SalesOrderProductsPickerService,
    private readonly exportService: SalesOrderExportService,
    private readonly invoicingService: SalesOrderInvoicingService,
    private readonly invoiceEmailService: SalesOrderInvoiceEmailService,
    private readonly shippingsService: ShippingsService,
    private readonly creationSettings: SalesOrderCreationSettingsService,
    private readonly stockWait: SalesOrderStockWaitService,
    private readonly redeliveries: SalesOrderRedeliveryService,
    private readonly changeNotice: SalesOrderChangeNoticeService,
    private readonly confirmations: SalesOrderConfirmationService,
    private readonly productMovements: ProductMovementHistoryService,
    private readonly dataSource: DataSource,
    private readonly customerOptions: CustomerOptionsService,
    private readonly cancellations: PosCancellationsService,
  ) {}

  @Get('sales-trend')
  @ApiOperation({
    summary: 'Ventas de los últimos 12 meses con los filtros del listado',
    description: 'Permiso sales_orders:ViewStats. Sin él no se entrega el resumen.',
  })
  async getSalesTrend(@Query() filters: QuerySalesOrderDto, @Req() req: any) {
    this.assertCanViewSalesStats(req.user);
    return this.salesOrderService.getSalesTrend(req.user.tenant_id, filters);
  }

  @Get('operation-stats')
  @ApiOperation({
    summary: 'Órdenes por atender con los filtros del listado',
    description: 'Permiso sales_orders:ViewOperationStats.',
  })
  getOperationStats(@Query() filters: QuerySalesOrderDto, @Req() req: any) {
    if (!userHasJwtPermission(req.user, 'sales_orders', 'ViewOperationStats')) {
      throw new ForbiddenException('No tienes permiso para ver el resumen de operación');
    }
    return this.salesOrderService.getOperationStats(req.user.tenant_id, filters);
  }

  @Get('customer-options')
  @ApiOperation({ summary: 'Clientes y razones sociales para el filtro del listado' })
  getCustomerOptions(@Query('search') search: string, @Req() req: any) {
    return this.customerOptions.search(req.user.tenant_id, String(search ?? ''));
  }

  @Get('notice-groups')
  @ApiOperation({ summary: 'Grupos de WhatsApp para avisar cambios de la orden' })
  getNoticeGroups(@Req() req: any) {
    return this.changeNotice.groups(req.user.tenant_id);
  }

  @Get('confirmation-groups')
  @ApiOperation({ summary: 'Grupos de WhatsApp a los que se puede mandar la confirmación' })
  getConfirmationGroups(@Req() req: any) {
    return this.confirmations.groups(req.user.tenant_id);
  }

  @Get(':id/confirmation')
  @ApiOperation({ summary: 'Destino y documentos para confirmar la orden al cliente' })
  getConfirmation(@Param('id') id: string, @Req() req: any) {
    return this.confirmations.compose(id, req.user.tenant_id);
  }

  @Post(':id/confirmation')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Mandar la confirmación al cliente por WhatsApp, correo o ambos' })
  sendConfirmation(@Param('id') id: string, @Body() dto: SendOrderConfirmationDto, @Req() req: any) {
    return this.confirmations.send(id, dto, req.user.tenant_id, req.user.id);
  }

  @Get('product-movements/:productId/customers/:customerId')
  @ApiOperation({ summary: 'Últimas 10 compras de un producto hechas por un cliente, con su precio' })
  getCustomerPurchases(
    @Param('productId') productId: string,
    @Param('customerId', ParseIntPipe) customerId: number,
    @Req() req: any,
  ) {
    return this.productMovements.customerPurchases(req.user.tenant_id, productId, customerId);
  }

  @Get('product-movements/:productId')
  @ApiOperation({
    summary: 'Últimos movimientos de un producto',
    description:
      'Ventas al cliente, ventas en general y, con permiso purchase_orders:Read, compras. Para capturar la orden.',
  })
  getProductMovements(
    @Param('productId') productId: string,
    @Query('customer_id') customerId: string | undefined,
    @Query('exclude_order_id') excludeOrderId: string | undefined,
    @Req() req: any,
  ) {
    return this.productMovements.find(req.user.tenant_id, productId, {
      customerId: Number(customerId) > 0 ? Number(customerId) : null,
      excludeOrderId: excludeOrderId || null,
      includePurchases: userHasJwtPermission(req.user, 'purchase_orders', 'Read'),
    });
  }

  @Get('creation-settings')
  @RequireAnyPermissions()
  @ApiOperation({
    summary: 'Configuración del alta de órdenes de venta',
    description:
      'Visibilidad, obligatoriedad y valores por defecto. Sin fila guardada responde el comportamiento actual.',
  })
  getCreationSettings(@Req() req: any) {
    return this.creationSettings.get(req.user.tenant_id);
  }

  @Put('creation-settings')
  @ApiOperation({
    summary: 'Actualizar la configuración del alta de órdenes de venta',
    description:
      'Requiere sales_orders:Update. Cliente y razón social permanecen visibles y obligatorios.',
  })
  updateCreationSettings(
    @Body() dto: UpdateSalesOrderCreationSettingsDto,
    @Req() req: any,
  ) {
    if (!userHasJwtPermission(req.user, 'sales_orders', 'Update')) {
      throw new ForbiddenException(
        'No puedes cambiar la configuración de órdenes de venta',
      );
    }
    return this.creationSettings.update(req.user.tenant_id, req.user.id, dto.fields);
  }

  @Put('creation-settings/stock-policy')
  @ApiOperation({
    summary: 'Órdenes sin stock',
    description:
      'Encendido: el alta deja agregar productos sin existencia; la orden queda Creada y se surte sola al llegar inventario.',
  })
  updateStockPolicy(@Body() dto: UpdateSalesOrderStockPolicyDto, @Req() req: any) {
    if (!userHasJwtPermission(req.user, 'sales_orders', 'Update')) {
      throw new ForbiddenException('No puedes cambiar la configuración de órdenes de venta');
    }
    return this.creationSettings.updateStockPolicy(req.user.tenant_id, req.user.id, dto.allow_out_of_stock);
  }

  @Put('creation-settings/rules')
  @ApiOperation({
    summary: 'Reglas de órdenes de venta de la organización',
    description: 'Solo cambia las reglas que vienen en el cuerpo. Sin reglas guardadas, todo queda como siempre.',
  })
  updateRules(@Body() body: Record<string, unknown>, @Req() req: any) {
    if (!userHasJwtPermission(req.user, 'sales_orders', 'Update')) {
      throw new ForbiddenException('No puedes cambiar la configuración de órdenes de venta');
    }
    return this.creationSettings.updateRules(req.user.tenant_id, req.user.id, body);
  }

  @Put('creation-settings/manual-caja')
  @ApiOperation({
    summary: 'Órdenes manuales a caja, por razón social',
    description: 'Apagado: las manuales no salen en Contabilidad · punto de venta ni se ofrece «Enviar a caja».',
  })
  updateManualCajaSettings(@Body() dto: UpdateManualCajaSettingsDto, @Req() req: any) {
    if (!userHasJwtPermission(req.user, 'sales_orders', 'Update')) {
      throw new ForbiddenException('No puedes cambiar la configuración de órdenes de venta');
    }
    return this.creationSettings.updateManualCaja(req.user.tenant_id, dto.items);
  }

  @Post()
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new sales order',
    description:
      'POS descuenta inventario al crear. Una orden manual sin selección/armado también aparta lotes FIFO en la misma transacción y queda Creada.',
  })
  async create(@Body() dto: CreateSalesOrderDto, @Req() req: any) {
    if (dto.sales_order_type === 'POS') {
      assertPosPriceDiscountAllowed(req.user, dto.line_items);
    }
    // Con Sobre pedido, los productos marcados así se separan en otra orden.
    const order = await this.salesOrderService.createWithSpecialOrders(dto, req.user.tenant_id, req.user.id);
    // Sin stock completo: queda en espera y se anota en la bitácora de procesos.
    if (order?.general_status === 'Creada' && order.requires_selection_assembly) {
      void this.stockWait
        .logWaiting(req.user.tenant_id, req.user.id, { id: order.id, folio: order.folio })
        .catch(() => undefined);
    }
    return order;
  }

  @Get('special-orders/pending')
  @ApiOperation({ summary: 'Sobre pedido: OV pendientes de comprar (aviso de Compras)' })
  async pendingSpecialOrderSales(@Req() req: any) {
    return this.salesOrderService.pendingSpecialOrderSales(req.user.tenant_id);
  }

  @Post(':id/special-order-purchased')
  @RequireAnyPermissions(...ORDER_ACCESS.specialOrder)
  @ApiOperation({ summary: 'Sobre pedido: Compras ya compró la mercancía' })
  async markSpecialOrderPurchased(@Param('id') id: string, @Req() req: any) {
    return this.salesOrderService.markSpecialOrderPurchased(id, req.user.tenant_id, req.user.id);
  }

  @Post(':id/clone')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Clonar una orden manual',
    description:
      'Crea una venta nueva con los mismos datos. Solo cambian los conceptos y precios indicados en `lines`.',
  })
  async clone(
    @Param('id') id: string,
    @Body() dto: CloneSalesOrderDto,
    @Req() req: any,
  ) {
    return this.salesOrderService.cloneOrder(id, dto, req.user.tenant_id, req.user.id);
  }

  @Put(':id')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @ApiOperation({ summary: 'Replace/edit a sales order while it is Creada' })
  async replace(@Param('id') id: string, @Body() dto: CreateSalesOrderDto, @Req() req: any) {
    return this.salesOrderService.replace(id, dto, req.user.tenant_id, req.user.id);
  }

  @Post(':id/line-items')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Agregar una línea a la orden de venta',
    description:
      'Solo Creada o En Selección, si el picking de Mesa de Control no empezó. No usar PUT para una sola línea.',
  })
  async addLineItem(
    @Param('id') id: string,
    @Body() dto: CreateSalesOrderLineItemDto,
    @Req() req: any,
  ) {
    await this.salesOrderService.addLineItem(id, dto, req.user.tenant_id, req.user.id);
    return this.findOne(id, req);
  }

  @Post(':id/changes')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Modificar la orden en una sola operación',
    description:
      'Productos agregados, cambiados y quitados, entrega y notas. Si está en Mesa de Control, solo toca los renglones que cambiaron y avisa en vivo. Con notify_group manda el resumen al grupo de WhatsApp.',
  })
  async applyChanges(@Param('id') id: string, @Body() dto: ApplySalesOrderChangesDto, @Req() req: any) {
    const { tenant_id: tenantId, id: userId } = req.user;
    const result = await this.salesOrderService.applyChanges(id, dto, tenantId, userId);
    const notice = dto.notify_group
      ? await this.changeNotice.send(id, result.summary, dto.notify_group, tenantId, userId)
      : null;
    return { ...result, notice };
  }

  @Patch(':orderId/line-items/:lineItemId')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @ApiOperation({
    summary: 'Editar una línea de la orden de venta',
    description:
      'Cantidad, precio, IVA e IEPS. Recalcula totales. Solo Creada o En Selección.',
  })
  async updateLineItem(
    @Param('orderId') orderId: string,
    @Param('lineItemId') lineItemId: string,
    @Body() dto: UpdateSalesOrderLineItemDto,
    @Req() req: any,
  ) {
    await this.salesOrderService.updateLineItem(
      orderId,
      lineItemId,
      dto,
      req.user.tenant_id,
      req.user.id,
    );
    return this.findOne(orderId, req);
  }

  @Delete(':orderId/line-items/:lineItemId')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Eliminar una línea de la orden de venta',
    description: 'Recalcula totales. La orden debe quedar con al menos un producto.',
  })
  async removeLineItem(
    @Param('orderId') orderId: string,
    @Param('lineItemId') lineItemId: string,
    @Req() req: any,
  ) {
    await this.salesOrderService.removeLineItem(
      orderId,
      lineItemId,
      req.user.tenant_id,
      req.user.id,
    );
    return this.findOne(orderId, req);
  }

  @Patch(':id/notes')
  @RequireAnyPermissions(...ORDER_ACCESS.notes)
  @ApiOperation({
    summary: 'Actualizar notas de la orden',
    description:
      'Permite editar solo el campo notes sin reemplazar líneas. Disponible en cualquier estado excepto Cancelada.',
  })
  async updateNotes(
    @Param('id') id: string,
    @Body() dto: UpdateSalesOrderNotesDto,
    @Req() req: any,
  ) {
    return this.salesOrderService.updateNotes(id, dto, req.user.tenant_id, req.user.id);
  }

  @Patch(':id/for-shipping')
  @RequireAnyPermissions(...ORDER_ACCESS.shipping)
  @ApiOperation({
    summary: 'Marcar o quitar la orden como para envío',
    description:
      'Solo cambia la bandera for_shipping. No crea ni asigna un envío. Disponible en cualquier estado excepto Cancelada.',
  })
  async updateForShipping(
    @Param('id') id: string,
    @Body() dto: UpdateSalesOrderForShippingDto,
    @Req() req: any,
  ) {
    return this.salesOrderService.updateForShipping(
      id,
      dto.for_shipping,
      req.user.tenant_id,
      req.user.id,
    );
  }

  @Patch(':id/seller')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @ApiOperation({
    summary: 'Cambiar vendedor de la orden',
    description:
      'Actualiza seller_user_id. Debe ser un usuario no-POS (quien usa código de vendedor).',
  })
  async updateSeller(
    @Param('id') id: string,
    @Body() dto: UpdateSalesOrderSellerDto,
    @Req() req: any,
  ) {
    await this.salesOrderService.updateSeller(
      id,
      dto.seller_user_id,
      req.user.tenant_id,
      req.user.id,
    );
    return this.findOne(id, req);
  }

  @Patch(':id/assigned-seller')
  @RequireAnyPermissions(...ORDER_ACCESS.sell)
  @ApiOperation({
    summary: 'Cambiar comisionado de la orden',
    description:
      'Actualiza assigned_seller_user_id (quien cobra comisión). Independiente del vendedor que vendió.',
  })
  async updateAssignedSeller(
    @Param('id') id: string,
    @Body() dto: UpdateSalesOrderAssignedSellerDto,
    @Req() req: any,
  ) {
    await this.salesOrderService.updateAssignedSeller(
      id,
      dto.assigned_seller_user_id,
      req.user.tenant_id,
      req.user.id,
    );
    return this.findOne(id, req);
  }

  @Get(':id/payments')
  @ApiOperation({ summary: 'Listar pagos de la orden de venta' })
  async getPayments(@Param('id') id: string, @Req() req: any) {
    return this.salesOrderService.getPayments(id, req.user.tenant_id);
  }

  @Get(':id/payments/quote')
  @ApiOperation({ summary: 'Saldo al tipo de cambio del día del pago (`date`, hoy por defecto)' })
  async getPaymentQuote(@Param('id') id: string, @Query('date') date: string | undefined, @Req() req: any) {
    return this.salesOrderService.getPaymentQuote(id, req.user.tenant_id, date || undefined);
  }

  @Post(':id/payments')
  @RequireAnyPermissions(...ORDER_ACCESS.registerPayment)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Registrar pago en la orden de venta',
    description:
      'Pago parcial o total. Métodos: cash, card, transfer, mixed. Si el saldo llega a 0 → payment_status = Pagado.',
  })
  async createPayment(
    @Param('id') id: string,
    @Body() dto: CreateSalesOrderPaymentDto,
    @Req() req: any,
  ) {
    return this.salesOrderService.createPayment(
      id,
      dto,
      req.user.tenant_id,
      req.user.id,
      'manual',
    );
  }

  @Delete(':id/payments/:paymentId')
  @RequireAnyPermissions(...ORDER_ACCESS.deletePayment)
  @ApiOperation({ summary: 'Eliminar un pago manual de la orden' })
  async deletePayment(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @Req() req: any,
  ) {
    return this.salesOrderService.deletePayment(
      id,
      paymentId,
      req.user.tenant_id,
      req.user.id,
    );
  }

  @Get(':id/payments/:paymentId/documents')
  @ApiOperation({ summary: 'Listar comprobantes de un pago' })
  async getPaymentDocuments(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @Req() req: any,
  ) {
    return this.salesOrderService.getPaymentDocuments(
      id,
      paymentId,
      req.user.tenant_id,
    );
  }

  @Post(':id/payments/:paymentId/documents')
  @RequireAnyPermissions(...ORDER_ACCESS.registerPayment)
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Subir comprobante de pago (PDF/imagen)' })
  @UseInterceptors(FileInterceptor('file'))
  async uploadPaymentDocument(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @UploadedFile() file: any,
    @Body('notes') notes: string | undefined,
    @Req() req: any,
  ) {
    if (!file) {
      throw new BadRequestException('El archivo es obligatorio');
    }

    const allowed = [
      'application/pdf',
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/heic',
      'image/heif',
    ];
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Tipo no permitido. Use PDF, JPEG, PNG o HEIC');
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestException('El archivo no puede superar 10MB');
    }

    return this.salesOrderService.uploadPaymentDocument(
      id,
      paymentId,
      req.user.tenant_id,
      req.user.id,
      file,
      notes,
    );
  }

  @Delete(':id/payments/:paymentId/documents/:documentId')
  @RequireAnyPermissions(...ORDER_ACCESS.deletePayment)
  @ApiOperation({ summary: 'Eliminar comprobante de un pago' })
  async deletePaymentDocument(
    @Param('id') id: string,
    @Param('paymentId') paymentId: string,
    @Param('documentId') documentId: string,
    @Req() req: any,
  ) {
    return this.salesOrderService.deletePaymentDocument(
      id,
      paymentId,
      documentId,
      req.user.tenant_id,
    );
  }

  @Post(':id/invoices/:invoiceId/files')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Agregar XML o PDF a una factura registrada a mano' })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'xml', maxCount: 1 },
        { name: 'pdf', maxCount: 1 },
      ],
      { limits: { fileSize: 8 * 1024 * 1024 } },
    ),
  )
  async attachManualInvoiceFiles(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @UploadedFiles()
    files: {
      xml?: { buffer: Buffer; originalname?: string }[];
      pdf?: { buffer: Buffer; originalname?: string }[];
    },
    @Body() body: { owner_confirmed?: string },
    @Req() req: any,
  ) {
    return this.invoicingService.attachManualFiles(
      id,
      invoiceId,
      req.user.tenant_id,
      { xml: files?.xml?.[0], pdf: files?.pdf?.[0] },
      body?.owner_confirmed === '1',
    );
  }

  @Delete(':id/invoices/:invoiceId/manual')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Quitar una factura registrada a mano. No cancela el CFDI en el SAT.' })
  async unlinkManualInvoice(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Req() req: any,
  ): Promise<void> {
    await this.invoicingService.unlinkManualInvoice(id, invoiceId, req.user.tenant_id);
  }

  @Post(':id/invoices/register')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiOperation({ summary: 'Registrar un CFDI ya emitido (XML, PDF o UUID)' })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'xml', maxCount: 1 },
        { name: 'pdf', maxCount: 1 },
      ],
      { limits: { fileSize: 8 * 1024 * 1024 } },
    ),
  )
  async registerExistingInvoice(
    @Param('id') id: string,
    @UploadedFiles()
    files: {
      xml?: { buffer: Buffer; originalname?: string }[];
      pdf?: { buffer: Buffer; originalname?: string }[];
    },
    @Body() body: { uuid?: string; owner_confirmed?: string },
    @Req() req: any,
  ) {
    return this.invoicingService.registerExistingInvoice(
      id,
      req.user.tenant_id,
      req.user.id,
      { xml: files?.xml?.[0], pdf: files?.pdf?.[0] },
      body?.uuid?.trim() || undefined,
      body?.owner_confirmed === '1',
    );
  }

  @Get(':id/invoices')
  @ApiOperation({ summary: 'Listar facturas electrónicas de la orden de venta' })
  async getInvoices(@Param('id') id: string, @Req() req: any) {
    return this.invoicingService.listInvoices(id, req.user.tenant_id);
  }

  @Get(':id/invoices/payment-complement')
  @ApiOperation({ summary: 'Ver si la orden pagada puede timbrar el CEP' })
  async getPaymentComplement(@Param('id') id: string, @Req() req: any) {
    return this.invoicingService.getPaymentComplementStatus(id, req.user.tenant_id);
  }

  @Post(':id/invoices/payment-complement')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Timbrar el comprobante electrónico de pago de la orden',
    description:
      'CFDI tipo P con complemento de recepción de pagos 2.0, vía Finkok. Solo si la venta está pagada y la factura de ingreso es PPD. Body.environment elige demo o production; si se omite, usa el ambiente de la factura ligada.',
  })
  async stampPaymentComplement(
    @Param('id') id: string,
    @Body() dto: StampPaymentComplementDto,
    @Req() req: any,
  ) {
    return this.invoicingService.stampPaymentComplement(
      id,
      req.user.tenant_id,
      req.user.id,
      dto.environment,
    );
  }

  @Post(':id/invoices/stamp')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Timbrar factura de la orden de venta',
    description:
      'Timbrado vía Finkok Sign_Stamp. Requiere XML CFDI 4.0 en el body hasta implementar generador automático.',
  })
  async stampInvoice(
    @Param('id') id: string,
    @Body() dto: StampSalesOrderInvoiceDto,
    @Req() req: any,
  ) {
    return this.invoicingService.stampInvoice(id, req.user.tenant_id, req.user.id, dto);
  }

  @Post(':id/invoices/stamp-advance')
  @RequireAnyPermissions(...ORDER_ACCESS.stampAdvance)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Timbrar CFDI de anticipo de la orden' })
  async stampAdvance(
    @Param('id') id: string,
    @Body() dto: StampAdvanceInvoiceDto,
    @Req() req: any,
  ) {
    await assertAdvanceActionOutsidePos(this.dataSource, 'sales_order', id, req.user.tenant_id);
    return this.invoicingService.stampAdvance(id, req.user.tenant_id, req.user.id, dto);
  }

  @Post(':id/invoices/apply-advance')
  @RequireAnyPermissions(...ORDER_ACCESS.stampAdvance)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Facturar la mercancía y aplicar el anticipo con nota de crédito',
  })
  async applyAdvance(
    @Param('id') id: string,
    @Body() dto: ApplyAdvanceInvoiceDto,
    @Req() req: any,
  ) {
    await assertAdvanceActionOutsidePos(this.dataSource, 'sales_order', id, req.user.tenant_id);
    return this.invoicingService.applyAdvance(id, req.user.tenant_id, req.user.id, dto);
  }

  @Post(':id/invoices/:invoiceId/credit-note')
  @RequireAnyPermissions(...ORDER_ACCESS.stamp)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Timbrar nota de crédito sobre una factura de la orden',
    description:
      'CFDI de egreso relacionado con TipoRelacion 01 al UUID de la factura de ingreso. Puede ser parcial (diferencia) o por el total. Si la orden está cancelada, esta nota sí se puede timbrar.',
  })
  async stampCreditNote(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: StampSalesOrderCreditNoteDto,
    @Req() req: any,
  ) {
    return this.invoicingService.stampCreditNote(
      id,
      invoiceId,
      req.user.tenant_id,
      req.user.id,
      dto,
    );
  }

  @Post(':id/invoices/:invoiceId/cancel')
  @RequireAnyPermissions(...ORDER_ACCESS.cancelInvoice)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancelar factura electrónica de la orden' })
  async cancelInvoice(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: CancelElectronicInvoiceDto,
    @Req() req: any,
  ) {
    return this.invoicingService.cancelInvoice(
      id,
      invoiceId,
      req.user.tenant_id,
      req.user.id,
      dto,
    );
  }

  @Post(':id/invoices/:invoiceId/sync-sat')
  @RequireAnyPermissions(...ORDER_ACCESS.syncInvoice)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sincronizar estatus SAT de una factura de la orden' })
  async syncInvoiceSat(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Req() req: any,
  ) {
    return this.invoicingService.syncInvoiceSat(
      id,
      invoiceId,
      req.user.tenant_id,
      req.user.id,
    );
  }

  @Get(':id/invoices/:invoiceId/pdf')
  @ApiOperation({ summary: 'Obtener URL firmada del PDF CFDI de la factura' })
  async getInvoicePdf(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Query('regenerate') regenerate: string | undefined,
    @Query('preview') preview: string | undefined,
    @Req() req: any,
  ) {
    return this.invoicingService.getInvoicePdf(
      id,
      invoiceId,
      req.user.tenant_id,
      regenerate === 'true' || regenerate === '1',
      preview === 'true' || preview === '1',
    );
  }

  @Get(':id/invoices/:invoiceId/xml')
  @ApiOperation({ summary: 'Descargar XML CFDI de la factura' })
  async getInvoiceXml(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Req() req: any,
    @Res() res: any,
  ) {
    const { xml, fileName } = await this.invoicingService.getInvoiceXml(
      id,
      invoiceId,
      req.user.tenant_id,
    );
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(xml);
  }

  @Get(':id/invoices/:invoiceId/email-compose')
  @ApiOperation({ summary: 'Preparar envío por correo de una factura de la orden' })
  async getInvoiceEmailCompose(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Req() req: any,
  ) {
    return this.invoiceEmailService.getCompose(id, invoiceId, req.user.tenant_id);
  }

  @Post(':id/invoices/:invoiceId/send-email')
  @RequireAnyPermissions(...ORDER_ACCESS.sendInvoice)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Enviar factura por correo (PDF y XML)' })
  async sendInvoiceEmail(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: SendSalesOrderInvoiceEmailDto,
    @Req() req: any,
  ) {
    return this.invoiceEmailService.send(
      id,
      invoiceId,
      dto,
      req.user.tenant_id,
      req.user.id,
    );
  }

  @Get(':id/invoices/:invoiceId/whatsapp-compose')
  @ApiOperation({ summary: 'Preparar envío por WhatsApp de una factura de la orden' })
  async getInvoiceWhatsappCompose(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Req() req: any,
  ) {
    return this.invoiceEmailService.getWhatsappCompose(id, invoiceId, req.user.tenant_id);
  }

  @Post(':id/invoices/:invoiceId/send-whatsapp')
  @RequireAnyPermissions(...ORDER_ACCESS.sendInvoice)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Enviar factura por WhatsApp (PDF y XML) a un teléfono o grupo' })
  async sendInvoiceWhatsapp(
    @Param('id') id: string,
    @Param('invoiceId') invoiceId: string,
    @Body() dto: SendSalesOrderInvoiceWhatsappDto,
    @Req() req: any,
  ) {
    return this.invoiceEmailService.sendWhatsapp(
      id,
      invoiceId,
      dto,
      req.user.tenant_id,
      req.user.id,
    );
  }

  @Get(':id/invoice-emails')
  @ApiOperation({ summary: 'Historial de correos de facturas de la orden' })
  async listInvoiceEmails(@Param('id') id: string, @Req() req: any) {
    return this.invoiceEmailService.list(id, req.user.tenant_id);
  }

  @Get()
  @ApiOperation({ summary: 'List sales orders with filters and pagination' })
  async findAll(@Query() filters: QuerySalesOrderDto, @Req() req: any) {
    const includeStats = userHasJwtPermission(req.user, 'sales_orders', 'ViewStats');
    return this.salesOrderService.findAll(req.user.tenant_id, filters, { includeStats });
  }

  @Get('export/excel/headers')
  @ApiOperation({ summary: 'Descargar Excel de cabeceras de órdenes de venta' })
  async exportHeadersExcel(
    @Query() filters: QuerySalesOrderHeaderExportDto,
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
  @ApiOperation({
    summary: 'Descargar Excel detalle de líneas de venta',
    description: 'Requiere created_from y created_to (rango de fechas obligatorio).',
  })
  async exportDetailsExcel(
    @Query() filters: QuerySalesOrderDetailExportDto,
    @Req() req: any,
    @Res() res: any,
  ) {
    const buffer = await this.exportService.exportDetails(req.user.tenant_id, filters);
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

  @Get('products-summary')
  @ApiOperation({
    summary: 'Inventario de la sucursal para el tab Productos al crear OV',
    description:
      'Agrega stock de todos los almacenes de la sucursal. No enviar warehouse_id. Con search, SKU exacto primero y el resto por relevancia.',
  })
  async getProductsSummary(
    @Query() query: QuerySalesOrderProductsSummaryDto,
    @Req() req: any,
  ) {
    // Con Sobre pedido también salen productos sin existencia: los Sobre pedido se venden sin stock
    // (la pantalla solo deja agregar sin stock a los marcados Sobre pedido).
    // Con «Órdenes sin stock» (Configuración › Órdenes de venta) también: la orden queda en espera.
    const specialOrders = Array.isArray(req.user?.features) && req.user.features.includes('special_orders');
    const outOfStock = specialOrders || (await this.creationSettings.isOutOfStockAllowed(req.user.tenant_id));
    return this.productsPicker.getSummary(
      req.user.tenant_id,
      query,
      outOfStock ? { includeOutOfStock: true } : undefined,
    );
  }

  @Get('invoice-email-template')
  @ApiOperation({ summary: 'Obtener plantilla de correo de facturas' })
  async getInvoiceEmailTemplate(@Req() req: any) {
    return this.invoiceEmailService.getTemplate(req.user.tenant_id);
  }

  @Patch('invoice-email-template')
  @RequireAnyPermissions(...ORDER_ACCESS.invoiceTemplate)
  @ApiOperation({ summary: 'Actualizar plantilla de correo de facturas' })
  async updateInvoiceEmailTemplate(
    @Body() dto: UpdateInvoiceEmailTemplateDto,
    @Req() req: any,
  ) {
    return this.invoiceEmailService.updateTemplate(
      req.user.tenant_id,
      req.user.id,
      dto,
    );
  }

  @Get('warehouse/:warehouseId/products-summary')
  @ApiOperation({ summary: 'Get summarized inventory products for a warehouse' })
  async getWarehouseProductsSummary(
    @Param('warehouseId') warehouseId: string,
    @Req() req: any,
  ) {
    return this.inventoryService.getInventorySummary(req.user.tenant_id, {
      warehouse_id: warehouseId,
      only_available: true,
      page: 1,
      limit: 500,
    });
  }

  @Post(':id/regenerate-documento-original')
  @ApiOperation({ summary: 'Regenerate DOCUMENTO_ORIGINAL PDF with selected language' })
  async regenerateDocumentoOriginal(
    @Param('id') id: string,
    @Body() dto: RegenerateDocumentDto,
    @Req() req: any,
  ) {
    return this.salesOrderService.regenerateDocumentoOriginal(
      id,
      req.user.tenant_id,
      req.user.id,
      dto.language,
      dto.keep_previous ?? false,
    );
  }

  @Get(':id/ticket-recibo')
  @ApiOperation({
    summary: 'Obtener ticket existente para reimpresión',
    description:
      'Devuelve el TICKET / RECIBO ya guardado. No genera ni reemplaza documentos (404 si no existe).',
  })
  async getTicketRecibo(@Param('id') id: string, @Req() req: any) {
    const receipt = await this.posReceiptService.reprintPosTicket(
      req.user.tenant_id,
      id,
    );

    return {
      success: true,
      message: 'Ticket existente listo para imprimir',
      regenerated: false,
      receipt,
    };
  }

  @Post(':id/reprint-ticket-recibo')
  @ApiOperation({
    summary: 'Reimprimir ticket existente (sin regenerar)',
    description:
      'Lee el documento TICKET / RECIBO guardado y devuelve bytes para impresora. No modifica documentos.',
  })
  async reprintTicketRecibo(@Param('id') id: string, @Req() req: any) {
    const receipt = await this.posReceiptService.reprintPosTicket(
      req.user.tenant_id,
      id,
    );

    return {
      success: true,
      message: 'Ticket existente listo para imprimir',
      regenerated: false,
      receipt,
    };
  }

  @Post(':id/regenerate-ticket-recibo')
  @ApiOperation({
    summary: '[TEMPORAL] Regenerar TICKET / RECIBO ESC/POS (Bixolon)',
    description:
      'Elimina el ticket anterior y crea uno nuevo. Usar solo cuando haga falta actualizar formato o corregir datos. Para reimprimir el guardado usar reprint-ticket-recibo.',
  })
  async regenerateTicketRecibo(@Param('id') id: string, @Req() req: any) {
    const receipt = await this.posReceiptService.regeneratePosTicket(
      req.user.tenant_id,
      id,
      req.user.id,
    );
    const documents = await this.documentsService.getDocuments(id);

    return {
      success: true,
      message: 'TICKET / RECIBO regenerado exitosamente',
      regenerated: true,
      receipt,
      documents,
    };
  }

  @Get(':id/ticket-recibo/pdf')
  @ApiOperation({
    summary: 'PDF del ticket térmico',
    description:
      'PDF de 80 mm con el texto del ticket. Si todavía no hay ticket, lo genera y luego arma el PDF.',
  })
  async downloadTicketReciboPdf(
    @Param('id') id: string,
    @Req() req: any,
    @Res() res: any,
  ): Promise<void> {
    const { buffer, fileName, generated } = await this.posReceiptService.getPosTicketPdf(
      req.user.tenant_id,
      id,
      req.user.id,
    );
    if (generated) {
      res.setHeader('X-Ticket-Generated', '1');
    }
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    res.send(buffer);
  }

  @Get(':id/ticket-recibo/raw')
  @ApiOperation({
    summary: 'Descargar bytes ESC/POS del ticket (binario)',
    description:
      'application/octet-stream listo para enviar RAW a Bixolon. Alternativa a escpos_base64/escpos_hex en JSON.',
  })
  async downloadTicketReciboRaw(
    @Param('id') id: string,
    @Req() req: any,
    @Res() res: any,
  ) {
    const { buffer, fileName } = await this.posReceiptService.getPosTicketRawBuffer(
      req.user.tenant_id,
      id,
    );

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${fileName}"`);
    res.send(buffer);
  }

  @Get('backorders/waiting')
  @ApiOperation({ summary: 'Órdenes por faltante que esperan inventario' })
  async waitingBackorders(@Req() req: any) {
    return this.salesOrderService.listWaitingBackorders(req.user.tenant_id);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a single sales order with line items, documents and POS collection',
  })
  async findOne(
    @Param('id') id: string,
    @Req() req: any,
    @Query() filters: QuerySalesOrderDto = {},
  ) {
    if (id === 'sales-trend') {
      this.assertCanViewSalesStats(req.user);
      return this.salesOrderService.getSalesTrend(req.user.tenant_id, filters);
    }
    const detail = await this.salesOrderService.findOneDetail(id, req.user.tenant_id);
    const documents = await this.documentsService.getDocuments(id);
    const shipping = await this.shippingsService.getShippingSummaryForOrder(
      id,
      req.user.tenant_id,
    );
    const lineItems = (detail.sales_order.line_items ?? []).map((lineItem: any) => ({
      ...lineItem,
      uom_name: lineItem.product_uom?.uom?.name ?? null,
      base_uom_name: lineItem.base_uom?.name ?? null,
    }));

    return {
      data: {
        header: detail.header,
        line_items: lineItems,
        documents,
        pos_collection: detail.pos_collection,
        payment_display: detail.payment_display,
        payments: detail.payments,
        payments_summary: detail.payments_summary,
        discount_summary: detail.discount_summary,
        applied_line_discounts: detail.applied_line_discounts,
        applied_global_discount: detail.applied_global_discount,
        shipping,
        redeliveries: await this.redeliveries.forOrder(id, req.user.tenant_id),
        backorder_links: await this.salesOrderService.backorderLinks(id, req.user.tenant_id),
      },
    };
  }

  @Patch(':id/delivery-date')
  @RequireAnyPermissions(...ORDER_ACCESS.delivery)
  @ApiOperation({
    summary: 'Poner la fecha de entrega',
    description: 'Ventas define la fecha y, si quiere, la hora. Body { expected_delivery_date: AAAA-MM-DD, expected_delivery_time?: HH:mm | null }.',
  })
  async setDeliveryDate(
    @Param('id') id: string,
    @Body() body: { expected_delivery_date?: string; expected_delivery_time?: string | null },
    @Req() req: any,
  ) {
    const time = body?.expected_delivery_time === undefined ? undefined : String(body.expected_delivery_time || '');
    return this.salesOrderService.setDeliveryDate(
      id,
      String(body?.expected_delivery_date || ''),
      req.user.tenant_id,
      req.user.id,
      time,
    );
  }

  @Post(':id/redelivery/cancel')
  @RequireAnyPermissions(...ORDER_ACCESS.delivery)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancelar la entrega pendiente',
    description: 'El cliente ya no la quiere: libera lo apartado y la orden cierra con lo entregado.',
  })
  async cancelRedelivery(@Param('id') id: string, @Req() req: any) {
    return this.redeliveries.cancelOpen(id, req.user.tenant_id, req.user.id);
  }

  @Post(':id/delivery-drops/apply')
  @RequireAnyPermissions(...ORDER_ACCESS.delivery)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Bajar del total lo que el cliente ya no quiso',
    description: 'Solo cuando la factura que lo impedía ya no está vigente.',
  })
  async applyDeliveryDrops(@Param('id') id: string, @Req() req: any) {
    return this.redeliveries.applyPendingDrops(id, req.user.tenant_id, req.user.id);
  }

  @Post(':id/hold-stock')
  @RequireAnyPermissions(...ORDER_ACCESS.operate)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reservar ahora (OV en Creada)',
    description: 'Aparta lo que haya (FIFO); si alcanza todo pasa a Reservada y entra a Mesa de Control.',
  })
  async holdStock(@Param('id') id: string, @Req() req: any) {
    return this.salesOrderService.holdCreatedOrder(id, req.user.tenant_id, req.user.id);
  }

  @Post(':id/fulfill')
  @RequireAnyPermissions(...ORDER_ACCESS.operate)
  @ApiOperation({ summary: 'Fulfill (surtir) a sales order — runs FIFO batch allocation' })
  async fulfill(
    @Param('id') id: string,
    @Body() dto: FulfillSalesOrderDto,
    @Req() req: any,
  ) {
    return this.salesOrderService.fulfill(id, dto, req.user.tenant_id, req.user.id);
  }

  @Post(':id/cancel')
  @RequireAnyPermissions(...ORDER_ACCESS.cancel)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Cancelar orden de venta',
    description:
      'Pasa a Cancelada y libera lotes asignados. Bloqueado si hay factura CFDI vigente.',
  })
  async cancelPost(@Param('id') id: string, @Req() req: any) {
    return this.cancelAndOfferStock(id, req);
  }

  @Post(':id/control-desk')
  @RequireAnyPermissions(...ORDER_ACCESS.operate)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Enviar o sacar la orden de la cola de Mesa de Control',
  })
  async setControlDesk(
    @Param('id') id: string,
    @Body() body: { enabled?: boolean },
    @Req() req: any,
  ) {
    return this.salesOrderService.setControlDesk(
      id,
      body?.enabled !== false,
      req.user.tenant_id,
      req.user.id,
    );
  }

  @Post(':id/send-to-collection')
  @RequireAnyPermissions(...ORDER_ACCESS.collection)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Enviar a cobranza del corte abierto la orden que vino de una cotización',
  })
  async sendToCollection(@Param('id') id: string, @Req() req: any) {
    return this.salesOrderService.sendToCollection(id, req.user.tenant_id, req.user.id);
  }

  @Post(':id/withdraw-from-collection')
  @RequireAnyPermissions(...ORDER_ACCESS.collection)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Quitar de cobranza una orden de cotización que aún no se cobra',
  })
  async withdrawFromCollection(@Param('id') id: string, @Req() req: any) {
    return this.salesOrderService.withdrawFromCollection(id, req.user.tenant_id, req.user.id);
  }

  @Delete(':id')
  @RequireAnyPermissions(...ORDER_ACCESS.cancel)
  @ApiOperation({
    summary: 'Cancelar orden de venta (alias de POST :id/cancel)',
    description:
      'Pasa a Cancelada y libera lotes asignados. Bloqueado si hay factura CFDI vigente.',
  })
  async cancel(@Param('id') id: string, @Req() req: any) {
    return this.cancelAndOfferStock(id, req);
  }

  /**
   * Cancela y, si tenía mercancía apartada, la ofrece a las órdenes en espera
   * (proceso «Surtir órdenes en espera»; queda en la bitácora).
   */
  private async cancelAndOfferStock(id: string, req: any) {
    const tenantId = req.user.tenant_id;
    await this.cancellations.assertCanCancel(req.user);
    const before = await this.salesOrderService.findOne(id, tenantId);
    const released = (before.line_items ?? []).map((line) => ({
      product_id: line.product_id,
      base_uom_id: line.base_uom_id ?? null,
      quantity: (line.batch_allocations ?? []).reduce((sum, row) => sum + Number(row.quantity_allocated || 0), 0),
    }));
    const result = await this.salesOrderService.cancel(id, tenantId, req.user.id);
    await this.cancellations.recordCancelled(req.user, { sales_order_id: id });
    void this.stockWait
      .afterRelease(tenantId, req.user.id, { id: before.id, folio: before.folio }, released)
      .catch(() => undefined);
    return result;
  }

  private assertCanViewSalesStats(user: JwtPermissionUser): void {
    if (!userHasJwtPermission(user, 'sales_orders', 'ViewStats')) {
      throw new ForbiddenException('No tienes permiso para ver el resumen de ventas');
    }
  }
}
