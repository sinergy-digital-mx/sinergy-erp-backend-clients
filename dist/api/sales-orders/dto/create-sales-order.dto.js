"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateSalesOrderDto = exports.CreateSalesOrderLineItemDto = void 0;
const class_transformer_1 = require("class-transformer");
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class CreateSalesOrderLineItemDto {
    product_id;
    product_uom_id;
    quantity;
    unit_price;
    discount_percentage = 0;
    discount_unit;
    product_discount_id;
    custom_description;
    measure;
    freight_list_id;
    notes;
    iva_percentage = 0;
    ieps_percentage = 0;
}
exports.CreateSalesOrderLineItemDto = CreateSalesOrderLineItemDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderLineItemDto.prototype, "product_id", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderLineItemDto.prototype, "product_uom_id", void 0);
__decorate([
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateSalesOrderLineItemDto.prototype, "quantity", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        description: 'Precio unitario. Hasta 4 decimales (p. ej. 2.150). No redondear a 2.',
        example: 2.15,
    }),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateSalesOrderLineItemDto.prototype, "unit_price", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Porcentaje que baja el precio de la línea. En POS Ventas lo captura el vendedor (permiso POS:ApplyPriceDiscount). No es descuento de producto ni global. Si viene product_discount_id, este porcentaje no se usa.',
        example: 5,
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateSalesOrderLineItemDto.prototype, "discount_percentage", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Descuento unitario ya pactado (p. ej. al convertir cotización). No se recalcula con el catálogo.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateSalesOrderLineItemDto.prototype, "discount_unit", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Descuento de producto seleccionado en POS/venta. Tiene prioridad sobre discount_percentage.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderLineItemDto.prototype, "product_discount_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Concepto libre de la línea. Si se envía, se muestra y se factura en lugar del nombre del producto.',
        example: 'Desarrollo de software septiembre',
    }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === 'string' ? value.trim() || undefined : value),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(255),
    __metadata("design:type", String)
], CreateSalesOrderLineItemDto.prototype, "custom_description", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Medida vendida (producto por medida). quantity ya es piezas × medida en la unidad del producto.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)({ maxDecimalPlaces: 3 }),
    (0, class_validator_1.IsPositive)(),
    __metadata("design:type", Number)
], CreateSalesOrderLineItemDto.prototype, "measure", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Lista de flete. En el producto: se le cobra flete. En el servicio FLETE: lista de la que salió el precio.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderLineItemDto.prototype, "freight_list_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Nota de la línea. Sale debajo del producto y en el PDF.',
    }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === 'string' ? value.trim() || undefined : value),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(500),
    __metadata("design:type", String)
], CreateSalesOrderLineItemDto.prototype, "notes", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateSalesOrderLineItemDto.prototype, "iva_percentage", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    (0, class_validator_1.Min)(0),
    __metadata("design:type", Number)
], CreateSalesOrderLineItemDto.prototype, "ieps_percentage", void 0);
class CreateSalesOrderDto {
    fiscal_configuration_id;
    billing_branch_id;
    warehouse_id;
    customer_id;
    expected_delivery_date;
    expected_delivery_time;
    sales_order_type;
    currency;
    seller_user_id;
    assigned_seller_user_id;
    pos_daily_shift_id;
    fiscal_razon_social;
    payment_status;
    notes;
    walk_in_name;
    walk_in_rfc;
    requires_selection_assembly;
    for_shipping;
    sale_scope;
    global_discount_id;
    created_with_ai;
    line_items;
}
exports.CreateSalesOrderDto = CreateSalesOrderDto;
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "fiscal_configuration_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Sucursal. Obligatoria en MANUAL. En POS, si se omite se toma del almacén.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "billing_branch_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Almacén. Obligatorio en POS. En MANUAL no se envía: el inventario sale de los almacenes de la sucursal.',
    }),
    (0, class_validator_1.ValidateIf)((dto) => dto.sales_order_type === 'POS' || dto.warehouse_id != null),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "warehouse_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Cliente. Obligatorio en órdenes MANUAL. En POS es opcional (mostrador si se omite).',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateSalesOrderDto.prototype, "customer_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "expected_delivery_date", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' && value.trim() === '' ? null : value)),
    (0, class_validator_1.Matches)(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, { message: 'La hora de entrega no es válida.' }),
    __metadata("design:type", Object)
], CreateSalesOrderDto.prototype, "expected_delivery_time", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(['POS', 'MANUAL']),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "sales_order_type", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        enum: ['MXN', 'USD'],
        default: 'MXN',
        description: 'Moneda de toda la orden y de su factura. En POS se ignora: se define al cobrar, y solo puede ser USD si el pago en dólares es mayor.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(['MXN', 'USD']),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "currency", void 0);
__decorate([
    (0, class_validator_1.ValidateIf)((dto) => dto.sales_order_type === 'POS'),
    (0, class_validator_1.IsUUID)(),
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Vendedor. Obligatorio en POS. En MANUAL, si se omite se usa el usuario que crea la orden.',
    }),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "seller_user_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Comisionado (quien cobra comisión). Si se omite, se toma del vendedor asignado del cliente; si el cliente no tiene, se usa el vendedor.',
    }),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "assigned_seller_user_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Opcional. Si no se envía, se resuelve el corte abierto de cobranza de la sucursal.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "pos_daily_shift_id", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "fiscal_razon_social", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(['Pendiente', 'Pagado']),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "payment_status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "notes", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Nombre para el ticket si la venta es Público en general',
    }),
    (0, class_transformer_1.Transform)(({ value }) => (typeof value === 'string' && value.trim() === '' ? undefined : value)),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(120),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "walk_in_name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'RFC para el ticket si la venta es Público en general',
    }),
    (0, class_transformer_1.Transform)(({ value }) => typeof value === 'string' ? value.trim().toUpperCase().replace(/[\s-]/g, '') || undefined : value),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.Matches)(/^[A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3}$/, {
        message: 'El RFC debe tener 12 o 13 caracteres',
    }),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "walk_in_rfc", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        default: false,
        description: 'Si true (solo MANUAL), la orden entra en En Selección y requiere corroboración en Control de almacén. Ignorado en POS.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateSalesOrderDto.prototype, "requires_selection_assembly", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        default: false,
        description: 'Si true, la orden queda marcada para envío. No la asigna a una ruta. Aplica a MANUAL y POS.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateSalesOrderDto.prototype, "for_shipping", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        enum: ['inventory', 'services', 'combined'],
        default: 'inventory',
        description: 'Inventario, servicios o productos y servicios. POS ignora el valor y queda inventory.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsEnum)(['inventory', 'services', 'combined']),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "sale_scope", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({
        required: false,
        description: 'Descuento global seleccionado en POS/venta (ej. Descuento de carpintero). Se aplica sobre el subtotal neto después de descuentos por línea.',
    }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], CreateSalesOrderDto.prototype, "global_discount_id", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ required: false, description: 'La orden se capturó con el asistente de IA.' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateSalesOrderDto.prototype, "created_with_ai", void 0);
__decorate([
    (0, class_validator_1.IsArray)(),
    (0, class_validator_1.ValidateNested)({ each: true }),
    (0, class_transformer_1.Type)(() => CreateSalesOrderLineItemDto),
    __metadata("design:type", Array)
], CreateSalesOrderDto.prototype, "line_items", void 0);
//# sourceMappingURL=create-sales-order.dto.js.map