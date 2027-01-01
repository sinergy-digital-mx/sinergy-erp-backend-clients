# Changelog de solicitudes

Lectura de `scripts/changelog.json`. No editar a mano.

Cada solicitud terminada entra en **Pendientes**. `npm run deploy:both` publica esas notas en la versión y las pasa a **Enviados**.

## Pendientes

No hay solicitudes pendientes de deploy.

## Enviados

### Diciembre 2026

#### Versión 0.0.533 · 31 dic

- Configuración · Asistente IA: inicio con cuadritos por tema, gráficas de ventas en el chat y métricas de clientes por periodo y sucursal

#### Versión 0.0.532 · 31 dic

- Inventario · Importación de inventario: ahora pregunta si la existencia del almacén se suma o se reemplaza

#### Versión 0.0.531 · 31 dic

- Órdenes de compra · Órdenes de compra con IA: se corrigió el error que rechazaba las imágenes y documentos

#### Versión 0.0.530 · 31 dic

- Órdenes de compra · Crear órdenes de compra con IA (Maderería): sube la factura y la cuenta de gastos, revisa productos, gastos y totales, y confirma antes de guardar

#### Versión 0.0.529 · 31 dic

- Inventario · Maderería, borrar datos de prueba: incluye siempre cotizaciones, anticipos y cortes de caja

#### Versión 0.0.528 · 31 dic

- Inventario · Maderería, importación de inventario: crea los productos que falten y muestra el resultado con descarga en Excel; IVA 8%; cada lote queda en el historial
- Inventario · Maderería, importación de inventario: botón para borrar los datos de prueba antes de entrar a producción, con respaldo previo

#### Versión 0.0.527 · 31 dic

- Inventario · Transferencias: si el destino recibe menos, lo que faltó regresa solo al lote de origen, con aviso antes de confirmar y nota en la transferencia
- Órdenes de compra · El IVA y el total recibidos ya cuadran con la factura del proveedor, sin diferencias de centavos

#### Versión 0.0.526 · 31 dic

- Correos masivos · La IA diseña el correo con lo que le pides y pantalla nueva para armarlo, verlo y elegir a quién va

#### Versión 0.0.525 · 31 dic

- Correos masivos · Módulo nuevo: manda un correo a tus clientes, a un grupo o a una lista con tu cuenta de Resend. Con vista previa, prueba, envío programado, resultados y bajas automáticas.

#### Versión 0.0.524 · 31 dic

- Contabilidad · IVA: el mes ya sale bien cuando la póliza de impuestos también mueve IVA pendiente.

#### Versión 0.0.523 · 31 dic

- Contabilidad · El paginador va pegado a la tabla en Contabilidad y en Cobranza y pagos.

#### Versión 0.0.522 · 30 dic

- Contabilidad · Cuentas: botón para cerrar o abrir todas, filtro para ver una sola cuenta principal y búsqueda por código SAT.

#### Versión 0.0.521 · 30 dic

- Contabilidad · Bancos: se eligen hasta 200 movimientos a la vez y avisa al llegar al tope.
- Clientes · Al abrir la factura de una orden, el título muestra su folio completo.

#### Versión 0.0.520 · 30 dic

- Cobranza y pagos · Cobranza y pagos se divide en Cobranza, Caja y Proveedores, cada una con sus pestañas. Abre en la última que usaste.
- Cobranza y pagos · Notas de crédito en Cobranza: eliges la factura, marcas productos y se calcula sola. Lo que Almacén confirma llega listo para timbrar; los reclamos grandes los autoriza otra persona.
- Clientes · En el cliente, cada orden muestra su factura y hay una pestaña con sus notas de crédito y saldo a favor.
- Cobranza y pagos · Contabilidad y Cobranza: todas las listas tienen páginas, con el total y cuántas ver por página.

#### Versión 0.0.519 · 30 dic

- Órdenes de venta · El ojito junto al folio abre la factura si la orden ya la tiene; si no, la remisión.
- Órdenes de venta · La remisión con pagaré muestra el folio completo de la orden en el recuadro de arriba.

#### Versión 0.0.518 · 30 dic

- Órdenes de venta · Al modificar una orden ya se puede cambiar el cliente, si no tiene pagos, factura, remisión ni envío. El saldo pasa al cliente nuevo.

#### Versión 0.0.517 · 30 dic

- Órdenes de venta · La confirmación del pedido al cliente, por WhatsApp y correo, es más corta y clara: sin totales (cambian al pesar), sin términos del sistema, con la fecha completa y la hora como aproximada.

#### Versión 0.0.516 · 30 dic

- Órdenes de venta · El folio siempre se ve completo en las listas. «Bajo mínimo» es un ícono junto al total y el pago pendiente ya no repite «Sin cobro»

#### Versión 0.0.515 · 30 dic

- Proveedores · La lista de proveedores muestra el RFC y el banco con su CLABE o número de cuenta.

#### Versión 0.0.514 · 30 dic

- Órdenes de venta · Crear orden con IA usa la unidad de la lista de precios del cliente, no la del documento. Si pidió en otra, el renglón lo avisa para revisar la cantidad
- Clientes · Al volver de un cliente, la lista conserva tu búsqueda, filtros, orden y página

#### Versión 0.0.513 · 30 dic

- Órdenes de venta · Si subes la factura de otro cliente, el sistema avisa de quién es y la pone en su orden con un clic
- Órdenes de compra · Si subes la factura de otro proveedor, el sistema avisa de quién es y la pone en su compra. La misma factura ya no entra dos veces
- Contabilidad · Bancos: sube el estado de cuenta en Excel o PDF y ve qué movimientos tienen póliza, cuáles faltan y crea las que falten
- Contabilidad · Por pagar: lo que se le debe a cada proveedor por días de atraso, su estado de cuenta y las facturas de contado sin pagar
- Contabilidad · Devolución de IVA: junta póliza, factura, complemento y comprobante de cada pago del mes y descárgalos en un ZIP
- Contabilidad · Facturas recibidas muestra cuánto facturaste y cuánto te facturaron en el mes, por tipo
- Proveedores · Lee la carátula del banco del proveedor y llena su cuenta y CLABE para que solo las revises

#### Versión 0.0.512 · 30 dic

- Proveedores · Proveedores y órdenes de compra abren rápido aunque el catálogo tenga miles de proveedores. En las listas se busca por nombre o RFC.

#### Versión 0.0.511 · 30 dic

- Órdenes de venta · Órdenes y cotizaciones: cada producto se puede vender en todas sus unidades (kilo, mazo, docena, caja), con el precio que le toca a cada una.
- Órdenes de venta · Crear orden con IA: lee las notas generales del pedido y respeta la unidad que pidió el cliente.
- Órdenes de venta · Al crear una orden, los títulos de las columnas se quedan fijos arriba al bajar por los productos.
- Órdenes de venta · Crear orden en ventana aparte: al hacerla chica los productos salen en renglones compactos y caben varios a la vista.

#### Versión 0.0.510 · 30 dic

- Órdenes de venta · Órdenes, pagos y facturas respetan los permisos de cada rol: sin permiso no aparece el botón y el servidor no deja hacerlo.

#### Versión 0.0.509 · 30 dic

- Órdenes de venta · Al bajar por los productos de una orden, los títulos de las columnas se quedan fijos arriba.

#### Versión 0.0.508 · 30 dic

- Configuración · Roles y permisos: asistente de accesos para Dirección: pregunta qué puede hacer cada persona y pide cambios con tus palabras. Se abre con tu contraseña, se cierra solo y nada se guarda sin confirmarlo.
- Configuración · Roles y permisos: pantalla renovada como Usuarios: botón de regreso y una sola barra con búsqueda, filtros y Guardar.
- Configuración · Roles y permisos: cambiar el nombre de un rol ya no le quita sus permisos.

#### Versión 0.0.507 · 30 dic

- Órdenes de venta · La orden de venta o cotización que estás capturando se puede sacar a su propia ventana para moverla y ver el sistema al mismo tiempo.
- Órdenes de venta · Crear orden con IA se adapta a pantallas chicas y con zoom: chat y orden lado a lado, o en pestañas cuando no caben.
- POS Ventas · Corte sin contar el fondo; ticket con pesos, dólares y total global; ventas y anticipos separados; y solicitudes de cancelación que autoriza el gerente en Caja
- Órdenes de venta · En la venta, «Solicitar cancelación» cuando la organización pide autorización para cancelar
- Configuración · Punto de venta: nueva opción «Autorizar cancelaciones», apagada de inicio

#### Versión 0.0.506 · 29 dic

- POS Ventas · El precio sale de la lista asignada al cliente y se ve el nombre de la lista. Nueva ventana con las últimas 10 compras del cliente de ese producto.
- Productos · La búsqueda encuentra productos aunque falte o cambie una letra, y ya no borra los espacios al escribir.
- Plataforma · La IA propone clientes con nombre parecido cuando no encuentra el exacto. El chat es más angosto y sus líneas coinciden con la página.
- Órdenes de venta · Cambia el producto de un renglón sin quitarlo y agregarlo de nuevo; conserva cantidad y nota.
- Órdenes de venta · La barra para buscar productos se queda visible al crear o editar órdenes largas.
- Órdenes de venta · Nueva columna con la fecha de entrega en la lista de órdenes.

#### Versión 0.0.505 · 29 dic

- Productos · Listas de precio: al publicar un borrador puedes elegir fecha y hora y los precios cambian solos en ese momento.
- Productos · Listas de precio: la hoja ya no se estira y la unidad (kilo, caja) queda junto al precio.
- Productos · Preguntar a la IA abre a un lado sin tapar la pantalla y la lista se actualiza sola al aplicar un cambio.
- Plataforma · Encabezados más limpios: se quitó el texto gris junto al título en todas las pantallas.

#### Versión 0.0.504 · 29 dic

- Productos · Actualización de precios: puede haber varios borradores a la vez, sin repetir lista, y cada uno muestra solo los productos con precio en sus listas.
- Productos · Envío de listas: ya no depende de un borrador. Todas las listas activas salen siempre con los precios en uso para descargar o enviar por correo.
- Productos · Envío de listas: con IA indicas cómo quieres el PDF o Excel de una lista o de un cliente, y puedes adjuntar un archivo de ejemplo.
- Productos · Envío de listas: corregido el correo a clientes registrados, que se rechazaba.

#### Versión 0.0.503 · 29 dic

- Productos · Actualización de precios: un precio nuevo en una lista toma el IVA o IEPS que el producto ya usa en sus otras listas.

#### Versión 0.0.502 · 29 dic

- Contabilidad · Agente de IA en Contabilidad: pregunta por cuentas, clientes, impuestos y qué falta para cerrar; prepara y cambia pólizas. No toca meses cerrados ni ya presentados.
- Productos · Agente de IA en listas de precio: precio, últimas compras, costo y precio recomendado de un producto; cambia precios en el borrador y publica al confirmar.

#### Versión 0.0.501 · 29 dic

- Configuración · Folios por razón social: órdenes, compras, cotizaciones, inventario, remisiones y facturas llevan una cuenta por cada una. Se enciende en Razones sociales.

#### Versión 0.0.499 · 29 dic

- Contabilidad · Cada cuenta, total y columna de Contabilidad tiene una «i» que explica qué es, en palabras sencillas. Pasa el mouse o tócala.

#### Versión 0.0.498 · 29 dic

- POS Ventas · Punto de venta: al activar el flete en un producto, el botón «Agregar flete» ya sale sin tener que salir y volver a entrar

#### Versión 0.0.497 · 29 dic

- Productos · Las unidades de un producto aceptan equivalencias con decimales: una caja puede traer 9.4 kg. Antes solo se podían números enteros.

#### Versión 0.0.496 · 29 dic

- Contabilidad · La guía de Contabilidad y el cierre se explican en lenguaje sencillo, con ejemplos de los impuestos y las fechas del SAT

#### Versión 0.0.495 · 29 dic

- Contabilidad · Las facturas de proveedores llegan solas del SAT: se conecta la empresa con su e.firma y solo se confirma a qué gasto va cada una
- Contabilidad · Cierre del mes con instrucciones arriba; cada aviso explica qué significa y cómo se corrige
- Contabilidad · Nueva pestaña «Cómo funciona»: guía visual de la contabilidad paso a paso
- Contabilidad · Pólizas del mes en XML para cuando el SAT las pide en una revisión, devolución o compensación
- Contabilidad · Los textos de Contabilidad usan nombres completos en lugar de siglas

#### Versión 0.0.494 · 29 dic

- Logística · Lo que se repone al cliente sale con su propia N, generada sola al cerrar el retorno, y se imprime solo con esos productos.
- Logística · Dos personas ya no pueden generar dos facturas o dos remisiones de la misma orden al mismo tiempo.
- Logística · Al verificar con faltantes, la orden por lo que faltó vuelve a crearse sin pedir fecha de entrega.
- Logística · Solo el equipo del almacén o quien coordina la Mesa puede surtir; quien verifica ya no cierra ese paso.
- Cobranza y pagos · Un pago o una factura con complemento vigente ya no se puede borrar ni cancelar hasta cancelar el complemento.
- Cobranza y pagos · El crédito vence el día correcto aunque la venta se capture por la tarde, y una remisión se factura antes de cobrarse.
- Órdenes de venta · Al cancelar una orden ya cargada, sale sola del viaje para que las demás puedan salir. No se guardan órdenes sin productos.

#### Versión 0.0.493 · 29 dic

- Contabilidad · Contabilidad estrena «Cierre del mes»: qué falta antes de declarar, cuánto sale de IVA, ISR y retenciones, y cuándo vence cada declaración.
- Contabilidad · Descarga el catálogo y la balanza en XML para el Buzón Tributario y el archivo de la DIOT, listos para subir al SAT.
- Contabilidad · Sube los XML de tus gastos y queda una póliza en borrador por factura; recuerda la cuenta que usaste con cada proveedor.
- Contabilidad · Las pólizas pueden prepararse solas cada noche (se enciende en Configuración) y las fijas, como renta o nómina, se repiten cada mes.

#### Versión 0.0.492 · 28 dic

- Cobranza y pagos · Al abrir una remisión, factura o complemento, el botón queda en espera: varios clics ya no abren varios recuadros.

#### Versión 0.0.491 · 28 dic

- Configuración · Formatos de documentos: cada razón social elige cómo imprime sus remisiones, con vista previa. Nuevo formato con pagaré, copias, color y lema.
- Cobranza y pagos · Facturar remisiones muestra solo las que ya tienen folio RE; las órdenes que no han salido entran cuando salen.

#### Versión 0.0.490 · 28 dic

- Cobranza y pagos · Facturar remisiones: toda remisión entregada lleva su folio RE consecutivo, en la lista y en el PDF. Las que siguen preparándose dicen «Aún no sale».

#### Versión 0.0.489 · 28 dic

- Cobranza y pagos · Se quitó Autorizar crédito: las órdenes a crédito ya no se detienen ni esperan aprobación.

#### Versión 0.0.488 · 28 dic

- Clientes · La clasificación del cliente queda en cuatro: factura crédito, factura contado, remisión y factura público
- Logística · Al facturar se puede cambiar en cada venta entre factura, factura público, remisión y notificación

#### Versión 0.0.487 · 28 dic

- Clientes · Nueva pestaña «Información adicional»: indica si el cliente trabaja con factura, remisión o público en general, a crédito o de contado
- Logística · Facturación propone el documento y el cobro según con qué trabaja cada cliente, y lo muestra en la orden

#### Versión 0.0.486 · 28 dic

- Cobranza y pagos · Aplicar pagos muestra solo facturas, con su folio CN o CR. Escribe el total recibido y se reparte solo; solo las PPD llevan complemento.
- Cobranza y pagos · Facturar remisiones: sección propia con las remisiones de todos los clientes y fechas programadas para saber a quién le toca.
- Cobranza y pagos · Autorizar crédito: la orden a crédito con saldo vencido o sobre el límite espera a Cobranza, que la autoriza sola o con un acuerdo de pago. Se enciende por empresa.
- Cobranza y pagos · Estados de cuenta programados: cada cuándo se envía el de cada cliente y lista de los que tocan hoy.
- Clientes · El perfil del cliente, en Crédito, muestra cada cuándo se le envía su estado de cuenta.
- Órdenes de venta · Las órdenes que esperan autorización de crédito se marcan en la lista, en el detalle y en Mesa de Control.

#### Versión 0.0.485 · 28 dic

- Logística · Retorno de unidad queda en una sola sección, por día y por envío: paso 1 mercancía, paso 2 facturas y efectivo, con un solo inicio. Ya no existen Recepción de choferes ni Recepción en Caja por separado.

#### Versión 0.0.484 · 28 dic

- Órdenes de venta · Nuevo filtro Cliente que busca por razón social, nombre, teléfono o RFC. Se puede elegir un cliente o todos los que comparten la razón social.
- Cobranza y pagos · Aplicar pagos: el importe recibido se llena con el total seleccionado y se puede editar. Las cuentas de depósito nuevas ya aparecen en la razón social que cobra.

#### Versión 0.0.483 · 28 dic

- Logística · Facturación de envíos: genera la factura o remisión de cada orden armada antes de iniciar el viaje e imprime la hoja del chofer con sus documentos. Se activa por empresa.
- Logística · Recepción de choferes en Caja: revisa documento por documento, muestra el efectivo que debe entregar y no libera la unidad hasta cerrar. Incluye recibo y reporte de choferes.
- Órdenes de venta · Folios independientes para remisión (RE), contado (CN), crédito (CR) y notificación (N), con filtro y búsqueda.
- Órdenes de venta · Al crear o modificar una orden con envío se indica si sale con factura o remisión y cómo se cobra.
- Configuración · Nuevos interruptores en Proceso de Mesa de Control: Facturación antes de salir y Caja recibe al chofer.
- Cobranza y pagos · Corregido el timbrado de facturas a público en general.

#### Versión 0.0.482 · 28 dic

- Cobranza y pagos · Cobranza: los Excel de antigüedad de saldos y estado de cuenta tienen el acomodo de los reportes originales y salen primero en Descargar Excel, con su nombre de siempre.

#### Versión 0.0.481 · 28 dic

- Cobranza y pagos · Nueva pestaña Complementos (CEP): todos los complementos de pago por periodo, con PDF, XML y descarga en ZIP con su relación en Excel.
- Cobranza y pagos · Aplicar pagos: las cuentas de depósito se agregan ahí mismo, junto a «Cuenta donde cayó».

#### Versión 0.0.480 · 28 dic

- Órdenes de venta · Detalle de la orden: encabezado más compacto y claro, con «Modificar orden» arriba y más espacio para los productos.

#### Versión 0.0.479 · 28 dic

- Cobranza y pagos · Nueva sección Aplicar pagos: elige la razón social (junta todas sus sucursales por RFC) y aplica un solo pago a varias facturas y remisiones. Reemplaza a Remisiones.
- Cobranza y pagos · Varias remisiones, aunque sean de distintas sucursales, se facturan juntas desde Aplicar pagos.
- Cobranza y pagos · El recibo electrónico de pago (CEP) sale con el logo, el color y los datos de contacto de la empresa. Se configura en la razón social.
- Órdenes de venta · La orden de venta tiene su nota de remisión en PDF, en Documentos.

#### Versión 0.0.478 · 28 dic

- Cobranza y pagos · Cuentas por cobrar: el agente se cambia con un clic y el nombre del cliente pregunta si quieres ir a su perfil.
- Cobranza y pagos · El reporte de costo promedio solo aparece en Maderería.
- Órdenes de venta · El aviso «Orden sin terminar» solo sale en Órdenes de venta.

#### Versión 0.0.477 · 28 dic

- Configuración · Ya se puede eliminar un producto o un proveedor desde su lista: el aviso no mostraba el botón para confirmar.
- Órdenes de venta · Los avisos para descartar, eliminar o cancelar tienen un diseño más claro, con el botón de borrar en rojo.

#### Versión 0.0.476 · 28 dic

- Configuración · La ventana para quitar un almacén es más ancha y muestra cada cosa en su tarjeta, con sus folios.
- POS Ventas · La Góndola: el ticket en impresoras Star de computadora ahora se ajusta al ancho del papel (salía muy chico). En Impresoras se puede elegir el tamaño del ticket cuando la impresora es Star TSP100.
- Cobranza y pagos · Cuentas por cobrar: antigüedad de saldos con vencido y por vencer, estado de cuenta por razón social en PDF y Excel, y agente de cobranza por cliente. Sustituye a Flujo de deuda.
- Cobranza y pagos · Cobranza: marca varias ventas y registra un solo pago, con su cuenta de depósito y el complemento de las facturas PPD.

#### Versión 0.0.475 · 24 dic

- Configuración · Al quitar un almacén ahora se describe todo lo que tiene (existencia, órdenes con producto apartado, transferencias, compras, auditorías y cotizaciones, con sus folios), eliges a qué almacén va y todo se mueve en un solo paso.

#### Versión 0.0.474 · 24 dic

- Configuración · Al quitar un almacén que ya tiene inventario, el sistema pregunta a qué almacén de la sucursal moverlo, hace la transferencia y lo deja inactivo con su historial. Antes, guardar la sucursal daba un error del servidor. Si hay órdenes apartad

#### Versión 0.0.473 · 23 dic

- Cobranza y pagos · Cuentas por cobrar incluye las órdenes pendientes sin almacén asignado, que antes no aparecían.
- Cobranza y pagos · Flujo de deuda muestra las órdenes pendientes de clientes con crédito activo, aunque la orden no se haya marcado a crédito.

#### Versión 0.0.472 · 23 dic

- Contabilidad · Contabilidad estrena Balance general, Balanza e IVA del mes, con descarga a Excel en los dos primeros. Un clic en una cuenta abre su auxiliar con saldo inicial, saldo final y el saldo de cada movimiento.
- Contabilidad · El catálogo inicial de cuentas incluye activo fijo, depreciación, sueldos, IMSS e impuestos por pagar y retenidos.

#### Versión 0.0.471 · 23 dic

- Órdenes de venta · Tarjetas de operación en Órdenes de venta (para hoy, atrasadas, faltantes, por surtir, en mesa, listas). Se activan por rol con un permiso nuevo.
- Órdenes de venta · Colores de la lista y del detalle de órdenes: cada usuario elige los suyos, por valor o por columna. Se activa en Configuración › Órdenes de venta.
- Órdenes de venta · Las órdenes capturadas con IA llevan una marca y se pueden filtrar. Se activa en Configuración › Órdenes de venta.
- Órdenes de venta · Enviar la confirmación al cliente al crear la orden o desde el detalle: foto con el folio y su documento, por WhatsApp, correo o ambos. Se activa en Configuración › Órdenes de venta.
- Órdenes de venta · Productos ligados a cada cliente: salen primero al capturar su orden y se puede dejar solo esos. Se activa en Configuración › Órdenes de venta.
- Órdenes de venta · El filtro «Sin factura» ya muestra las órdenes sin factura; antes mostraba las que sí tenían.
- Cobranza y pagos · Remisiones: junta varias de un cliente en una sola factura y regístrales un solo pago, completo o en abonos. Se activa en Configuración › Órdenes de venta.
- CRM · Nueva nota desde CRM, con cliente o sin cliente, y se edita desde la misma lista.

#### Versión 0.0.470 · 23 dic

- Contabilidad · Iniciar la contabilidad ahora es más claro: preguntas en lenguaje sencillo, con lo recomendado para tu régimen ya elegido. La «i» explica cada opción con un ejemplo y qué cambia en las deducciones.

#### Versión 0.0.469 · 23 dic

- Órdenes de venta · Las órdenes sin terminar ya no se pierden: al cerrar la ventana o cambiar de vista queda abajo «Orden sin terminar» para continuar. También en Crear orden con IA. Se activa por organización.
- Órdenes de venta · Modificar una orden usa la misma ventana que crearla, aunque ya esté en Mesa de Control, y puede avisar los cambios a un grupo de WhatsApp. Se activa por organización.
- Órdenes de venta · Productos con cantidad 0 quedan «Por pesar» y Mesa de Control captura los kilos; si el precio va en $0 pide confirmar. Se activa por organización.
- Órdenes de venta · Lista: filtro con o sin factura. Por organización: notas, fecha con hora de creación, aviso de monto mínimo y ocultar sucursal.
- Órdenes de venta · Historial de ventas y compras de cada producto al capturar (Ctrl+H), horario fácil de abrir con teclado y cambio de fecha y hora de entrega desde la orden.
- Logística · Detalle del viaje: encabezado a la mitad de alto y tiempo estimado entre cada punto.
- Plataforma · En celular ya no salen textos en blanco sobre blanco en avisos y enlaces.

#### Versión 0.0.468 · 23 dic

- Contabilidad · Cada pregunta de la pantalla inicial tiene una «i» que explica las opciones.

#### Versión 0.0.467 · 23 dic

- Contabilidad · Módulo Contabilidad: catálogo de cuentas, pólizas y estado de resultados por razón social.
- Cobranza y pagos · El módulo Cobranza / Contabilidad ahora se llama Cobranza y pagos.

#### Versión 0.0.466 · 23 dic

- Logística · Retorno de unidad rediseñado: primero cómo se entregó la orden y, si faltó algo, qué recibió de cada producto, por qué y si se le lleva después o ya no lo quiere.
- Órdenes de venta · La orden muestra cada entrega: qué llevó, qué faltó, por qué y quién recibió. Lo que faltó puede ir en otra entrega de la misma orden (R1) o quitarse del total.

#### Versión 0.0.465 · 23 dic

- POS Caja · Pago mixto: al recibir dólares y pesos el cambio sale bien, sin importar cuál se capture primero. El total se ve siempre arriba mientras cobras.
- POS Caja · Vista previa del ticket: los importes ya no se cortan al siguiente renglón.

#### Versión 0.0.464 · 23 dic

- POS Caja · Tickets: los montos ya no se cortan ni bajan de renglón en impresoras de 42 caracteres, y el ticket de retiro sale solo con el efectivo retirado, la nota y las firmas
- POS Ventas · POS: la vista de lista trae la «i» junto al nombre para abrir la configuración del producto sin agregarlo

#### Versión 0.0.463 · 23 dic

- Logística · Portal del chofer: lista de entregas con fecha y mapa fijos. En cada orden inicia la entrega, marca cada producto completo, parcial o nada con su motivo, y termina con foto o firma. Sin señal, se guarda y se envía sola.
- Logística · Logística puede pasar una orden a otro viaje, o quitarla, aunque la unidad ya vaya en ruta. A los choferes les llega un aviso.
- Logística · Retorno de unidad: al iniciar el retorno se ve lo que debe venir en la unidad, y cada producto muestra el motivo que dio el chofer.

#### Versión 0.0.462 · 23 dic

- POS Ventas · Punto de venta: al buscar salen siempre todos los productos, aunque no tengan inventario; el filtro ahora se llama «Agregar sin inventario» y solo permite agregarlos para cotizar

#### Versión 0.0.461 · 23 dic

- POS Ventas · Punto de venta: el filtro «Sin inventario» ahora también muestra los productos que nunca han tenido inventario en la sucursal, para poder cotizarlos

#### Versión 0.0.460 · 23 dic

- POS Ventas · Punto de venta: los productos con lista de flete, como los Kober, ya se venden aunque no haya existencia, sin encender «Sin inventario». Los demás productos siguen igual.

#### Versión 0.0.459 · 23 dic

- POS Ventas · Punto de venta: los productos con flete, como los Kober, ya salen al buscarlos aunque la sucursal no tenga existencia. Para agregarlos usa Filtros › Sin inventario; se pueden cotizar.

#### Versión 0.0.458 · 23 dic

- Plataforma · IPhone: la barra de arriba toma el color de tu marca y ya no muestra el velo claro sobre la hora (iOS 26 y 27).

#### Versión 0.0.457 · 23 dic

- Plataforma · IPhone: la barra de arriba ya no se ve borrosa en la app instalada (iOS 26 y 27) y el fondo del inicio de sesión ya no muestra divisiones ni franja blanca abajo.

#### Versión 0.0.456 · 22 dic

- Órdenes de venta · Registrar pago: eliges si el cliente paga en pesos o dólares y se convierte con el tipo de cambio del día del pago. El complemento sale con lo que se recibió.
- POS Caja · Cobrar créditos: las órdenes en dólares sin factura también se cobran al tipo de cambio del día.
- POS Ventas · Folios: ventana de Anticipos y Copiar orden más compacta, con un renglón por folio y botones más chicos.

#### Versión 0.0.455 · 22 dic

- POS Caja · Cobrar créditos: si pagan en pesos una factura en dólares, se usa el tipo de cambio del día del pago

#### Versión 0.0.454 · 22 dic

- POS Caja · «Cobrar créditos» es nueva por completo: muestra el crédito usado y disponible del cliente, y cada orden tiene su detalle y su ticket
- Órdenes de venta · El PDF del complemento de pago trae la cantidad en letra, los documentos relacionados con sus saldos y la orden original
- Plataforma · Nuevo cargador de pantalla, más moderno

#### Versión 0.0.453 · 22 dic

- POS Caja · Caja: nuevo botón «Cobrar créditos». Registra un solo pago para varias órdenes a crédito, imprime un recibo con lo abonado y lo que queda de cada una, y timbra un solo complemento de pago para sus facturas.

#### Versión 0.0.452 · 22 dic

- POS Caja · Cierre del corte: el resultado es más claro y ya no vuelve a mostrar el fondo en la cuenta; la diferencia sale en grande.

#### Versión 0.0.451 · 22 dic

- POS Caja · Corte parcial y final: «Ver ventas» abre una ventana aparte con buscador, para cortes con cientos de ventas.

#### Versión 0.0.450 · 22 dic

- POS Caja · Corte parcial y final: botón «Ver ventas» con las ventas, salidas y retiros que suman lo que hay en caja.

#### Versión 0.0.449 · 22 dic

- POS Caja · Corte de caja: regresan los botones de más y menos, con flechas y Tab. Al registrar un parcial o cerrar el día, el ticket se imprime solo con todas las ventas. Un anticipo cuya venta ya se cobró deja de salir como pendiente.

#### Versión 0.0.448 · 22 dic

- POS Caja · Corte parcial y corte del día: ventanas nuevas en horizontal. Cuentas pesos y dólares a la izquierda y ves el resultado a la derecha; Enter pasa al siguiente billete.

#### Versión 0.0.447 · 22 dic

- Productos · Actualización de precio: cada cambio de costo queda como versión (v1, v2…) y la ventana del producto dice qué costo usas, de qué fecha, quién lo puso y la nota de Compras.
- Productos · Actualización de precio: la ventana muestra cuántos precios cambiaron, el precio anterior y el historial. Al cambiar el margen cambia el precio, y al revés.
- Productos · Actualización de precio: las tarjetas de arriba ahora son filtros junto a «Listas».

#### Versión 0.0.446 · 22 dic

- Productos · En Editar producto las pestañas ya no se cortan: siempre se ven todas, incluida Fotos
- POS Caja · Corte de caja: una sola diferencia en pesos sin contar el fondo, y botones para imprimir el corte parcial y el del día
- Productos · Actualización de precio: Costos de compra es una sola lista viva y ya no mueve el borrador; la hoja avisa qué costos cambiaron para traer uno o todos, y cada lista publicada conserva los costos con los que se hizo

#### Versión 0.0.445 · 22 dic

- Productos · Listas de flete: precio por pieza según cuántas piezas se piden; se activan por producto y en el punto de venta el vendedor decide si las cobra

#### Versión 0.0.444 · 22 dic

- Productos · Actualización de precio: nueva vista Costos de compra. Compras captura el último costo de cada producto y entra solo al borrador abierto; la ventana del producto muestra claro el costo por caja, cuántos kilos trae y el costo por kilo

#### Versión 0.0.443 · 22 dic

- Productos · Actualización de precio: captura el costo por caja, docena o saco, con margen por producto en cada lista. El precio se redondea y el kilo sale solo de la caja. También puedes agregar una nota de compras.

#### Versión 0.0.442 · 22 dic

- Productos · Actualización de precio: la ventana para editar un producto es más compacta, muestra todas las listas en una línea cada una y ya no usa scroll.

#### Versión 0.0.441 · 22 dic

- Productos · Actualización de precio: el costo base se captura a mano y sobre él se aplica el margen de cada lista; ya no se usa el promedio de compras.
- Productos · Actualización de precio: la última compra se marca al alza o a la baja contra la compra anterior, con filtros para ver solo esos productos.
- Productos · Actualización de precio: al dar clic en un precio o en el costo base se abre una ventana del producto para editar todas las listas visibles a la vez.

#### Versión 0.0.440 · 21 dic

- POS Ventas · Al buscar cliente en Punto de venta ya aparece también por teléfono, correo o RFC.

#### Versión 0.0.439 · 21 dic

- POS Ventas · Venta directa por sucursal: cada sucursal elige vender sin caja o usar POS Ventas y POS Caja (Configuración → Sucursal → Punto de venta).

#### Versión 0.0.438 · 19 dic

- Logística · Viajes: al generar la carta porte el itinerario ya no se queda vacío (los traspasos seguían en el viaje, solo dejaban de verse).
- POS Ventas · Ticket: vista previa con importes alineados, PDF con encabezado y pie centrados, Observaciones solo con la nota del vendedor y pie «¡GRACIAS POR SU PREFERENCIA!».

#### Versión 0.0.437 · 19 dic

- Configuración · Nuevo en Configuración: Errores del sistema. Cada organización ve las fallas del servidor que le pasaron (cuándo, quién y en qué pantalla) para reportarlas.
- Configuración · Avisos de actualización: ya no salen cambios de funciones que tu organización no tiene.

#### Versión 0.0.436 · 19 dic

- Órdenes de compra · Ya se pueden crear otra vez (fallaban con error del servidor).
- Cotizaciones · Caja puede abrir el detalle de una cotización desde Punto de venta (antes: No se pudo cargar la cotización).

#### Versión 0.0.435 · 19 dic

- POS Ventas · POS: la fila de categorías tiene flechas y se mueve con la rueda del mouse en computadora.
- POS Ventas · Tickets: se quitó el link escrito (queda el QR), los importes ya no se parten en dos líneas (impresión directa, imagen y PDF) y el botón Imprimir se ve bien.

#### Versión 0.0.434 · 19 dic

- POS Ventas · POS: los botones de categoría solo muestran categorías con productos de la sucursal. Menú de Otay cargado (La Góndola).

#### Versión 0.0.433 · 19 dic

- Configuración · Listas de precios por sucursal (submódulo «Listas por sucursal», solo La Góndola): una lista puede ser de una sucursal y en su punto de venta sale primero. Sucursal Otay creada.

#### Versión 0.0.432 · 19 dic

- Cotizaciones · Cotización con anticipo (razón social de anticipos solo en POS): Convertir a venta y Cancelar cotización se bloquean en el detalle; se hacen desde Punto de venta.

#### Versión 0.0.431 · 18 dic

- Configuración · Razones sociales: cada pestaña ordenada en secciones (Impuestos, Inventario, Vigencia, Anticipos)

#### Versión 0.0.430 · 18 dic

- Configuración · Nueva opción por razón social: anticipos solo desde Punto de venta (activa en Maderería)

#### Versión 0.0.429 · 18 dic

- POS Ventas · Caja ya no pide una segunda factura en ventas con anticipo aplicado; la forma de pago del CFDI sale de cómo se cobró

#### Versión 0.0.428 · 18 dic

- Configuración · Un solo ambiente de timbrado Demo/Producción por empresa en Configuración › Razones sociales; se quitaron los botones de cada pantalla (caja, cotizaciones, órdenes, notas de crédito, CEP, carta porte).
- POS Ventas · Caja: casilla «Facturar como público en general» (RFC genérico con el nombre del cliente) en venta y anticipo.
- Logística · Flota: botón Descargar reporte en Excel con los datos de carta porte que faltan por camión.

#### Versión 0.0.427 · 18 dic

- POS Ventas · Avisos claros al cancelar: anticipo sin cobrar ya no pide regresar dinero; cancelar una venta con anticipo avisa que también se cancela el anticipo.

#### Versión 0.0.426 · 18 dic

- POS Ventas · Venta con anticipo: caja cobra exactamente lo de la factura (sin centavo de diferencia) y el ticket muestra el anticipo descontado

#### Versión 0.0.425 · 18 dic

- POS Ventas · Anticipo sin productos: el concepto ya no se carga como producto al continuar; caja y folios muestran el nombre de la persona

#### Versión 0.0.424 · 18 dic

- POS Ventas · Caja cobra y timbra el anticipo a público en general cuando el cliente no tiene datos fiscales
- Configuración · Rastreo GPS: el error largo de la última prueba se recorta a 2 líneas y ya no tapa los botones

#### Versión 0.0.423 · 18 dic

- POS Ventas · Anticipo a público en general desde Cotizar: sin cliente pide el nombre de la persona y timbra a XAXX/616/S01

#### Versión 0.0.422 · 18 dic

- POS Ventas · Anticipos: la venta queda al cliente del anticipo, la factura hereda su uso de CFDI y el anticipo regresado se reenvía desde Folios con el mismo folio

#### Versión 0.0.421 · 18 dic

- POS Ventas · Caja: cancelar un anticipo ya no marca «Cotización no encontrada» cuando el cajero no es el vendedor

#### Versión 0.0.420 · 18 dic

- POS Ventas · Anticipos: al registrar la venta solo se timbra la factura de la mercancía con el anticipo descontado y relacionado; ya no se hace nota de crédito

#### Versión 0.0.419 · 18 dic

- Configuración · Clientes: elegir régimen fiscal (catálogo SAT completo); la constancia lo llena y se usa al timbrar facturas y anticipos

#### Versión 0.0.418 · 18 dic

- POS Ventas · Anticipos a público en general con el nombre de la persona; botón Cancelar en caja y en Folios → Anticipos que cancela facturas, cobro, venta y cotización

#### Versión 0.0.417 · 18 dic

- POS Ventas · Anticipos con productos: al continuar, el carrito carga el cliente de la cotización del anticipo.

#### Versión 0.0.416 · 18 dic

- POS Ventas · Anticipos: la venta que cierra un anticipo se factura al mismo cliente del anticipo y ya no se puede cambiar el cliente; corrige el error de persona física / régimen 601 al continuar.

#### Versión 0.0.415 · 17 dic

- Logística · Rastreo GPS: aviso claro cuando la cuenta de 3D Tracking no tiene acceso API (error 51113)

#### Versión 0.0.414 · 17 dic

- Configuración · Asistente IA: dictado por micrófono y envío por WhatsApp (texto, foto o PDF) a clientes, con opción de capturar y guardar su número
- Logística · Rastreo GPS 3D Tracking: usuarios con espacios y mensaje con el código exacto cuando falla la conexión

#### Versión 0.0.413 · 17 dic

- Logística · Carta porte: km de cada tramo calculados por carretera (Google Maps) y se piden a mano si no se pueden calcular

#### Versión 0.0.412 · 17 dic

- Configuración · Asistente IA: subir una foto a uno o varios productos desde el chat, con lista para marcar y ver la foto actual

#### Versión 0.0.411 · 17 dic

- Logística · Carta porte: PDF completo con logo, ruta con domicilios y km, mercancías, autotransporte, operador, QR y sellos del SAT

#### Versión 0.0.410 · 17 dic

- Logística · Transferencias: los productos se agregan desde una ventana con «Agregar producto»; el modal solo muestra lo agregado

#### Versión 0.0.409 · 17 dic

- POS Ventas · POS: al refrescar se conserva la búsqueda y la vista del catálogo (cuadrícula o lista)

#### Versión 0.0.408 · 17 dic

- POS Ventas · POS: al agregar un precio desde la info del producto, el carrito muestra el nuevo precio al cerrar

#### Versión 0.0.407 · 17 dic

- Logística · Carta porte: ya se descarga el PDF (marcaba error 500)

#### Versión 0.0.406 · 17 dic

- Logística · Carta porte: si el SAT rechaza el domicilio fiscal (CFDI40147), el error dice qué razón social revisar y dónde capturar su código postal fiscal

#### Versión 0.0.405 · 17 dic

- Logística · Viajes: las transferencias muestran si ya se recibieron (fecha, notas y cantidades recibidas); avisos claros si no abre el detalle o falla el PDF de carta porte

#### Versión 0.0.404 · 17 dic

- Logística · Descargas en PDF (carta porte y demás): si cambiaron los permisos, la sesión se renueva sola en lugar de marcar Unauthorized

#### Versión 0.0.403 · 17 dic

- Configuración · Asistente IA: también para roles de administrador como Dirección (Maderería)

#### Versión 0.0.402 · 17 dic

- Configuración · Asistente IA: respuestas con negritas y listas (sin asteriscos) y solo para administradores

#### Versión 0.0.401 · 17 dic

- Logística · Carta porte: el domicilio fiscal del receptor usa el código postal fiscal de la razón social (nuevo campo en Razones sociales); los viajes desde Rosarito ya no se rechazan (CFDI40147)

#### Versión 0.0.400 · 17 dic

- Configuración · Asistente IA central (Maderería y Vexia): chat que consulta ventas, órdenes, clientes, productos y choferes según permisos; prepara alta de chofer desde la licencia y abre Crear orden con IA

#### Versión 0.0.399 · 16 dic

- Productos · Listas de precio: modal más ancho, tabla en columnas (número, lista, razón social, precio, márgenes, estado) y filtro por razón social

#### Versión 0.0.398 · 16 dic

- Productos · Listas de precio por razón social (configurable por empresa; encendido en La Verdulería): al vender solo salen las listas de la razón social de la orden. Nuevo botón Duplicar lista con todos sus precios.

#### Versión 0.0.397 · 16 dic

- Ventas · Órdenes sin stock configurables por empresa (Verdulería encendido): la orden queda Creada y el nuevo proceso en segundo plano «Surtir órdenes en espera» le aparta inventario en orden al llegar (recepción, cancelación de otra orden o cada 10

#### Versión 0.0.396 · 16 dic

- Ventas · Crear orden con IA: nota en cada renglón (pasa al alta) y unidad abreviada a la derecha de la cantidad. Alta de orden: Razón social a la derecha de Moneda.

#### Versión 0.0.395 · 16 dic

- Ventas · Crear orden con IA: cliente y datos de la orden en una sola línea con controles del mismo tamaño, productos con nombre legible y su stock, y la fecha se pone sola si el pedido dice para cuándo.

#### Versión 0.0.394 · 16 dic

- Ventas · Crear orden con IA: datos de la orden en el borrador con las reglas de cada empresa (fecha, hora, razón social, sucursal, ruta…), cliente por su nombre con flechas, chat más chico, fotos en grande y acepta PDF y Excel. Alta de orden: Cantid

#### Versión 0.0.393 · 16 dic

- Ventas · Alta de orden: precio y lista en un solo campo (se llena con la lista y se puede cambiar; dice si es Manual) y la nota como campo chico en el renglón. Crear orden con IA: caja de mensaje rediseñada y buscador de cliente sin doble borde.

#### Versión 0.0.392 · 16 dic

- Ventas · Nueva pestaña «Crear orden con IA» en Órdenes de venta: chat con voz y capturas que arma el pedido, busca cada producto en el catálogo, da opciones cuando hay duda y abre el alta ya llena; aprende por cliente. Al abrir el alta, el calendari

#### Versión 0.0.391 · 16 dic

- Logística · Planificador: cada orden muestra la hora en que se creó (es la que acomoda) y, si el cliente pidió hora, sale abajo en otro color como opcional. Ya se puede reacomodar seguido en la vista del día y los envíos cuyo viaje ya salió muestran un
- Ventas · Alta de orden de venta y cotización: la razón social siempre arranca seleccionada y la hora de entrega dice que es opcional.

#### Versión 0.0.390 · 16 dic

- Cotizaciones · La primera pantalla del alta de orden de venta y cotización quedó en una sola tarjeta, en el orden de captura (fecha, cliente, razón social, sucursal, opciones, notas). Cada empresa sigue decidiendo qué campos ve en Configuración › Órdenes

#### Versión 0.0.389 · 16 dic

- Plataforma · Menú lateral cerrado más angosto (64px) para monitores grandes.

#### Versión 0.0.388 · 16 dic

- Cotizaciones · Alta de orden de venta y cotización con teclado tipo CONTPAQi: Enter pasa al siguiente campo, foco visible, cliente y productos se buscan solos y después de cantidad y precio regresa al buscador. Verdulería y Maderería ya no ven Tipo de ord

#### Versión 0.0.387 · 16 dic

- Empleados · Empleados con solo el rol Empleado ya entran directo a su portal (antes salía 'Tu cuenta no tiene módulos asignados').

#### Versión 0.0.386 · 15 dic

- Logística · Configuración › Inteligencia artificial: cada empresa pone su proveedor y llave de IA. En Agregar chofer, la IA llena nombre y licencia desde la foto.

#### Versión 0.0.385 · 15 dic

- POS Ventas · Folios (venta directa): la tarjeta de cada venta lleva «Ver ticket» y «Copiar a carrito» juntos a la derecha.

#### Versión 0.0.384 · 15 dic

- POS Ventas · Venta directa: la segunda copia del ticket se imprime con un toque al regresar de imprimir (cada una cortada); reimprimir desde Folios saca un solo ticket.

#### Versión 0.0.383 · 15 dic

- POS Ventas · Venta directa: cada uno de los 2 tickets sale cortado, y en Folios cada venta tiene botón para ver y reimprimir su ticket.

#### Versión 0.0.382 · 15 dic

- POS Ventas · Venta directa: botón Cortes junto a Folios. Inicia un corte, las ventas se suman a él y al cerrarlo se imprime un ticket con todas; puede haber varios cortes en el día y los cerrados se pueden reimprimir.
- POS Ventas · Venta directa: Registrar venta imprime siempre 2 tickets.

#### Versión 0.0.381 · 15 dic

- POS Ventas · Venta directa: Folios muestra todas las ventas del día sin buscar; se quitan Cotizaciones y el botón Cotizar.

#### Versión 0.0.380 · 15 dic

- POS Ventas · POS: ya no sale «Ocurrió un error en el POS» por cargas que se cortan al volver de imprimir; si una venta falla, el aviso dice el código.

#### Versión 0.0.379 · 15 dic

- POS Ventas · Tableta: el botón de sesión del POS muestra solo la sucursal; el vendedor sigue en el menú.
- POS Ventas · Tickets: hora de 12 h (am/pm) y, en tableta, el precio de cada producto en un solo renglón. La Góndola: encabezado «La Góndola de Venecia».

#### Versión 0.0.378 · 15 dic

- POS Ventas · La Góndola: IVA 0% en el punto de venta (cobra el precio de lista). Venta directa ya no pide el código de vendedor después de imprimir ni avisa del corte; el menú entra directo a Ventas. Tickets en Android con precios en un solo renglón.

#### Versión 0.0.377 · 15 dic

- POS Ventas · Corrección: la app se quedaba en blanco al abrir después de la actualización.

#### Versión 0.0.376 · 15 dic

- POS Ventas · POS en tableta: el menú de sucursal y vendedor se ve ordenado (etiqueta arriba, valor abajo, botón Cambiar) y vuelve a mostrar la terminal.
- POS Ventas · POS en tableta: se quitó el botón + de las tarjetas; se agrega el producto tocando la tarjeta.
- POS Ventas · Venta directa sin caja (configurable por organización): Registrar venta la cobra en efectivo e imprime el ticket; sin cortes ni caja. También se puede configurar si el POS abre en cuadrícula o en lista. Activado para La Góndola de la Veneci
- POS Ventas · POS: botones de categoría arriba de los productos (configurable por organización), el texto ya no se selecciona y en el carrito se puede deslizar a la izquierda para quitar un producto. La Góndola ya tiene sus bebidas por categoría y se qui

#### Versión 0.0.375 · 15 dic

- Logística · Logística › Choferes: nuevo botón Agregar chofer. Crea al chofer solo con acceso a su portal (sin administrador) y pide licencia y RFC para la carta porte. Los choferes que no tenían rol ya pueden entrar a su portal.
- POS Ventas · Punto de venta en tableta (iPad, Samsung, Android): botones y letra más grandes, carrito más cómodo y la sucursal/vendedor en un solo botón arriba. En computadora se ve igual.
- Cotizaciones · Anticipos ahora es un submódulo que se prende por organización (además de la casilla en cada razón social). Solo Madería lo tiene prendido; a nadie le cambia nada.

#### Versión 0.0.374 · 15 dic

- POS Ventas · Nueva configuración del ticket en Configuración POS › Ticket: se elige qué lleva (nombre, fecha, dirección, productos, pagos, QR, mensaje) por organización, razón social o sucursal, con vista previa. La Góndola de la Venecia queda con ticke
- POS Ventas · Ticket: los nombres largos ya no rompen el ticket (el nombre se acomoda a la izquierda y el precio queda alineado a la derecha) y se puede elegir letra en negrita o alta. En impresoras Star la letra sale más gruesa.

#### Versión 0.0.373 · 15 dic

- POS Ventas · Nueva opción Vender sin inventario: el punto de venta vende sin revisar ni descontar existencias y el menú oculta Almacén. Activada para La Góndola de la Venecia.

#### Versión 0.0.372 · 14 dic

- Empleados · Relojes checadores: ahora cada reloj tiene su zona horaria (Tijuana, Sonora, Centro, etc.) y el cambio de horario de verano se aplica solo. No cambia la zona horaria del resto del sistema.

#### Versión 0.0.371 · 14 dic

- Empleados · Cada empleado ve sus últimas checadas en su ficha y en su portal (fecha, entrada, salida y horas). Las horas de checadas ahora se muestran en formato de 12 horas (a. m. / p. m.).

#### Versión 0.0.370 · 14 dic

- Empleados · Checadas: se corrigió la lista de relojes que no aparecía después de registrar uno, y la ayuda ahora indica configurar el reloj con IP 3.13.89.156 y puerto 80.

#### Versión 0.0.369 · 14 dic

- Configuración · Editar usuario desde la ficha del empleado ya trae nombre, correo y teléfono guardados. POS, Gerente, Sucursales y Es chofer ahora se prenden por empresa; en inmobiliarias no aparecen.

#### Versión 0.0.368 · 14 dic

- Empleados · Número de empleado: ahora solo acepta números sin 0 al inicio (ej. 101), igual que el ID del reloj checador. El horario laboral en Editar usuario se ve más compacto.

#### Versión 0.0.367 · 14 dic

- Empleados · Nueva pestaña Checadas en Empleados: el reloj checador ZKTeco manda las checadas al sistema y se ligan al empleado por su número. Ves entrada, salida y horas por día, y das de alta los relojes.

#### Versión 0.0.366 · 14 dic

- Logística · Carta porte: corrige el error 401 «fecha fuera de rango»; la fecha del CFDI usa la hora de Tijuana.

#### Versión 0.0.365 · 14 dic

- Logística · Carta porte: el año del vehículo se manda como AnioModeloVM (CP 3.1); antes daba XML mal formado

#### Versión 0.0.364 · 14 dic

- Logística · Carta porte: valida placa de 5 a 7 caracteres y muestra el detalle del rechazo del SAT

#### Versión 0.0.363 · 14 dic

- Logística · Carta porte: avisa y evita el error CP184 (C2/C3 sin remolque); «Sin remolque» ya borra el remolque del camión.

#### Versión 0.0.362 · 14 dic

- Logística · Carta porte: corrige el error CP109 al generar; los conceptos del traslado ahora son las mercancías del viaje.

#### Versión 0.0.361 · 13 dic

- POS Ventas · Se quitó el contador «N productos» junto a Filtros

#### Versión 0.0.360 · 13 dic

- POS Ventas · Impresión en Android/iPad con Star PassPRNT: el ticket se manda a la app de Star por Bluetooth, sin QZ Tray

#### Versión 0.0.359 · 13 dic

- POS Ventas · Star TSP100 en Mac: se detecta también con el nombre de CUPS (Star_TSP143IIIBI) para imprimir como imagen

#### Versión 0.0.358 · 13 dic

- POS Ventas · Instalador Mac: cierra QZ por completo, verifica que el certificado quedó copiado y explica el permiso «Gestión de apps» si macOS lo bloquea

#### Versión 0.0.357 · 13 dic

- POS Ventas · Impresoras: instalador para Mac (QZ Tray + certificado de Pólux) en la ventana de impresoras

#### Versión 0.0.356 · 13 dic

- POS Ventas · POS: el vendedor y cajero con código se olvidan al cerrar sesión o cambiar de organización (error «Vendedor no válido para venta POS»)

#### Versión 0.0.355 · 13 dic

- POS Ventas · Impresoras Star TSP100 (TSP143IIIBI/U/LAN): se detectan solas y el ticket sale como imagen; las demás siguen en ESC/POS

#### Versión 0.0.354 · 12 dic

- Cobranza y pagos · Caja del día: la tabla de órdenes muestra la hora del cobro (igual que movimientos) y la hora de la venta abajo si es distinta

#### Versión 0.0.353 · 12 dic

- Cobranza y pagos · Caja del día: Total, Anticipo y Pendiente centrados con su encabezado
- POS Ventas · Detalle del corte: ojito para ver el ticket junto al folio

#### Versión 0.0.352 · 12 dic

- POS Ventas · Detalle del corte: los pesos llevan MXN igual que los dólares llevan USD

#### Versión 0.0.350 · 12 dic

- Cobranza y pagos · Cuentas por pagar: opción Año en el periodo
- Cobranza y pagos · Caja del día: la tabla de órdenes ya no crece al bajar; se llega a Movimientos de caja

#### Versión 0.0.349 · 12 dic

- Cobranza y pagos · Factura público en general: checks, ticket y PDF por orden y paginación; ojo de ticket en tablas con órdenes; paginador compacto en español
- Órdenes de venta · Ojo de ticket junto al folio en el listado y botón Editar notas arreglado

#### Versión 0.0.348 · 12 dic

- Cobranza y pagos · Cuentas por cobrar y por pagar: columnas de montos alineadas y sin subrayado de ayuda

#### Versión 0.0.347 · 12 dic

- POS Ventas · Caja: corte parcial y cierre con contador nuevo (monedas, centavos, total en pesos), tabla pesos/dólares en Caja esperada y cierre, salida de dinero arreglada y botones más claros

#### Versión 0.0.346 · 12 dic

- POS Ventas · Cortes: la vista del corte es más clara (cuenta entró − salidas − parciales = debe haber, saldo por movimiento, abonos al final) y los abonos a crédito ya no suman al corte

#### Versión 0.0.345 · 12 dic

- Inventario · Auditorías: el inventario se refresca al cerrar una auditoría aplicada; el folio sale en la pestaña del lote; se quita el id interno del almacén en el listado

#### Versión 0.0.344 · 12 dic

- Logística · Calendario de viajes: lista del día en columnas (unidad con sucursal y folio, chofer y destino, estatus) con borde de color

#### Versión 0.0.343 · 12 dic

- Inventario · Auditorías: desde un lote se audita solo ese lote; la diferencia neta solo cuenta lotes contados; botón para quitar los lotes sin contar

#### Versión 0.0.342 · 12 dic

- Logística · Viajes: selector de sucursal con «Todas las sucursales» para administradores y usuarios con varias sucursales; cada viaje muestra el código de su sucursal

#### Versión 0.0.341 · 12 dic

- Inventario · Recibir transferencia: si el viaje no ha iniciado, pregunta «¿Iniciar el viaje ahora y recibir?» y lo hace en un paso
- Logística · Iniciar ruta: el aviso de chofer o unidad ya en ruta dice la sucursal y la fecha del otro viaje

#### Versión 0.0.340 · 12 dic

- Inventario · Transferencias: solo se reciben con el viaje en ruta; cancelar un viaje ya no se atora si alguna transferencia ya se recibió

#### Versión 0.0.339 · 11 dic

- Órdenes de venta · Alta de orden de venta: atajos con Ctrl (Ctrl+B buscar cliente, Ctrl+I nuevo cliente, Ctrl+1/Ctrl+2 pestañas); se quitan F2/F4 que en algunas laptops abren funciones de Windows

#### Versión 0.0.338 · 11 dic

- Inventario · Almacén en celular: cada tarima muestra solo folio y cliente, sin unidad ni ruta.

#### Versión 0.0.337 · 11 dic

- Inventario · Almacén y verificador en celular con estilo de app: lista de tarimas, pestañas, tarima en pantalla completa con avance y botón fijo «Listo».
- Plataforma · Celular: «Pólux» a la izquierda y menú a la derecha (abre desde la derecha).

#### Versión 0.0.336 · 11 dic

- Órdenes de venta · Alta de orden de venta: Mesa de control y Requiere envío nacen con el valor de cada razón social (configurable), switches compactos, atajos F2 buscar cliente, F4 nuevo cliente, Alt+1/Alt+2 pestañas; el cliente recién creado queda selecciona
- Clientes · Crear cliente: botón Cargar constancia SAT en Información Fiscal que llena RFC, razón social y domicilio

#### Versión 0.0.335 · 11 dic

- Inventario · Mesa de Control: el verificador indica cuánto falta o sobra (el almacén ve «Agrega/Retira»), sin filtro por unidad; «Subir a la unidad» solo Logística, Mesa de Control lo ve apagado y guarda en resguardo.

#### Versión 0.0.334 · 11 dic

- Proveedores · Proveedores · Cuentas: OC pendientes, a favor y pagado en renglones legibles (sin textos cortados).

#### Versión 0.0.333 · 11 dic

- Inventario · Mesa de Control: vista del verificador para celular con el avance de cada almacén por tarima y botón «Verificar tarima» cuando todos terminan.

#### Versión 0.0.332 · 11 dic

- Proveedores · Proveedores · Cuentas: rediseño por moneda (adeudado, a favor, pagado) y lista de todos los pagos al proveedor con fecha, OC, método, monto y moneda.

#### Versión 0.0.331 · 11 dic

- Inventario · Mesa de Control · Almacén: «N por surtir» junto al nombre del almacén, menos espacio arriba.

#### Versión 0.0.330 · 11 dic

- Inventario · Mesa de Control · Almacén: tocar la tarima la abre en pantalla completa en el celular para trabajar solo esa (iOS y Android).

#### Versión 0.0.329 · 11 dic

- Inventario · Mesa de Control · Almacén: el campo de peso (kg) y el de «Hay» ya no toman el estilo global de formulario en celular.

#### Versión 0.0.328 · 11 dic

- Inventario · Mesa de Control · Almacén en celular: título con el nombre del almacén, día en la misma fila y campo de peso en kg más claro.

#### Versión 0.0.327 · 11 dic

- Inventario · Mesa de Control · Almacén: tarjetas compactas para celular y botón «Falta» por producto (nada o parcial); el verificador ve el faltante que reportó el almacén.

#### Versión 0.0.326 · 11 dic

- Productos · Actualizador de precios: al editar un precio sale un asistente con varios precios sugeridos, un slider para ajustar el precio y una fórmula (C1, C2, promedio, precio anterior o actual + margen y redondeo).

#### Versión 0.0.325 · 11 dic

- POS Ventas · Cortes de caja: el fondo inicial va aparte (no cuenta en el saldo), pesos y dólares con total en pesos al tipo de cambio, cada corte parcial muestra sus órdenes, nueva Salida de dinero (Gasto o Vale con comentario) y en Contabilidad > Caja

#### Versión 0.0.324 · 11 dic

- Órdenes de venta · Órdenes manuales a caja por razón social (Configuración → Órdenes de venta): apagado, las órdenes del administrador no salen en Contabilidad · punto de venta ni ofrecen «Enviar a caja». Verdulería Tijuana apagada; Central encendida.

#### Versión 0.0.323 · 11 dic

- Órdenes de venta · Faltante en Mesa de Control: la orden nueva ya no lleva fecha (la pone Ventas); aviso a Ventas, número en el menú y poner la fecha desde la orden. Solo con Faltantes en otra orden (Verdulería)

#### Versión 0.0.322 · 11 dic

- Órdenes de venta · Faltante al verificar en Mesa de Control: lo que no había pasa a una orden nueva relacionada (Creada) con su fecha de entrega; se aparta sola al recibir mercancía o con «Reservar ahora»; aviso en Órdenes de venta. Interruptor por organizaci

#### Versión 0.0.321 · 10 dic

- Logística · Hora de entrega en la venta y en cada tarjeta del planificador; órdenes sin inventario (Creada) fuera de los envíos con aviso «Sin inventario»; en Viajes, valor de la mercancía por viaje y en el detalle la barra de entregadas.

#### Versión 0.0.320 · 10 dic

- Logística · Planificador: en la vista del día los envíos se acomodan como notas, uno debajo de otro en la columna que quieras, y se guarda el acomodo

#### Versión 0.0.319 · 10 dic

- Logística · Planificador: vuelve el arrastrar en la vista del día a pantalla completa y las tarjetas muestran solo folio y estado a la derecha (sin ruta ni fecha)

#### Versión 0.0.318 · 10 dic

- Logística · Planificador: la vista del día a pantalla completa ahora usa el estilo del sistema, compacta, con folio, estado, F de facturada y abre la orden al tocarla

#### Versión 0.0.317 · 10 dic

- Órdenes de compra · Crear orden de compra: sin almacén (se elige por producto al recibir), razón social y sucursal por defecto, y pestaña Productos como en órdenes de venta
- Logística · Planificador: clic en el día lo abre a pantalla completa con los envíos en columnas (unidad y chofer), flechita para cerrar cada envío, «F» en pedidos facturados con detalle, encabezados con solo unidad y chofer, y sin selección de texto en

#### Versión 0.0.314 · 10 dic

- Órdenes de venta · Corrección: se quitó Sobreventa. Los productos Sobre pedido se separan en otra orden marcada Sobre pedido y Compras las ve en el botón Sobre pedido.
- Órdenes de compra · Recibo de compra ordenado en una fila por producto; en iPad la lista de productos se cierra al elegir y Ver producto abre en otra pestaña.
- Órdenes de compra · Crear orden de compra: la nota de cada producto se abre con el botón + Nota, igual que en orden de venta.

#### Versión 0.0.313 · 10 dic

- Órdenes de compra · Recepción de compras: los productos que se pesan piden los kilos de la báscula y entran al inventario en kilos reales (10 cajas → 187.4 kg).

#### Versión 0.0.312 · 10 dic

- Órdenes de venta · Sobreventa: lo que no hay en inventario se separa en otra orden marcada Sobreventa y Compras recibe aviso con número en el menú y la lista para comprar.
- Órdenes de venta · El total de la orden se ajusta al peso real que entregó el almacén (se cobra y factura lo entregado; se ve lo que pidió).

#### Versión 0.0.311 · 10 dic

- Inventario · Mesa de Control: el almacén captura el peso real de lo que va en kilos, y nuevo paso Verificar tarima que la deja lista o la regresa a frío/seco.

#### Versión 0.0.310 · 9 dic

- POS Ventas · Configurar impresora: íconos centrados con su texto.

#### Versión 0.0.309 · 9 dic

- POS Ventas · Báscula: conexión directa en Chrome (sin QZ Tray) para leer el puerto de la báscula.

#### Versión 0.0.308 · 9 dic

- POS Ventas · Báscula: Detectar automáticamente prueba más formas de pedir el peso (tipo CAS y otras) y muestra el avance.

#### Versión 0.0.307 · 9 dic

- POS Ventas · Báscula: botón Detectar automáticamente que prueba velocidades y tipos de lectura hasta recibir el peso.
- POS Ventas · Báscula: QZ ya entrega los datos tal cual (antes los descartaba si la báscula no manda el carácter de inicio); la Rhino debe leer el peso.

#### Versión 0.0.306 · 9 dic

- POS Ventas · Impresora y báscula: el programa de QZ se carga desde Pólux (no del CDN), con reintentos para PCs lentas y el error real en pantalla.

#### Versión 0.0.305 · 9 dic

- POS Ventas · Báscula: la búsqueda de puertos ya no se queda dando vueltas (límite de 15 s con aviso) y se puede escribir el puerto a mano (COM3).

#### Versión 0.0.304 · 9 dic

- POS Ventas · Configuración › Punto de venta: 'Pesar productos' por organización (prendido en La Verdulería). Producto: 'Se puede pesar'. Órdenes de venta y cotizaciones nunca piden peso.
- Productos · Catálogo: columna Báscula con switch rápido 'Se pesa' y filtro (Se pesan / En kilo sin pesar), solo con Pesar productos prendido. Huevo blanco ya no se pesa.

#### Versión 0.0.303 · 9 dic

- POS Ventas · POS Caja: barra de arriba en una fila y panel de cobro más angosto en monitores de 1024–1440px.
- POS Ventas · POS: báscula conectada con QZ Tray (Rhino BAR-8RS y genéricas). Producto por kilo abre Pesar al agregarlo y las líneas por kilo traen botón Pesar.
- POS Ventas · POS: todo producto por kilo abre Pesar al agregarlo; sin báscula se capturan los kilos a mano.
- POS Ventas · Báscula solo para organizaciones con el submódulo (La Verdulería) y productos marcados 'Se pesa en el punto de venta' (nueva pestaña Punto de venta del producto).

#### Versión 0.0.302 · 9 dic

- Órdenes de venta · Mesa de Control: el almacén Frío/Seco ve solo tarjetas por tarima con lo que va (checklist y Listo); sin filtros ni mapa.

#### Versión 0.0.301 · 9 dic

- Órdenes de venta · Mesa de Control: vista del almacén Frío/Seco rediseñada (tarima destino en grande, checklist y un botón) y Almacenes muestra el prefijo (FRIO/SECO).

#### Versión 0.0.300 · 9 dic

- Órdenes de venta · Planificador: cada envío con su color para separar sus órdenes.

#### Versión 0.0.299 · 9 dic

- Órdenes de venta · Mesa de Control: órdenes en cola compactas y agrupadas por envío (unidad y chofer), filtro por unidad y envío/camión en la tarima del mapa.
- Órdenes de venta · Viajes planeados: al cambiar de día el viaje toma el folio del día nuevo.

#### Versión 0.0.298 · 9 dic

- Plataforma · Logística: Planificador como pestaña a la derecha de Viajes y Rastreo GPS con los mismos márgenes que Viajes.
- Productos · Producto › Precios: 'Usar en márgenes' pasa a la columna de acciones, ya no junto al nombre de la lista.

#### Versión 0.0.297 · 9 dic

- Órdenes de venta · Planificador: el envío con unidad y chofer crea el viaje en Viajes con sus órdenes; columnas de día con ancho ajustable. Una unidad o chofer puede tener varios viajes Creado; solo uno En ruta.
- Productos · Actualización de precio: clic en el producto abre su configuración; las celdas sin precio muestran el precio actual del catálogo.

#### Versión 0.0.296 · 9 dic

- Plataforma · Menú: Almacén agrupa Existencias, Mermas y Mesa de Control; Planificador pasa a Logística.
- Inventario · Logística: Retorno de unidad ya va pegada arriba como Viajes.
- Plataforma · Menú: en Almacén la opción se llama Inventario y se agrega Transferencias.
- Plataforma · Menú: título Pólux más chico y botón de fijar más limpio.
- Plataforma · Menú: Logística muestra solo Viajes, Planificador y Retorno de unidad; el resto va en sus pestañas.

#### Versión 0.0.295 · 9 dic

- Configuración · Razón social: la pestaña Impuestos ahora se llama Configuraciones (impuestos, transferencias y predeterminada).
- Órdenes de venta · El estado Armada ahora es Lista para envío y el filtro sigue el flujo (Creada, Reservada, En selección, Lista para envío, En camino, Cancelada). Cancelar un viaje suelta sus órdenes.
- Plataforma · Menú lateral reorganizado en grupos que se expanden (Ventas, Compras, Punto de venta, Inventario, Almacén, Logística, Catálogo, Contabilidad, Reportes) con buscador Ctrl K.
- Órdenes de venta · Pestaña Pagos y diálogo Registrar pago rediseñados: mosaicos de saldo, pagos en tarjetas, método con íconos y botón Saldo completo.
- Inventario · Logística: Viajes abre en calendario e Instrucciones explica cada pestaña y los estados de la orden.
- Productos · Producto: el aviso de SKU bloqueado ahora es un ícono con tooltip; clic para ver la explicación y duplicar.

#### Versión 0.0.294 · 8 dic

- Productos · Producto: General en tarjetas, Sobre pedido con su propia sección y atributos en su propia pestaña con explicación.
- Órdenes de venta · Logística: el folio de la venta en un viaje abre la orden encima, sin salir del viaje.

#### Versión 0.0.293 · 8 dic

- Inventario · Inventario abre con la razón social predeterminada (respetando las sucursales asignadas a cada empleado) y los lotes demo ahora tienen código corto como VTI-TIJ-SECO-00001.
- Órdenes de venta · Detalle de orden: la pestaña Lotes va después de Productos y el código de lote tiene su propia columna.
- Configuración · Proveedores: el botón Cargar constancia SAT ya no se aplasta; razón social predeterminada configurable.
- Inventario · Logística: mapa del viaje más limpio con pines chicos y camión encima; globo de la entrega con contacto del cliente y acceso a su ficha.

#### Versión 0.0.292 · 8 dic

- Inventario · Logística: al importar de 3D Tracking se pueden enlazar los camiones existentes por nombre o placa para ver su ubicación en tiempo real; la lista de Rastreo GPS ya no corta la fila ni los tips de los botones.

#### Versión 0.0.291 · 8 dic

- Inventario · Logística: Flota tiene botón Importar de 3D Tracking que da de alta las unidades del GPS; los viajes ahora tienen folio legible como NOV926-LUN-1.

#### Versión 0.0.290 · 8 dic

- Inventario · Mesa de Control: las posiciones se acomodan arrastrándolas en la vista previa; ya no se piden fila, columna ni orden.

#### Versión 0.0.289 · 8 dic

- Inventario · Mesa de Control: Configurar posiciones con header nuevo, botón Nueva posición junto a la sucursal y modal para crear y editar.

#### Versión 0.0.288 · 8 dic

- Órdenes de venta · Nuevo flujo Creada → Reservada → En Selección → Armada; Entregadas queda en 0 hasta entregar y se quitó Faltantes del detalle.
- Inventario · El lote tiene pestaña Retenido con las órdenes que apartan cantidad (físico, retenido y disponible); Mesa de Control muestra a cada almacén la lista para palomear por tarima.

#### Versión 0.0.287 · 8 dic

- Productos · Sobre pedido ahora es un interruptor compacto debajo de Categoría y Subcategoría.

#### Versión 0.0.286 · 8 dic

- Productos · La pestaña Tamaños ahora es un submódulo; solo aparece en organizaciones que venden por tamaño (Madereria).

#### Versión 0.0.285 · 8 dic

- Productos · Sobre pedido ahora es un módulo que se prende por organización (solo Verdulería por ahora); en las demás no aparece la casilla, la etiqueta ni los avisos.
- Productos · La pestaña Fotos se rediseñó (arrastrar y soltar, ver/cambiar foto y recomendaciones).
- Plataforma · Submódulos: una función puede ser hija de un módulo (ej. Sobre pedido dentro de Productos) y se prende por organización sin crear permisos nuevos.

#### Versión 0.0.284 · 8 dic

- Productos · El SKU se bloquea si el producto ya tiene movimientos (con opción Duplicar con otro SKU); se corrigió el alta, edición y borrado de unidades de medida; nueva pestaña Análisis con margen objetivo vs costo promedio y precio recomen
- Órdenes de venta · Cotizaciones, órdenes de venta y compras: notas por producto también en cotizaciones (pasan a la orden) y clonar abre el formulario con todo editable (cliente/proveedor, razón social, productos).
- Inventario · Recepción de compras con merma por lote y motivo de faltante; pestaña Recepciones en la orden de compra; nuevo módulo Mermas con seguimiento al proveedor y reporte por producto.
- Inventario · Logística: portal del chofer (Mis entregas) con evidencia, módulo Retorno de unidad para aprobar entregas, regresar mercancía y liberar el camión; avance de entregas por ruta y por sucursal.
- Clientes · Sección Consumo estimado por producto (promedio semanal/mensual, frecuencia y próximo pedido) con permiso nuevo de reporte.
- Productos · El campo Clave SAT se ve como input normal y muestra «clave: descripción»; al editarlo queda solo la clave para buscar.

#### Versión 0.0.283 · 8 dic

- Productos · Actualización de precio: en el engrane Listas ya se cambia nombre y margen de cada lista y se agregan listas (existentes o nuevas) al borrador.
- Productos · Casilla Sobre pedido, descripción en factura y buscador/validación de clave SAT con el catálogo oficial del SAT.
- Órdenes de venta · Cotizaciones y órdenes de venta: si la lista del cliente no tiene precio se toma la siguiente lista (Precio de L3); los productos Sobre pedido se marcan y avisan a Compras, con la lista en Órdenes de Compra.

#### Versión 0.0.282 · 7 dic

- POS Ventas · Impresoras: corrige error 'sendData is not a function' en PCs lentas; el instalador encuentra QZ Tray en cualquier carpeta

#### Versión 0.0.281 · 7 dic

- POS Ventas · Impresoras: pestaña 'Cómo instalar' con la guía completa de QZ Tray, certificado y aviso Allow

#### Versión 0.0.280 · 7 dic

- POS Ventas · Impresoras: enlace 'Instalar QZ Tray y certificado' dentro del diálogo, para el aviso de permiso o Allow gris

#### Versión 0.0.279 · 7 dic

- POS Ventas · Menú: botón fijo 'Configurar impresora' que abre el selector de impresoras (o la guía para instalar QZ), sin cambiar de color

#### Versión 0.0.278 · 7 dic

- POS Ventas · Si falla imprimir el ticket (QZ cerrado o impresora cambiada), se abre la ventana de Impresoras para elegirla y se reintenta.

#### Versión 0.0.277 · 7 dic

- Plataforma · Correo único en todo el sistema. Si alguien tiene acceso a varias organizaciones, al entrar elige a cuál.

#### Versión 0.0.276 · 7 dic

- Plataforma · Nueva organización Inmobiliaria Demo, copia de Divino con usuarios y proyectos renombrados; dashboard, reservaciones y menú también aplican a ella y muestran 'Arboleda'.
- Contratos · Plano de lotes: manzana con lotes por estado; al tocar un lote se editan vértices, medidas por lado, colindancias y rumbos, con vista 3D. Incluye un Lote de prueba.

#### Versión 0.0.275 · 6 dic

- Productos · Listas de precio con número automático (L1, L2, L3…). Si cambias el número, las demás se recorren. En Actualización de precio salen como L1, L2… y el nombre aparece al pasar el mouse o al tocar en iPad.

#### Versión 0.0.274 · 6 dic

- Productos · Actualización de precio: en escritorio, la hoja usa la paginación de tablas (rango, por página y páginas). En celular y iPad se queda la de tarjetas.

#### Versión 0.0.273 · 6 dic

- Productos · Actualización de precio: hoja más compacta, con una columna por lista para que quepan hasta 7 listas. Editor de precio sin crecer y hover en toda la hoja.

#### Versión 0.0.272 · 6 dic

- Productos · Actualización de precio ahora trabaja por versiones semanales con todas las listas: borrador, publicar, costo vigente/C1/C2, engrane para ver o modificar listas, descarga PDF/Excel y envío por correo a clientes. Incluye guía «Cómo funciona»
- Clientes · Ficha de cliente en celular: header compacto en una sola fila (regresar, nombre, estado y editar) con chips chicos de Llamar, WhatsApp y Correo.

#### Versión 0.0.271 · 5 dic

- Órdenes de venta · El buscador encuentra la orden por el UUID de su factura (directa, anticipo de cotización o global)

#### Versión 0.0.270 · 5 dic

- Cotizaciones · La búsqueda de productos incluye los que no tienen stock (antes solo con existencia) y se pueden agregar

#### Versión 0.0.269 · 5 dic

- Órdenes de venta · Crear orden/cotización: el buscador de clientes busca en el servidor (antes solo los primeros 100) y coincide por palabras

#### Versión 0.0.268 · 5 dic

- Órdenes de venta · Crear orden/cotización en móvil: tarjeta compacta (cantidad, precio e importe en una fila; detalles plegables) y pie con número de productos y total grande

#### Versión 0.0.267 · 5 dic

- Órdenes de venta · Crear OV: pestañas Datos y Productos; la lista de productos sale hasta que empiezas a escribir

#### Versión 0.0.266 · 5 dic

- Órdenes de venta · Crear OV: la nota de cada renglón se abre con un botón + Nota en lugar de estar siempre visible

#### Versión 0.0.265 · 4 dic

- POS Caja · Código de caja en celular: tarjeta compacta arriba en lugar de pantalla completa, código grande tipo PIN
- POS Caja · POS Caja en celular: filtros de Por cobrar acomodados (tipo a lo ancho, vendedor y actualizar abajo)
- Logística · Viajes en celular: filtros compactos y calendario que abre la semana del día tocado para ver todos sus viajes

#### Versión 0.0.264 · 4 dic

- Logística · Mesa de Control por envío (Verdulería): envíos planeados en el Planificador, iniciar armado por orden, subir a la unidad o guardar en resguardo, almacenes frío/seco, posiciones de resguardo, configuración en Ajustes y actualización en tiemp
- Logística · Planificador por sucursal: semana y envíos planeados filtrados por la sucursal elegida; un envío solo acepta órdenes de su sucursal

#### Versión 0.0.263 · 4 dic

- POS Caja · Instalador de impresora para Windows: un solo archivo instala QZ Tray y el certificado de Pólux, para que QZ deje recordar Allow y no vuelva a preguntar.

#### Versión 0.0.262 · 4 dic

- POS Caja · La ventana de Impresoras de caja ya sale centrada
- POS Caja · Ventana de impresoras rediseñada: lista grande con buscador, asignar Ticket/Factura por fila, etiquetas térmica/virtual, impresión de prueba y pasos de soporte si QZ no responde.

#### Versión 0.0.261 · 4 dic

- Inventario · Reporte de requerimiento por razón social: eliges la empresa, el proveedor es opcional (todos por defecto) y los filtros quedan compactos en una línea

#### Versión 0.0.257 · 4 dic

- Inventario · Reporte de requerimiento: ya se puede elegir el proveedor y la vista se rediseñó para ver rápido cuánto comprar (tengo, vendí, necesito, compro)

#### Versión 0.0.250 · 3 dic

- POS Ventas · El menú avisa si falta instalar la impresora de tickets (QZ Tray) y la descarga desde Pólux; en caja, los anticipos también tienen el ojo para ver la cotización.

#### Versión 0.0.249 · 3 dic

- Configuración · Usuarios queda igual que Clientes: header pegado a los bordes y filtros compactos.

#### Versión 0.0.248 · 3 dic

- Configuración · Usuarios tiene el header nuevo: flecha a Configuración, título con subtítulo y botón Nuevo usuario.

#### Versión 0.0.247 · 3 dic

- POS Ventas · En el punto de venta, con un cliente ya elegido aparece Editar para corregir su RFC o datos fiscales sin buscarlo otra vez.
- Cobranza y pagos · Cuentas por cobrar solo muestra clientes con crédito; las ventas de contado pendientes en caja ya no salen ahí.
- Cobranza y pagos · Caja y cuentas con diseño nuevo: pestañas arriba, filtros compactos, números más chicos y tabla o tarjetas en todas las secciones.

#### Versión 0.0.243 · 3 dic

- Plataforma · En iPhone con la app instalada la barra verde de arriba ya no se desplaza con la página, y el paginador en celular es más simple: dos botones iguales y la página al centro.

#### Versión 0.0.242 · 3 dic

- Configuración · El historial de versiones muestra una sola entrada por actualización: ya no se intercalan versiones del servidor sin cambios.

#### Versión 0.0.238 · 2 dic

- Inventario · Aviso cuando el precio del producto está en otra unidad que el lote (por eso no hay margen).
- Órdenes de compra · Pestaña Lotes de la orden de compra más clara y adaptada a iPad y celular.

#### Versión 0.0.236 · 2 dic

- Logística · Logística sin menú lateral: secciones como pestañas arriba.
- Logística · En el mapa del viaje, la transferencia muestra una tarjeta con sus productos y destino.
- Inventario · La barra de avance de la transferencia llega completa al recibirse.

#### Versión 0.0.260 · 2 dic

- Clientes · Detalle de cliente en celular tipo app: barra superior, editar como ícono y botones Llamar, WhatsApp y Correo.
- WhatsApp · Se corrigió el error al enviar recibos por WhatsApp.
- POS Caja · Al imprimir sin impresora configurada, la caja la elige sola si hay una o abre el selector, en vez de solo mostrar el aviso

#### Versión 0.0.259 · 2 dic

- POS Ventas · En la lista del POS se agrega el producto tocando la tarjeta, sin botón.
- POS Caja · Cajeros y vendedores de terminal ya ven el botón para instalar la impresora (QZ Tray) en el menú

#### Versión 0.0.258 · 2 dic

- Plataforma · El inicio de sesión en celular ya no brinca ni se traba al tocar el correo.
- Órdenes de venta · Encabezado del detalle de orden de venta más limpio en celular y botón Agregar compacto.
- Plataforma · IPhone con iOS 26 (app instalada): la pantalla ya llega hasta abajo, sin la franja gris

#### Versión 0.0.256 · 2 dic

- WhatsApp · El recibo por WhatsApp llega con imagen, saludo al cliente y la razón social, y después el PDF.
- Contratos · Métricas de contratos: lista completa con scroll y totales siempre visibles; el envío de recibo por correo ya no parpadea.
- Plataforma · IPhone con la app instalada: las vistas y el menú ya llegan hasta abajo, sin la franja gris

#### Versión 0.0.255 · 2 dic

- Contratos · Los contratos nuevos inician en dólares y toman la moneda del lote.
- POS Ventas · Anticipo por el total ya no se rechaza: el total de la cotización calcula el IVA sobre la base de cada línea (antes se desviaba centavos con cantidades grandes)

#### Versión 0.0.254 · 2 dic

- WhatsApp · Recibos de pago y de enganche por WhatsApp desde el contrato, si hay conexión activa.
- WhatsApp · Configuración de WhatsApp renovada: estado de la conexión, código QR más claro y últimos mensajes.
- Contratos · La vista previa del recibo se ve completa al enviarlo por correo.
- POS Ventas · Si el anticipo no cuadra con el total de la cotización, el aviso muestra los dos montos.

#### Versión 0.0.253 · 2 dic

- POS Caja · Caja en celular: barra deslizable, tickets en tarjetas y panel para cobrar lateral.
- Configuración · Razones sociales y sucursales rediseñadas, con sello y timbrado en su propia pestaña.
- Configuración · Configuración renovada: menú principal, envío de correo, tipo de cambio, metas y versiones.
- Órdenes de venta · Crear orden de venta, cotización u orden de compra en una sola pantalla; en celular, productos en tarjetas.
- Clientes · Crear cliente y crear o editar lead con el formulario nuevo; en celular a pantalla completa.
- POS Ventas · El folio que tienes abierto en el carrito ya no se pierde al salir de la vista, recargar o actualizar, y caja vuelve a abrir la venta que estabas cobrando.

#### Versión 0.0.252 · 2 dic

- Plataforma · La app instalada vuelve a ocupar toda la pantalla y los modales no quedan debajo del reloj.
- POS Ventas · Cotizar con anticipo en el punto de venta ya no falla con el almacén de otra sucursal: valida contra la sucursal elegida en el POS.
- POS Ventas · La ventana de la impresora explica con un dibujo qué hacer con el aviso de QZ Tray: marcar Recordar y dar clic en Permitir, una sola vez.

#### Versión 0.0.251 · 2 dic

- Plataforma · Tarjetas iguales en todas las listas en celular y letra nueva más legible, con negritas más ligeras.
- Plataforma · La app ya no hace zoom al tocar campos ni con pellizco (los PDF sí). En Android se puede instalar desde el menú.
- POS Ventas · POS en celular: carrito como panel lateral desde la barra de arriba, lista por defecto y sin botón de pantalla completa.
- Clientes · Detalle de cliente en celular: la información de arriba en tarjetas que se deslizan.
- POS Ventas · En Ventas en caja, el detalle de una venta tiene el botón Volver a la lista y la ventana siempre se puede cerrar.
- Clientes · En Editar cliente, la razón social ya solo está en Información fiscal (antes salía repetida).
- POS Ventas · Al continuar un folio en el punto de venta, el carrito muestra el cliente real de ese documento; Editar ya abre al mismo cliente que se ve.
- POS Ventas · Un anticipo con productos que aún no se cobra ya se puede regresar a ventas: se cancela su venta y se libera la mercancía; al reenviarlo a caja se vuelve a crear la venta.
- POS Ventas · La impresión de tickets va firmada por Pólux: QZ Tray deja marcar Recordar + Permitir una sola vez por computadora y ya no pregunta en cada ticket.

#### Versión 0.0.246 · 2 dic

- Plataforma · El menú no cambia de tamaño al abrirse y en celular ocupa menos espacio.
- Plataforma · Las tablas anchas tienen su propio scroll: la barra horizontal siempre se ve abajo.
- Contratos · Contratos, lotes y clientes se usan mejor en celular: encabezado ordenado y tarjetas más compactas.
- Órdenes de venta · El detalle de órdenes de venta, compra y cotizaciones funciona en celular: Resumen primero y productos en tarjetas.
- POS Ventas · Carrito del POS más claro: cliente en una fila, IVA dentro del total y total más visible.
- POS Ventas · La venta por medida ahora se llama por tamaño: pestaña Tamaños en el producto y "elige el tamaño" en el punto de venta.
- POS Ventas · En caja, el panel de cobro tiene el botón Detalle (ojito) para ver la orden completa sin salir del cobro.
- Logística · Nuevo viaje: cada transferencia muestra quién la creó y cuándo, cuántos productos y cuáles, y cuánto tiempo lleva esperando; van de la más antigua a la más nueva y se pueden seleccionar todas.
- Logística · La configuración de Rastreo GPS tiene el diseño nuevo: encabezado, resumen de la cuenta en uso y su última prueba, tabla o tarjetas.
- POS Ventas · Los anticipos que ya se cobraron (su venta está pagada) ya no aparecen en la lista de Anticipos del punto de venta.

#### Versión 0.0.245 · 2 dic

- Inventario · Inventario, Existencia, Transferencias y Auditorías con la estructura nueva: filtros compactos, avisos arriba y tablas más claras.
- Inventario · Detalle del lote más claro: disponible arriba, detalles en una lista y movimientos resumidos.
- Contratos · Detalle de contrato reorganizado: números neutros, formulario compacto y pagos más legibles.
- POS Ventas · Productos por medida: en el producto se habilitan sus medidas (pestaña Medidas) y en el punto de venta se elige la medida y piezas; se cobra precio por unidad × medida y el carrito agrupa las medidas del producto.

#### Versión 0.0.244 · 2 dic

- Productos · Catálogo de productos con la estructura nueva: lista, ficha del producto, unidades, listas de precio y categorías.
- Ventas · Reporte de ventas y comisiones, y reporte de clientes, con la estructura nueva y totales por vendedor.
- Configuración · Detalle de usuario rediseñado con pestañas y sucursales con buscador; en celular abre a pantalla completa.
- POS Ventas · El código de vendedor se pide directo sobre el catálogo, sin pantalla ni ventana aparte.
- Plataforma · "Limpiar filtros" es un botón de ícono con tooltip en todas las vistas.
- Órdenes de compra · En celular las tarjetas de órdenes de compra muestran el proveedor.
- Plataforma · En iPhone con la app instalada ya no se corta lo de abajo: el paginador y las últimas tarjetas quedan arriba de la barra de inicio.

#### Versión 0.0.241 · 1 dic

- Contratos · En Editar, contrato, montos y fiscal llevan cabecera gris. El lote va en filas. Eliminar queda en contorno y la barra de acciones pegada al fondo.
- Contratos · La lista de contratos va de lado a lado. La búsqueda, los stats y el paginador quedan más bajos, y la flecha de la fila en gris claro.
- Contratos · En Pagos cada cuota marca su color. Inicio y fin quedan pegados arriba. Imprimir y Exportar se ocultan y el botón de arriba abre el estado de cuenta.

#### Versión 0.0.240 · 1 dic

- Contratos · En el detalle la ruta va en una barra blanca pegada arriba. La flecha atrás no lleva color. Eliminar y guardar quedan fijos abajo en todas las pestañas.
- Plataforma · En celular el aviso de nueva versión ocupa todo el ancho y llega hasta abajo.
- Inventario · Inventario en celular ya no se sale de lado: header, avisos y stats acomodados.
- Plataforma · En iPhone con la app instalada ya no queda una franja gris abajo.
- Plataforma · Paginador en celular más claro: página al centro y botones con flecha.

#### Versión 0.0.239 · 1 dic

- Contratos · Métricas de contratos muestra el mes, lo cobrado, el atraso y la tabla con estado y totales.
- Contratos · La cabecera de contratos es una barra blanca. Crear contrato queda a la misma altura que Exportar.
- Contratos · En el detalle la ruta queda fuera y la tarjeta blanca es solo el encabezado. El formulario y el lote van abajo.
- Inventario · Productos con varias medidas dicen "N medidas" y al expandir lotes la lista sube para verlos.

#### Versión 0.0.237 · 1 dic

- Contratos · En Estado de cuenta la descarga del PDF y eliminar el contrato quedan en dos paneles.
- Contratos · La lista principal muestra avance de pago, siguiente pago y estado en una sola tabla. El detalle no cambia.
- Contratos · El detalle del contrato muestra la ruta, Imprimir, Exportar y el resumen plano de las fotos. Pagos, enganche y HOA dejan conteo y monto.
- Plataforma · En iPad y celular los PDF (tickets, órdenes, recibos) se ven ajustados a la pantalla, con zoom.
- POS Ventas · En celular la barra del catálogo ya no se aprieta: la sucursal pasó a Filtros.

#### Versión 0.0.235 · 1 dic

- Órdenes de venta · La cola muestra el mismo número 1, 2, 3 del día en el planificador.
- CRM · El modal de actividad del lead tiene padding en el título, los campos y el botón.
- CRM · El modal de actualizar lead tiene padding y el grupo ocupa el ancho completo.
- CRM · En el detalle del lead se puede crear un cliente nuevo o ligarlo a uno existente.
- Contratos · En el contrato el origen sale del lead: se busca en una lista y, si el lead no tiene cliente, se relaciona el del contrato.
- Clientes · En la ficha del cliente, crédito, ruta y ventas piden permiso y Divino no los tiene; ahí se ve el resumen de contratos.
- CRM · Las tarjetas del CRM quedan en el mismo panel que el resumen de clientes.
- Contratos · Las tarjetas del listado de contratos quedan en el mismo panel que el resumen de clientes.
- Contratos · La franja azul de filtros activos del listado queda más baja.
- Contratos · En el detalle las tarjetas del contrato, pagos, enganche y HOA quedan en el mismo panel que el resumen de clientes.
- Empleados · En empleados se quita el puesto y las iniciales, los días quedan en un panel y el reloj del horario es más chico.
- Contratos · En el detalle del contrato la pantalla chica apila el resumen y muestra cada pago como ficha.
- Plataforma · En los listados la barra para mover la tabla a la derecha queda visible, sin bajar hasta el final.
- Contratos · En la pestaña Editar del contrato el lote, los montos y lo fiscal quedan en paneles, con las mismas acciones.
- Contratos · En la pestaña Pagos el calendario y los totales quedan en el mismo panel, sin quitar acciones.
- Contratos · En la pestaña Enganche los abonos y los totales quedan en el mismo panel, sin quitar acciones.
- Contratos · En la pestaña HOA el calendario y los totales quedan en el mismo panel, sin quitar acciones.
- Logística · Detalle de viaje rediseñado: resumen claro, itinerario en línea de tiempo y botones de estado.
- Logística · Flota y Choferes tienen nuevo diseño: números arriba, tabla más clara, acciones con íconos y tarjetas en iPad y celular.
- Logística · Rastreo GPS rediseñado: números por estado, búsqueda y lista de unidades junto al mapa, también en iPad y celular.
- Logística · Rutas e Instrucciones de Logística tienen un diseño nuevo, más claro y cómodo en iPad y celular.

#### Versión 0.0.234 · 1 dic

- Órdenes de venta · En la cola el total va en la tarjeta y Siguiente libre queda chico. En el armado, Frío y Seco van separados y sin la franja de faltantes.
- Clientes · Rediseñamos en la ficha del cliente los productos más comprados y los sugeridos: ahora son más compactos y muestran monto, compras y última compra.
- Plataforma · El aviso de nueva versión es más compacto: cambios por módulo con panel de detalle.
- Plataforma · En iPad y celular los modales ya no tapan la hora ni la barra de estado.
- Logística · El calendario de Logística abre en vista Mes y el detalle de viaje sale centrado.

#### Versión 0.0.233 · 1 dic

- Órdenes de venta · En órdenes en cola cada orden es una tarjeta: cliente aparte y los botones al pie.
- Contratos · Contratos ya no carga dos veces al abrir la lista.
- Plataforma · En iPad el menú ya no tapa el usuario ni el botón de salir.
- Contratos · En pagos, enganche y HOA cada acción tiene su propio ícono y nombre; revertir, cancelar y eliminar piden confirmación.
- Logística · Logística en una sola vista: lista y calendario (semana/mes), menú más angosto en iPad y fecha del nuevo viaje sin encimarse
- Plataforma · La primera tarjeta de indicadores ya no tiene la barra de color pegada al menú.
- Contratos · Los contratos se clasifican en Pago de contado, Contado en parcialidades y Financiamiento en todo el sistema.
- Configuración · Nuevo módulo Notificaciones: recordatorios de pago vencidos por WhatsApp y correo, programables o manuales.
- Contratos · Botón para enviar recordatorio de pago en cuotas vencidas.

#### Versión 0.0.232 · 1 dic

- Órdenes de venta · El panel de órdenes en cola separa el título y la lista del borde.
- Plataforma · El aviso de actualización vuelve a mostrar los cambios por módulo y en celular sale como hoja inferior a todo lo ancho.
- Configuración · Versiones: las actualizaciones recientes ya tienen su detalle por módulo.
- Plataforma · En la app instalada ya no aparece la franja verde abajo.
- Contratos · Los modales de contratos (pagos, enganche, HOA, documentos y detalle) tienen el mismo formato que Crear cliente.
- Órdenes de venta · Los modales de órdenes de venta y cotizaciones (pago, notas, factura, cancelación, productos) tienen el formato nuevo.
- Configuración · Los modales de configuración, proveedores, usuarios y roles tienen el formato nuevo.
- Logística · Los modales de logística (viajes, paradas, ubicaciones) tienen el formato nuevo.
- POS Ventas · Los diálogos de corte parcial y código de vendedor del POS tienen el formato nuevo.
- Cobranza y pagos · Los modales de contabilidad (cobranza, cortes, cuentas por cobrar y por pagar, visor de factura) tienen el formato nuevo.
- Inventario · Exportar inventario y recibir transferencia tienen el formato nuevo.
- WhatsApp · El mensaje del recibo por WhatsApp ya no lleva la firma con la razón social (va en la imagen y el PDF).
- Contratos · Los recibos se descargan y envían con un nombre claro: contrato, pago o enganche con su número y el cliente.
- Clientes · Los modales de clientes, leads, lotes, grupos y reservaciones tienen el formato nuevo (incluido Actualizar lote).
- Plataforma · En el login desde celular el correo ya no empieza con mayúscula.
- Plataforma · En iPad y tablets con la app instalada, la barra de la hora y la batería ya no tapa la app (vertical y horizontal).
- Plataforma · En iPad y tablets el menú tiene una flecha para abrirlo; abierto se puede fijar con el pin y se cierra al tocar fuera o al navegar.
- Clientes · Clientes ya no carga dos veces al abrir la lista ni las actividades en la ficha.
- Plataforma · Todas las notificaciones (éxito, error, avisos) salen abajo al centro con un estilo nuevo, y muestran el mensaje claro del servidor cuando lo hay.

#### Versión 0.0.231 · 1 dic

- Órdenes de venta · La mesa de control es por día: órdenes en cola, tarimas azul amarillo o verde, y abajo las armadas. Lo que no se armó de un día anterior suelta la tarima.

### Noviembre 2026

#### Versión 0.0.230 · 30 nov

- Órdenes de venta · En Mesa de Control el armado de la tarima abre un modal al centro, partido en Frío y Seco, con el paso y los números de surtido arriba.
- Órdenes de venta · En Mesa de Control solo entra Creada PEPS. El mapa lleva el título dentro de las tarimas y la búsqueda queda a la derecha.

#### Versión 0.0.229 · 30 nov

- Órdenes de venta · En Mesa de Control las tarimas se ven a color completo. El aviso de no editar queda en el estatus de la orden.
- Órdenes de venta · En Mesa de Control el botón Hoy queda chico, del mismo alto que la fecha.

#### Versión 0.0.228 · 30 nov

- Órdenes de venta · En Mesa de Control la sucursal se elige sola, las tarimas ocupan el ancho y Seleccionadas abre la cola del día. La orden queda Creada, Creada PEPS, En selección, Lista para envío o En camión.

#### Versión 0.0.227 · 30 nov

- Logística · En la tarjeta del viaje ya no sale el id; se ve cuántas entregas lleva y la ruta.
- Logística · Al mover una orden a la semana siguiente se elige el día en el calendario de esa semana.

#### Versión 0.0.226 · 30 nov

- Logística · En el planificador Sin acomodar y los días tienen el mismo ancho.

#### Versión 0.0.224 · 29 nov

- Logística · En el planificador la columna Sin acomodar queda más angosta que los días.
- Logística · En el planificador la tarjeta muestra el nombre de la ruta, sin la ciudad.
- Órdenes de venta · En el detalle de la orden, una pantalla de 1920 lo abre al 95% y un monitor más grande no lo pasa de ese tamaño.
- Órdenes de venta · En el detalle de la orden la tabla de productos llega al botón Agregar producto, y el modal de ruta usa el mismo diálogo.

#### Versión 0.0.222 · 29 nov

- Logística · En el planificador la tarjeta muestra el folio de la orden y la ruta, y el clic abre cliente, detalle o mover a la semana siguiente.

#### Versión 0.0.221 · 29 nov

- Logística · En logística el catálogo de rutas separa el alta, la lista y los clientes de cada ruta.
- Logística · En el planificador el número de orden de la tarjeta va en una bolita, separado del nombre.

#### Versión 0.0.220 · 29 nov

- Logística · En logística las rutas se listan y se asignan al cliente, y las órdenes de envío entran al planificador en su fecha de entrega.

#### Versión 0.0.219 · 29 nov

- Inventario · La migración de transferencias copia los permisos de inventario sin duplicarlos.
- Logística · El planificador muestra la semana en una sola franja, sin huecos entre los días.
- Inventario · En transferencias el folio ya no va subrayado, varios productos se resumen con lista al pasar el cursor, la ruta es sucursal a sucursal con la razón social corta, el estado usa badge y la fecha es Ago 23 26.

#### Versión 0.0.218 · 29 nov

- Logística · El planificador semanal acomoda las órdenes de envío por día y orden de armado, y queda prendido en Verdulería.

#### Versión 0.0.217 · 27 nov

- Logística · Choferes, flota, calendario y viajes filtran por sucursal: entra la principal y el viaje se ve si esa sucursal es origen o destino.
- Logística · En choferes se ve si están en una ruta o disponibles, con el folio del viaje.

#### Versión 0.0.216 · 27 nov

- Cotizaciones · En el detalle, el anticipo muestra el monto y los pasos en una línea vertical, no en cuatro cuadros.
- Cotizaciones · En el detalle, los botones del lateral quedan pegados al fondo y el conteo de la pestaña activa va en azul.
- Cotizaciones · En cotizaciones el vendedor se muestra sin el código.

#### Versión 0.0.215 · 27 nov

- Órdenes de venta · En el detalle de la orden, el bloque de totales ya no muestra el texto de la moneda.
- Logística · En flota se quitaron remolque, número de serie y año; carta porte se ve como CP y la sucursal muestra su nombre con el prefijo de la razón social.
- Órdenes de venta · En el detalle de la orden, el bloque de fechas ya no lleva título y las filas quedan más compactas.
- Órdenes de venta · En pantallas anchas el detalle de la orden deja de crecer y la tabla de productos se queda en un ancho fijo para seguir las filas.

#### Versión 0.0.214 · 27 nov

- Órdenes de venta · En el detalle, vendedor y comisionado muestran solo el nombre y el cambio es un icono de lápiz junto al nombre.

#### Versión 0.0.213 · 27 nov

- Órdenes de compra · En el detalle, moneda y estado van en una sola franja y la ventana ocupa casi toda la pantalla. Razón social y sucursal quedan en dos líneas sin título; creado por, proveedor y almacén conservan el suyo.
- Cotizaciones · En el detalle, moneda y estado van en una sola franja y la ventana ocupa casi toda la pantalla. Razón social y sucursal quedan en dos líneas sin título; cliente conserva el suyo.
- Configuración · En roles, cada permiso muestra la descripción en negrita y el código abajo.

#### Versión 0.0.212 · 27 nov

- Órdenes de venta · En el detalle, razón social, sucursal, folio y envío quedan en dos líneas, más bajas y sin título. Cliente conserva el título y el nombre.

#### Versión 0.0.211 · 27 nov

- Configuración · En roles, el editor muestra cuántos módulos tiene el rol y permite ver solo asignados o sin asignar, y contraer o mostrar todo.

#### Versión 0.0.210 · 27 nov

- Órdenes de venta · En el detalle los estados del encabezado van en una sola franja y se quitó Mostrador. La ventana ocupa casi toda la pantalla y el encabezado de productos queda como el de mostrador.
- Configuración · En usuarios, el rol muestra cuántos módulos tiene y su lista, con acceso a editar el rol si hay permiso, y la búsqueda queda en la URL.

#### Versión 0.0.209 · 27 nov

- Órdenes de venta · En el detalle, la factura, el complemento, el ticket y los documentos se abren en el visor. En Documentos quedó el ojo para ver y el botón para descargar.
- Cotizaciones · El PDF de la cotización, el del anticipo y los documentos se abren en el visor. En documentos quedó el ojo y la descarga.
- Órdenes de compra · En documentos de la orden de compra el ojo abre el PDF en el visor y se conserva la descarga.
- POS Ventas · La cotización, la orden, el anticipo, la factura y el ticket se abren en el visor del sistema.
- Clientes · La factura y el ticket, desde el cliente, se abren en el visor.
- Contratos · El estado de cuenta y los recibos se abren en el visor.
- Logística · El PDF de la carta porte se abre en el visor.
- Inventario · El PDF de la transferencia se abre en el visor.
- Plataforma · El formato de reservación y el resumen de la suscripción se abren en el visor.
- Logística · En el viaje, la transferencia muestra sucursal, almacén y dirección, y se puede ubicar en el mapa.

#### Versión 0.0.208 · 27 nov

- Cobranza y pagos · En Caja y cuentas el PDF de la factura se abre en un modal grande, sin salir de la página.
- Cobranza y pagos · En Ventas cobradas la columna Total se llama Cobrado, ya no está Pendiente, y bajo el folio sale el COT si la orden vino de una cotización.

#### Versión 0.0.207 · 26 nov

- POS Ventas · En POS Caja se cambia quién cobra con su código, de caja o de ventas. El cobro, el anticipo, el abono y el corte parcial quedan a nombre de esa persona.

#### Versión 0.0.206 · 26 nov

- Órdenes de venta · El detalle de la orden respondía 500 porque a los camiones les faltaba la sucursal por defecto. Esa columna ya está en la base.

#### Versión 0.0.205 · 26 nov

- Cobranza y pagos · En Caja del día cada orden tiene el ojo del ticket de compra y el botón PDF de la factura, con tooltip de lo que abre cada uno.
- Plataforma · Los títulos de los listados bajan a 18 px para quedar a la altura de los botones.
- Clientes · En Clientes el título queda a 18 px, a la altura de Descargar Excel y Crear.
- Inventario · En inventario, transferencias y existencia el título queda a 18 px, a la altura de los botones.
- Productos · En Productos el título queda a 18 px, a la altura de los botones.
- CRM · En CRM el título queda a 18 px, a la altura de los botones.
- Cobranza y pagos · En Caja y cuentas y Flujo de deuda el título queda a 18 px.
- Proveedores · En Proveedores el título queda a 18 px, a la altura de los botones.
- Logística · En logística el título queda a 18 px, a la altura de los botones.
- Empleados · En Empleados el título queda a 18 px, a la altura de los botones.
- Órdenes de venta · En crear o editar una orden de venta el título queda a 18 px.
- Órdenes de compra · En el formulario y el detalle de compra el título queda a 18 px.
- Configuración · En las pantallas de configuración el título queda a 18 px, a la altura de los botones.
- WhatsApp · En WhatsApp el título queda a 18 px, a la altura de los botones.
- Plataforma · El botón de crear deja el borde oscuro y queda del mismo alto que Descargar Excel.
- Órdenes de venta · En órdenes de venta, Crear usa el mismo icono y alto que Descargar Excel.
- Órdenes de compra · En órdenes de compra, Crear usa el mismo icono y alto que Descargar Excel.
- Cotizaciones · En cotizaciones, Crear usa el mismo icono y alto que el resto de acciones.
- Clientes · En clientes, Crear Cliente usa el mismo icono y alto que Descargar Excel.
- Productos · En productos, el botón de alta usa el mismo icono y alto que Descargar catálogo.
- Cobranza y pagos · En Caja del día, Ventas cobradas y Cuentas por cobrar cada orden abre el ticket y el PDF de la factura con el mismo tooltip. Las cartas de Cuentas por cobrar, Cuentas por pagar y Caja del día usan el resumen de órdenes de venta.
- Órdenes de venta · Si el detalle de la orden no carga, el modal muestra el motivo, Reintentar y la X para cerrar.

#### Versión 0.0.204 · 26 nov

- CRM · En el listado del CRM el nombre del cliente se corta al final si no cabe, sin partirse en dos líneas.
- Plataforma · El botón principal quedó en índigo sobrio, con un degradado muy leve y el mismo alto que el secundario.
- Inventario · En inventario los accesos de Existencia, Transferencias y Auditorías quedaron al mismo alto y estilo que Descargar Excel.

#### Versión 0.0.203 · 26 nov

- Plataforma · Los botones de acción quedaron en 32 px de alto, con texto de 12 px.
- CRM · En el CRM se quitó el subtítulo de seguimiento de todos los usuarios.

#### Versión 0.0.202 · 26 nov

- POS Ventas · En Caja, el panel de cobro entra deslizándose desde la derecha.
- POS Ventas · Al abrir Ventas o Caja el menú de la izquierda se cierra solo y se puede volver a abrir.
- POS Ventas · Se quitó estilo sin uso del cobro para que el build no pase de 60 kB.

#### Versión 0.0.201 · 26 nov

- POS Ventas · En Falta y Cambio cada monto lleva un badge chico de MXN o USD.
- POS Ventas · En el cobro, Para envío quedó chico en el encabezado, junto a cerrar.
- POS Ventas · En efectivo, las cartas de pesos y dólares quedan del mismo alto y el título más chico.
- POS Ventas · Sin crédito quedó como botón dentro de la fila del cliente, y el modal abre encima del panel de cobro.
- Clientes · Desde Caja, Sin crédito abre el crédito del cliente encima del panel de cobro.
- POS Ventas · En Ventas, C1 C2 y C3 quedaron en la misma pastilla, el icono del carrito en un círculo, y se quitó toca para el ticket.

#### Versión 0.0.200 · 26 nov

- POS Ventas · En efectivo, los billetes van en una barra segmentada del mismo ancho.

#### Versión 0.0.199 · 26 nov

- POS Ventas · En caja el listado y el cobro volvieron a verse dentro de su panel.
- POS Ventas · En caja las cartas de Por cobrar y de Órdenes cobradas quedan del mismo alto.
- POS Ventas · En caja, al elegir una venta el cobro abre en un panel lateral y el listado queda difuminado detrás.
- POS Ventas · En el panel de cobro el vendedor queda chico, debajo del folio.
- POS Ventas · En el cobro el cliente queda en una fila con Editar y Cambiar, y Generar factura se prende hasta elegir Demo o Producción.
- POS Ventas · En el cobro, Demo y Producción quedan dentro de la caja de Generar factura.
- POS Ventas · En el cobro, Marcar para envío queda pegado al total, sin el margen de más.
- POS Ventas · En Generar factura ya no sale el texto que pedía elegir Demo o Producción.
- POS Ventas · En el cobro la fila del cliente queda más baja, sin el texto Cliente seleccionado, y Editar y Cambiar son más chicos.
- POS Ventas · En Generar factura ya no salen los textos de timbrado ni de factura de prueba.
- POS Ventas · En el cobro, si el cliente no tiene crédito, la fila muestra Sin crédito y abre Editar en esa pestaña.
- Clientes · Editar cliente tiene la pestaña Crédito para dar de alta el crédito por razón social.
- POS Ventas · En Por cobrar los filtros quedan a la derecha del buscador, del mismo alto y en índigo.
- POS Ventas · En Por cobrar el select de vendedor mide lo mismo que Todos, Solo anticipos y Solo ventas.
- POS Ventas · En Por cobrar las acciones de la carta son iconos iguales: regresar, ver detalle y marcar envío.
- POS Ventas · En Por cobrar el nombre del icono sale pegado al botón, no en otra carta.
- POS Ventas · En el cobro, Sin crédito abre solo el alta de crédito y ya no abre también Editar o Cambiar.
- POS Ventas · En Por cobrar el listado ya no muestra la barra horizontal de abajo.
- POS Ventas · En el panel de cobro ya no está Regresar a ventas. Sigue en el icono de la carta.
- POS Ventas · En Por cobrar se quitó la barra del título y Actualizar quedó a la derecha de Vendedor.
- POS Ventas · En el cobro, falta y cambio van en su propia carta y se quitó el título Método de pago.

#### Versión 0.0.198 · 26 nov

- POS Ventas · En caja el buscador queda en su caja y las órdenes y el cobro van en cartas sueltas sobre el fondo.

#### Versión 0.0.197 · 25 nov

- POS Ventas · En Órdenes cobradas cada carta tiene Ticket y Factura, abre el mismo diálogo de impresión y todas quedan del mismo tamaño.
- POS Ventas · En caja el icono de búsqueda queda dentro del campo, separado del borde.

#### Versión 0.0.196 · 25 nov

- POS Ventas · En caja el efectivo en ambas monedas queda lado a lado. Al cobrar el ticket siempre está, y si hay factura se ve junto al PDF a casi toda la pantalla.

#### Versión 0.0.194 · 25 nov

- POS Ventas · En POS Caja el anticipo se cobra en el corte, con carta distinta a la venta, y el timbrado abre en demo. Quien ve POS puede regresarlo a ventas. El cliente sigue en el carrito y el buscador se mueve con las flechas.
- Cotizaciones · La cotización de anticipo entra a caja para cobrarse, aunque ya tenga la venta de los productos.
- POS Ventas · En caja el folio va en una barra con anticipo y saldo a favor, el cobro queda más compacto con fecha legible y los recibos se filtran por anticipo, venta y vendedor.
- Logística · Los camiones guardan sucursal por defecto y el listado prefiltra las del usuario sin bloquear otras. Los envíos de transferencia muestran sucursal origen y destino.
- Inventario · Transferencias quedó como módulo del menú principal, con listado compacto y PDF que encabeza sucursal origen hacia sucursal destino.

#### Versión 0.0.193 · 25 nov

- Órdenes de compra · En el PDF de la orden, el SKU sale chico debajo del producto y arriba de la unidad.
- POS Ventas · En Folios se ve si el anticipo ya tiene venta. Al continuar, el carrito conserva el precio y la ficha queda en una línea con el PDF.
- Cotizaciones · Folios de anticipo indica el folio de la venta cuando la cotización ya se convirtió.

#### Versión 0.0.191 · 25 nov

- POS Ventas · En POS Caja lo que llega o se regresa de Ventas aparece solo, lo nuevo queda arriba y el panel de cobro solo sale al elegir una orden.
- POS Ventas · En pago mixto se pueden registrar varias transferencias, cada una con monto y referencia propia, y los datos del ordenante se capturan una sola vez.
- POS Ventas · En Folios se abren primero las cotizaciones con anticipo y el detalle queda arriba del carrito. En caja, la orden abierta usa todo el ancho.

#### Versión 0.0.188 · 25 nov

- POS Ventas · En POS Ventas Tickets ya no se abre solo. La hora de En caja usa el reloj de Tijuana.
- POS Ventas · En Ventas, En caja abre con Información en la misma carta y ahí está Regresar a ventas.
- POS Ventas · En Cotizar el monto del anticipo es un solo campo, el cliente y los productos van en una linea y la cabecera queda a la mitad.
- POS Ventas · En Folios se busca por folio, cliente, empresa, RFC o telefono. Las pagadas quedan ocultas hasta Mostrar, y Con anticipo filtra ventas y cotizaciones.

#### Versión 0.0.187 · 25 nov

- Cotizaciones · En Cotizar se timbra el anticipo: sin productos queda la cotizacion, con productos abre la venta y aparta lo que hay. En Tickets se elige el carrito, se agregan productos y caja cobra solo si falta.
- POS Ventas · En el catálogo, sucursal, Filtros y el cambio de vista quedan al mismo alto chico.
- Plataforma · El build de producción acepta el estilo de toma de pedido hasta 60 kB.

#### Versión 0.0.186 · 25 nov

- Cotizaciones · El anticipo cobrado aparece en Tickets de ventas: se agregan los productos y al registrar se crea la orden. Demo o Producción se elige al pedirlo.
- POS Ventas · En pantallas chicas la barra de Ventas usa textos más chicos y las cartas del catálogo se achican para que quepan más productos.
- POS Ventas · En el catálogo, bodega y sin inventario quedan en el botón Filtros para que la búsqueda no se corte.

#### Versión 0.0.184 · 25 nov

- Cotizaciones · Al cotizar con factura de anticipo se elige Demo o Producción, y caja timbra con ese ambiente.

#### Versión 0.0.183 · 25 nov

- Cotizaciones · El anticipo en punto de venta pregunta sin productos o con productos, con el mismo estilo de los otros diálogos.

#### Versión 0.0.182 · 25 nov

- Inventario · En Inventario, el ! al final del buscador deja solo el código exacto, igual que en POS.

#### Versión 0.0.181 · 25 nov

- Órdenes de venta · La facturación de órdenes resuelve la dependencia circular con turnos de punto de venta para que el API arranque.
- Cotizaciones · El anticipo se pide por wizard en punto de venta y en la cotización, y al regresar se genera la venta con la factura ligada.

#### Versión 0.0.180 · 25 nov

- POS Ventas · En Folios, Cotizaciones lista todas las de la sucursal y la razón social, de cualquier vendedor.

#### Versión 0.0.179 · 25 nov

- POS Ventas · En Folios las cartas muestran empresa y persona, y ventas y cotizaciones van en filtros separados.
- Cobranza y pagos · En el menú y en la vista, Cobranza pasa a Caja y cuentas. La pestaña Cobros pasa a Ventas cobradas.
- Cobranza y pagos · En factura a público en general la columna Cliente ya no repite la sucursal del filtro.
- Cobranza y pagos · En factura a público en general la moneda de cada orden queda en una columna a la izquierda del total.
- Inventario · El precio, el costo y el margen de inventario solo se ven con el permiso Ver margen. En la maderería quedó en el rol Dirección.
- POS Ventas · En Folios, las cotizaciones salen de la sucursal y la razón social, no solo las del usuario de la sesión.
- Cotizaciones · La búsqueda del listado también coincide con el nombre de la empresa.
- Cotizaciones · El listado guarda búsqueda, filtros y página en la URL.
- Órdenes de compra · La columna de costo de la orden, el costo de sus lotes y la columna del Excel quedan ocultos sin el permiso Ver margen.
- Productos · El tab de costos de proveedor queda oculto sin el permiso Ver margen.
- Inventario · El costo real del lote también queda oculto sin el permiso Ver margen.

#### Versión 0.0.178 · 24 nov

- POS Ventas · En Ventas, cambiar de carrito ya no arrastra ni borra los productos del otro.

#### Versión 0.0.177 · 24 nov

- POS Ventas · En Folios el copiar queda en un ícono junto al folio, sin meter Copiado en la fila.
- POS Ventas · En Folios, copiar a carrito pregunta C1, C2 o C3 y la fila se abre con los productos.
- POS Ventas · En la barra, al pasar el cursor por el corte la terminal sale abajo como submenú, sin mover el resto.

#### Versión 0.0.176 · 24 nov

- POS Ventas · En Ventas, Folios lleva cotizaciones y ventas a tres carritos con el precio vigente. En Caja, el abono queda en la orden y en el corte abierto.

#### Versión 0.0.175 · 24 nov

- POS Ventas · En POS, la barra muestra Corte abierto y el nombre de la terminal sale al pasar el cursor.

#### Versión 0.0.174 · 24 nov

- POS Ventas · En el modal de imprimir, el campo de copias queda compacto y el ícono del botón queda alineado.
- Clientes · El listado de clientes abre con la razón y sucursal del vendedor; se puede ver todas y configurarlo en Configuración.

#### Versión 0.0.172 · 24 nov

- POS Ventas · En la barra del POS el clic en el cuadrito de sucursal o vendedor abre el cambio, sin el texto Cambiar.

#### Versión 0.0.171 · 24 nov

- Plataforma · Se quitaron del API público las rutas de administración de organizaciones y de módulos. Las de cada empresa siguen registradas.

#### Versión 0.0.170 · 24 nov

- Inventario · En Por sucursal se quitó el texto de que cada unidad va en su renglón.
- Inventario · En inventario por sucursal el buscador toma el texto que ya estaba en la búsqueda de arriba.
- Inventario · En Por sucursal los nombres de sucursal y los números quedaron más chicos para ver más renglones sin bajar tanto.
- Inventario · En Por sucursal se arrastran las sucursales para ordenar la ficha, y el filtro queda a la altura de Todas y Ninguna.
- Inventario · En Por lotes y Totalizado el buscador muestra una X para borrar el texto.
- Plataforma · En el celular el logo queda centrado en la barra superior, ya no flota junto al menú.
- POS Ventas · En el buscador del POS, ! al final busca el código exacto. 1x12! ya no trae L21X120.

#### Versión 0.0.167 · 24 nov

- POS Ventas · En ventas el carrito queda un poco más angosto. El descuento global solo se muestra si hay uno aplicado, y el descuento en precio usa una pastilla con el porcentaje.
- Productos · En el catálogo, las pestañas del producto (Precios, UOMs y las demás) vuelven a cambiar al hacer clic.
- Inventario · En inventario por sucursal el buscador ya no lleva lupa, para que el texto no se monte sobre el ícono.
- Inventario · En inventario por sucursal la ficha agrupa las unidades de cada sucursal y ya no muestra tres guiones cuando hay varias unidades.

#### Versión 0.0.165 · 24 nov

- Configuración · En el modal de razón social el botón dice Cerrar.
- POS Ventas · En ventas la tercera vista es la tabla de todas las sucursales, con la misma búsqueda y ordenada por cantidad.
- Órdenes de venta · En el resumen, la barra de Abiertas y Entregadas queda a la misma altura que las demás y los montos van debajo.
- Órdenes de venta · En el listado, si la sucursal ya está elegida arriba, no se repite la columna. En la gráfica el mes sale Nov.
- Clientes · En la gráfica de compras el mes sale con inicial mayúscula: Nov.
- POS Ventas · El carrito de POS Ventas es más ancho y el ícono de descuento de cada línea queda alineado con la cantidad.
- Cobranza y pagos · En Cobranza, Caja del día y Cobros explican cada pestaña al pasar el cursor, y los filtros quedan alineados en todas las vistas.
- Órdenes de compra · En el listado, la carta de deuda y las demás muestran el monto en pesos y en dólares, cada moneda en su renglón.
- Órdenes de venta · En el listado móvil el encabezado, la búsqueda y los filtros quedan como en clientes, y cada orden se ve en una tarjeta con total, pago y factura.
- Cotizaciones · En el listado móvil el encabezado, los filtros y cada cotización quedan en tarjetas como las de clientes.
- Órdenes de compra · En el listado móvil el encabezado, los filtros y cada orden de compra quedan en tarjetas como las de clientes.
- Inventario · En Inventario, Por sucursal muestra la existencia y el costo de un producto, y el engrane guarda qué sucursales se ven.
- Inventario · En Totalizado, un clic en la fila abre la configuración del producto o expande los lotes.
- Plataforma · El tope de estilos de una pantalla en el build de producción pasa de 50 kB a 56 kB.

#### Versión 0.0.161 · 23 nov

- POS Ventas · En el POS, la barra y el filtro cerrado muestran solo el nombre de la sucursal. La lista y el modal siguen con la ciudad.
- Órdenes de venta · La card de abiertas y entregadas muestra cada lado con su conteo y su monto, sin recortar el dinero.
- aplicación · La fecha corta del cobro POS muestra el mes con mayúscula: Nov 20 26.
- POS Ventas · En ventas, Existencias abre la búsqueda y muestra cantidades por sucursal, sin costos.
- Inventario · La consulta de existencias del POS devuelve solo cantidades por sucursal.
- aplicación y servidor · Un cobro mixto de POS ahora guarda un pago por cada tarjeta o medio, con su referencia, y se separaron los 93 que estaban totalizados.

#### Versión 0.0.160 · 23 nov

- POS Ventas · En el carrito de POS Ventas el botón % abre 5%, 3% y otro porcentaje en un panel flotante, para que la carta no crezca.
- Configuración · Con el menú abierto el logo ya no se recorta: queda arriba completo y la lista se desplaza debajo.
- POS Caja · En POS Caja, al terminar de cobrar se abre un modal para imprimir el ticket (2 copias) y, si se facturó, el PDF; al cerrarlo el contador de Órdenes cobradas sube animado.
- Configuración · Versiones carga de 8 en 8 y cada nota dice el módulo y qué se cambió. El deploy publica esas notas.
- Órdenes de venta · La card Creadas pasó a Abiertas contra entregadas, sin canceladas, con la barra en dos colores y el monto de cada lado.
- Cotizaciones · El cobro de anticipo en punto de venta devuelve el id de la factura timbrada.
- Órdenes de venta · El build de órdenes de venta vuelve a pasar: la barra de Abiertas conserva los tonos índigo y verde.

#### Versión 0.0.157 · 23 nov

- Órdenes de venta · Se quitó la card Surtidas y Órdenes, Creadas, Pagadas y Pendientes ahora suman todo el filtro, no solo la página.
- Órdenes de venta · Las bolitas para cambiar de vista quedaron a la izquierda del botón de recargar.
- Órdenes de venta · En el detalle de la orden, el cobro POS agrupa cada pago y la fecha queda corta, sin hora (ago 3 26).
- POS Ventas · Regresar a ventas, cargar ticket y descartar orden confirman con el diálogo de la app para no salir de pantalla completa.

#### Versión 0.0.156 · 23 nov

- Configuración · El logo del menú ya no se reescala al abrir y cerrar la barra: queda a tamaño fijo y el menú solo anima el ancho.
- POS Ventas · El descuento de precio en el carrito de POS quedó en un ícono y una fila del mismo alto que la cantidad.

#### Versión 0.0.155 · 23 nov

- Clientes · En Información Fiscal del cliente, una i junto a Cargar constancia SAT explica que el PDF se lee y se llenan solos RFC, razón social y domicilio.
- Configuración · En el listado la razón del menú se marca como Template, y POS Ventas y POS Caja pueden guardar cada una el color de su barra.
- POS Ventas · El modal de Ventas en caja quedó más grande, con cartas apaisadas y los productos en tabla con scroll; En caja, Tickets y Regresar a ventas quedaron en un tamaño intermedio.
- POS Ventas · Las cartas de Ventas en caja quedaron del mismo ancho y alto; la que se abre sigue ocupando todo el modal.
- aplicación · El build fallaba porque el CSS de POS Ventas pasaba 48 kB; el tope de error quedó en 50 kB.

#### Versión 0.0.153 · 23 nov

- Configuración · El logo del menú abierto quedó un poco más chico: hasta 92 px de alto, sin el cuadro blanco.
- Configuración · En Logo y color se puede poner una máscara de color al logo del menú: el dibujo queda de un solo color y el blanco se vuelve transparente.

#### Versión 0.0.150 · 23 nov

- Inventario · La búsqueda y los filtros quedan en la URL al recargar, y al guardar precio o costo desde un lote se recarga esa página.
- Empleados · Expediente de empleado más compacto: botones chicos y la incapacidad deja de ser un banner grande.
- Clientes · En editar cliente el RFC pasa a mayúsculas al escribir, y el modal de nueva dirección ya no se corta por la derecha.
- Configuración · En la razón social, junto al logo del sistema, se eligen los tres colores del degradado del menú; se guardan en la base y el navegador los aplica al entrar, incluido el fondo del celular.
- Configuración · El logo del menú queda más grande, sin el cuadro blanco, y si el PNG trae fondo blanco pegado al borde se recorta para asentarse en la barra.
- Órdenes de venta · Órdenes de venta y de compra usan la franja de resumen de clientes, con el mismo alto y skeleton, en web y móvil. En ventas, las bolitas de la gráfica quedan a la derecha de la búsqueda.
- Cotizaciones · Cotizaciones usa la misma franja de resumen que clientes, con el mismo alto y skeleton, en web y móvil.

#### Versión 0.0.149 · 23 nov

- Cobranza y pagos · Cobranza: la pestaña, la búsqueda y los filtros quedan en la URL al recargar, y cada vista tiene un botón de actualizar junto al periodo.

#### Versión 0.0.148 · 23 nov

- POS Ventas · Las tarjetas de Ventas en caja quedaron en filas compactas para ver varios folios a la vez.
- Cobranza y pagos · Cobranza POS: se quitó el ticket promedio de las tarjetas de forma de pago; quedan ventas y monto.
- POS Caja · Si Ventas regresa un folio que caja está cobrando, se le quita al momento y sale una ventana con el folio y el vendedor que lo regresó.

#### Versión 0.0.147 · 23 nov

- POS Ventas · Descuento porcentual al precio en el carrito (5%, 3% u otro), se guarda en la orden y solo se ve con el permiso Aplicar descuento al precio del módulo POS.

#### Versión 0.0.146 · 23 nov

- POS Caja · Ventas en caja se abre en un modal al centro: cada folio es una tarjeta con cliente, productos, totales y se puede desplegar para regresarla a ventas.
- aplicación · En el POS, Esc limpia la búsqueda y un segundo Esc sale de pantalla completa.
- aplicación y servidor · En POS Ventas se quitaron las franjas de tickets regresados y de corte; el aviso queda en la barra superior, en Tickets y Corte.
- servidor · El deploy del backend fallaba porque subtotal iba duplicado en las ventas y anticipos de caja. Se dejó una sola vez y el build ya pasa.

#### Versión 0.0.143 · 23 nov

- POS Caja · Los atajos del POS ya no usan teclas F: Ctrl+I abre el cliente, Ctrl+M las ventas en caja y Ctrl+Q el abono pendiente. F5 vuelve a recargar el navegador.

#### Versión 0.0.142 · 23 nov

- Clientes · En el POS, al buscar se marca el primer producto: las flechas lo mueven y Enter agrega ese. F1 abre el cliente. La lista tiene columnas y el precio ya no parece un botón.
- Productos · En el POS, el producto marcado de la búsqueda se pinta en violeta y los iconos de tarjetas y lista quedan centrados, con el activo resaltado.

#### Versión 0.0.141 · 23 nov

- Inventario · El ícono de margen en inventario totalizado muestra el origen con el tooltip del sistema al pasar el mouse.
- Configuración · El menú cerrado ya no dibuja dos líneas por sección y la P del logo no queda cortada.
- Inventario · Se puede marcar una lista de precios como predeterminada de márgenes. Inventario y el margen del producto usan ese precio; si no hay, siguen con la lista activa más antigua. Ventas no cambian.
- Cotizaciones · PDF del proceso de factura de anticipo para la madereria: desde la cotizacion en POS, el cobro en caja y la aplicacion al entregar la madera.
- POS Caja · El PDF de anticipo de la maderería ahora explica que la diferencia se cobra en POS Caja, sobre la orden, después de convertir.
- Productos · El PDF de factura de anticipo de la maderería quedó en lenguaje de usuario: habla de productos, no de líneas ni de solo madera.
- servidor · El PDF de anticipo ahora trae los clics de caja para cobrar la diferencia: Por cobrar, Ya pagado y Confirmar cobro.
- POS Ventas · Atajos F1 cliente y tecleo de producto, F5 para regresar lo que está en caja (si caja la tiene abierta se le quita y le avisa), título POS con ayuda, vista tarjetas o lista guardada, y consulta de otra sucursal sin vender. POS C
- Productos · Se corrigió el build: el margen del producto volvía a usar el mapa de precios tipado, así que price y price_list_name compilan.

#### Versión 0.0.139 · 20 nov

- Inventario · En inventario totalizado la cantidad de lotes abre el detalle, el origen del margen queda en un ícono al pasar el mouse y los tabs quedan pegados a la línea.
- Inventario · En los lotes de inventario totalizado la fecha queda corta, 18/08/2026, y más chica.
- Inventario · La fecha del lote en inventario totalizado queda humana y corta: Ago 18 26, en 11px.

#### Versión 0.0.138 · 20 nov

- Inventario · En inventario totalizado el nombre, la sucursal, la razón social, la unidad y la pastilla de margen quedan más chicos.

#### Versión 0.0.137 · 20 nov

- servidor · El recibo de pago ya no llama proyecto al nombre del lote: solo dice manzana y número de lote, sin el código.

#### Versión 0.0.136 · 20 nov

- aplicación · El modal de Contado vs financiado en el dashboard ya tiene margen, tarjetas con fondo y la lista dentro de un recuadro.
- Inventario · En inventario totalizado la unidad queda pegada a la derecha de la cantidad, y precio y costo pasan a columnas propias para que el margen no estire la fila.
- Órdenes de compra · En inventario totalizado los encabezados y los montos quedan con el mismo estilo del listado de órdenes de compra.

#### Versión 0.0.134 · 19 nov

- aplicación · Métricas: cada filtro de la lista explica al pasar el cursor qué incluye, y el texto de meses anteriores ya se lee completo.

#### Versión 0.0.132 · 19 nov

- aplicación · Métricas del mes: los conteos abren la lista filtrada y numerada. Se explica qué es una cuota y se quitó la cartera activa.
- Contratos · Listado de contratos: el alta dice Crear, Métricas es un texto junto al título y el título ya no va tan grande.

#### Versión 0.0.129 · 19 nov

- Contratos · Métricas de contratos: el monto del mes baja de tamaño y las tarjetas se acomodan al ancho disponible.

#### Versión 0.0.127 · 19 nov

- Contratos · Métricas de contratos: el ingreso del mes ya no falla por la collation, y el listado solo tiene el enlace Métricas, sin repetir Contratos.

#### Versión 0.0.125 · 19 nov

- servidor · Se configuró el punto de venta de verdulería en la sucursal TIJ-1: terminal de ventas, terminal de caja y vendedor de prueba con código 1001, con el rol de madería.
- POS Caja · Rutas de reparto por organización, apagadas hasta activarlas. La orden hereda la ruta del cliente, pide fecha tentativa solo si requiere envío, y lo mismo aplica en el alta admin, POS Ventas y POS Caja.
- aplicación y servidor · En la configuración del alta de órdenes, el valor por defecto de la fecha solo ofrecía Hoy y se cortaba si había un día fijo. Quedó la opción Fecha fija y se muestra el día guardado.
- Contratos · Etiqueta Contado o Financiado (E+F o F). Los que no tienen pagos de contrato quedan de contado, sin mensualidad. El alta va por pasos y, en contado, no pide enganche ni calendario; los abonos siguen en Enganche.
- Contratos · Dashboard Divino: Contado vs financiado usa el tipo de venta y al clic abre los contratos del periodo.
- Contratos · Pantalla de métricas por mes. Muestra lo que deberían entrar las mensualidades, lo ya cobrado, lo que falta y, aparte, los atrasos de meses anteriores.
- Contratos · Build de contratos: el saldo de contado se deshabilita con el tipo que espera el input, y se cerró la función de logística en la orden de venta.

#### Versión 0.0.119 · 12 nov

- Configuración · Configuración del alta de órdenes de venta por organización: visibilidad, obligatoriedad y valores por defecto. Sucursal oculta o única se asigna sola. El modal mantiene altura fija y mesa de control y envío pasan a interruptores.
- servidor · El guardado de la configuración de alta de órdenes no compilaba: el permiso se validaba con un solo argumento. Quedó la llamada con entidad sales_orders y acción Update.
- Logística · Se pidió que CEDIS Ensenada Alfredo Pérez y CEDIS Tijuana Rene Rangel vean choferes al crear envíos; el rol CEDIS no lista usuarios, y el alta ahora carga los choferes con el permiso de envíos.
- Proveedores · Importaciones Omar Moreno de Maderería no veía proveedores aunque tenía Ver proveedores: el menú acepta ese permiso y vendor/vendors cuentan como la misma entidad.
- Configuración · Al deshabilitar un producto repetido desde el tab Detalles se avisa si tiene inventario y se da de baja; el catálogo se puede filtrar por activos o deshabilitados.

#### Versión 0.0.116 · 11 nov

- Órdenes de venta · Órdenes de venta y de compra aceptan una nota por producto: se ve debajo del nombre y sale en el PDF.

#### Versión 0.0.115 · 10 nov

- Inventario · El buscador de inventario filtra al escribir con una pausa de 300 ms y también al pulsar Enter.
- aplicación · El detalle de transferencia muestra el aviso de posición más chico, el estado como pastilla y la fecha en palabras.
- aplicación y servidor · El lote avisa si tiene un cambio de posición o una transferencia pendiente y abre el detalle para recibirlo.
- Contratos · En contratos, el contador de filtros ya no se pinta como texto: los atributos quedaron en el componente.
- aplicación y servidor · Lotes filtra por manzana: dropdown exacto que también aplica a las tarjetas.

#### Versión 0.0.114 · 10 nov

- Órdenes de venta · Órdenes de venta, compras y cotizaciones también abren con la sucursal principal del usuario seleccionada.
- Inventario · En transferencias de inventario el listado solo muestra Ver detalle; recibir, cancelar, crear envío y PDF quedan dentro del detalle.

#### Versión 0.0.113 · 10 nov

- Órdenes de venta · Órdenes de venta, órdenes de compra y cotizaciones abren con la razón social de la sucursal principal del usuario.

#### Versión 0.0.112 · 10 nov

- Logística · Transferencias de la misma razón social ya no piden envío: se indica en el detalle, se reciben directo y al crearlas desde el lote queda preseleccionada esa razón social.
- Logística · El envío se omite solo si la transferencia cambia de almacén dentro de la misma sucursal; si cambia de sucursal sí pide envío. Desde el lote quedan preseleccionadas la razón social y la sucursal del lote.

#### Versión 0.0.109 · 9 nov

- servidor · Se documentó, a nivel negocio, cómo están hechos cuentas por pagar, cuentas por cobrar y flujo de deuda para replicarlos en otro proyecto.

#### Versión 0.0.108 · 9 nov

- Facturación · El botón Información de factura a público en general abre un modal chico, y se cierra con la X, el fondo o Escape.
- Facturación · En factura a público en general, la fila de la orden abre el modal de esa orden de venta. La casilla no lo abre.
- aplicación · En Cuentas por cobrar, el clic en cualquier columna de la fila abre las órdenes de esa razón social.

#### Versión 0.0.107 · 9 nov

- aplicación · El menú vuelve a mostrar Polux | ERP. La estrella queda solo en el favicon.
- Facturación · En factura a público en general quedó el botón Información, y en cada razón social la zona horaria, la hora de cierre, el timbrado automático del último día del mes y el bloqueo para no facturar la orden por separado después de esa hora. El
- Facturación · Se corrigió la migración de factura a público en general para que compilara y se aplicó en la base.

#### Versión 0.0.106 · 6 nov

- aplicación y servidor · Listas de precio con número y margen, y hoja de actualización de precio (últimas compras, promedio y precios por unidad) solo para la verdulería.
- Logística · En Flota y remolques, cada unidad muestra un badge de Disponible o En uso con el folio del envío activo.

#### Versión 0.0.105 · 4 nov

- Productos · En crear orden de venta, la búsqueda queda bajo las pestañas y al elegir el producto entra a la misma lista para editarlo ahí, sin una segunda fila de confirmar.
- Empleados · Se activó Cobranza/Contabilidad y Empleados (RH) para el rol Admin de la verdulería. La maderería ya los tenía.
- Proveedores · Cuentas por pagar no cargaba: faltaban columnas de domicilio del proveedor y ya quedaron en la base. La lista vuelve a mostrar la razón social, con Mes y Rango para recortar por fecha, y al abrir sigue el saldo completo.
- Clientes · En el detalle del cliente, Listas de precio recibía el id como texto y el componente lo espera numérico; ya usa el id de la ruta.

#### Versión 0.0.103 · 4 nov

- servidor · El interés moratorio del estado de cuenta quedó en cada mensualidad, además del total de la cabecera. Si la cuota no tiene interés, sale un guion.
- Clientes · Se pidió quitar el cuadro blanco de los filtros de Productos; quedaron en fila como Clientes y Proveedores, y en móvil el tipo se abre con el botón Filtros.

#### Versión 0.0.102 · 4 nov

- Cotizaciones · En el cliente se habilitan una o varias listas de precio, con una predeterminada, y esa se preselecciona al crear una orden o cotización.
- Clientes · En proveedor nacional, al crear y al editar, se puede subir la constancia del SAT para llenar RFC, razón social y domicilio, y esos datos se pueden corregir antes de guardar.
- Clientes · Se pidió cargar los clientes de Verdulería que venían en la hoja Clientes VTI; quedaron 254 en la organización, separados de los de Central por razón social, con crédito cuando el archivo traía límite.

#### Versión 0.0.101 · 4 nov

- Configuración · Polux ERP queda en el nombre de la pestaña, junto a la estrella. Arriba del menú ya no va el texto: se ve la estrella, o el logo de la razón social si está activo.
- Productos · En la alta de orden, la búsqueda de producto queda arriba y alineada con la lupa. Al elegir, los campos salen debajo, sin desbordarse al pie.

#### Versión 0.0.100 · 3 nov

- Facturación · Factura público en general dejaba de cargar: faltaba la columna de sucursal en la factura global y ya quedó aplicada.
- Cobranza y pagos · Cobranza POS abre en el mes actual y, bajo el folio, indica si la venta es anticipo, crédito o contado.
- Cobranza y pagos · Cobranza: Flujo de deuda y Rep. Vent. Cost. Prom. leen la sucursal de billing_branch_id, la misma URL que el resto de pestañas.
- Cobranza y pagos · En Flujo de deuda los filtros quedan sueltos como en las otras pestañas de Cobranza, y Descargar Excel queda junto al periodo.
- aplicación · En el selector de periodo, al picar Mes se cierra el calendario del rango que se había quedado abierto.
- aplicación y servidor · Se pidió que el menú y la URL dejen de llamarse Reportes; quedó Reporte de requerimiento en /reporte-requerimiento, en la pantalla y en el API.
- aplicación · Se pidió achicar el reporte de requerimiento, ocultar los CEDIS y bajarlo a Excel; quedó más compacto, con engrane para elegir sucursales y botón Excel de lo que se ve.
- Productos · Se pidió juntar código y nombre en el reporte de requerimiento y explicar los badges; quedaron en la columna Producto, y chips, estados y tarjetas dicen al pasar el mouse qué son y cómo se calculan.
- Cotizaciones · En la alta de orden de venta y cotización, el producto se captura en una barra fija abajo: búsqueda por código o nombre, y al elegirlo se confirman unidad, lista, cantidad, precio, descuento e IVA 0/8/16 sin abrir otro modal.

#### Versión 0.0.99 · 3 nov

- Facturación · Facturas globales: la lista y Generar facturas quedan por sucursal y mes. Una vigente por sucursal, con el código postal de esa sucursal.
- Facturación · En Cobranza la pestaña se llama Factura público en general, igual que los avisos y la cancelación.
- aplicación y servidor · Al registrar venta faltaba la nota de observaciones: el modal ya la pide y se guarda en la orden para imprimirla en el ticket.
- Cobranza y pagos · Cobranza POS vuelve a listar todas las ventas cobradas con su forma de pago, y de crédito solo los abonos ya pagados, con las tarjetas de totales sin permiso extra.
- Cobranza y pagos · Cobranza POS vuelve a mostrar los totales por forma de pago: transferencias, efectivo, tarjetas, cheques y crédito, con ventas, monto y ticket.
- Cobranza y pagos · Cobranza POS agrega en la fila de filtros Envío, Efectivo, Tarjeta y el resto de formas, cada uno con conteo y monto.
- Cobranza y pagos · El anticipo ya no descuenta crédito: en Cobranza POS su total es lo que falta por cobrar, y solo la orden a crédito usa el disponible.
- aplicación y servidor · Cuentas por cobrar: el periodo solo muestra Mes y rango; se quitaron Hoy y Semana.
- servidor · El flujo de deuda solo cuenta órdenes a crédito y deja fuera el anticipo: el cargo es la parte a crédito y el abono de anticipo no entra.
- Cotizaciones · El build del punto de venta vuelve a compilar: el anticipo se lee solo cuando la confirmación es de cotización.
- Proveedores · Se pidió un módulo Reportes solo para Madería con existencias por proveedor y cuánto comprar; quedó la hoja por sucursal, con mínimos, máximos, utilidad y cantidad editable.
- Proveedores · La orden de compra impresa ahora muestra la unidad (pie lineal), las notas y la factura del proveedor; al guardar notas o factura se regenera el documento.

#### Versión 0.0.98 · 3 nov

- Cotizaciones · El saldo que queda fuera de un anticipo usa el crédito del cliente, sin duplicar cotización y orden, y Cobranza POS y punto de venta muestran lo cobrado y lo pendiente.

#### Versión 0.0.97 · 3 nov

- Cobranza y pagos · Cobranza POS lista solo órdenes a crédito de clientes con crédito habilitado, pagadas o pendientes, y quita público en general y los filtros de forma de pago.
- Contratos · En el estado de cuenta se pidió el total vencido y los intereses moratorios: el PDF ya los muestra, sin sumarlos al saldo. El recibo no se guarda: al descargarlo usa la razón social del contrato.

#### Versión 0.0.96 · 3 nov

- Clientes · En Facturas globales, un texto indica que la lista son las órdenes que el cliente no facturó y que la factura global se emite con todas.

#### Versión 0.0.95 · 3 nov

- Inventario · En inventario totalizado el margen muestra precio y costo: cada lote usa su compra o, si no tiene, el costo configurado, y el producto es el promedio de esos lotes. El detalle del lote y el producto explican de donde sale.
- Clientes · En Cobranza se agregó la pestaña Facturas globales: por mes y razón social lista las órdenes de clientes sin facturar, con folio, fecha, totales y forma de pago, y timbra una sola factura; se puede consultar y cancelar.

#### Versión 0.0.94 · 3 nov

- servidor · El reporte de flujo de deuda, la antigüedad y su Excel muestran solo órdenes a crédito.
- Logística · Un envío puede llevar varias transferencias: desde el detalle se crea el envío o se agrega a uno existente, y en el viaje se pueden sumar más.

#### Versión 0.0.93 · 3 nov

- Facturación · En Cobranza POS, junto a Todas, Público en General y Facturadas, los filtros de forma de pago llevan ícono y se puede filtrar Crédito; las columnas también filtran e incluyen Crédito.

#### Versión 0.0.92 · 2 nov

- Logística · El envío de la factura por WhatsApp ahora manda primero una foto: tu pago está pendiente, o ya está pagada, con el total y los datos del CFDI.

#### Versión 0.0.91 · 2 nov

- WhatsApp · En la factura de la orden se puede enviar por WhatsApp a un teléfono o a un grupo, con el PDF y el XML.

#### Versión 0.0.90 · 2 nov

- servidor · Clonar una orden de venta ya no se bloquea si el comisionado no tiene código POS; se copia igual que en la orden original.

#### Versión 0.0.88 · 2 nov

- Cobranza y pagos · En el reporte de punto de venta de cobranza, la fecha de pago del abono queda aparte de la fecha de cobro en caja, en la tabla y en el Excel.
- Órdenes de venta · Se pidió marcar órdenes de venta como para envío al crearlas en el alta, el listado y el punto de venta, y poder agregarlo después en caja o en el detalle. El reporte de puntos de venta en cobranza muestra la marca y un total de envío.

#### Versión 0.0.86 · 2 nov

- Configuración · El historial de versiones se arma en memoria con el catálogo y los módulos de cada organización, sin copiar filas, y la pantalla usa un cargador centrado.
- aplicación · El nombre visible pasó de Pollux a Polux: la pestaña dice Polux, arriba dice Polux ERP y el favicon es una estrella en PNG sin fondo.
- aplicación y servidor · El aviso de actualización lista las notas publicadas en app-version.json, sin consultar el historial, y Ver todas las versiones quedó como botón.
- Productos · Productos y Proveedores salen de Configuración y quedan en el menú principal, con permiso ViewMenu como el resto de vistas.

#### Versión 0.0.85 · 2 nov

- Productos · En la venta, si el producto o servicio no tiene unidad de medida, el mismo cuadro avisa y abre su ficha para asignarla. Al guardar un almacén de sucursal sin dirección válida, indica qué falta y permite usar la de la sucursal, en lugar de u
- aplicación y servidor · En caja, transferencia pide nombre o razón social, y tarjeta o cheque piden nombre y teléfono.
- aplicación y servidor · El crédito de cada razón social queda en pesos o dólares, y una venta en la otra moneda se convierte con el tipo de cambio de esa orden.
- aplicación y servidor · En caja, efectivo y mixto se cobran en pesos, en dólares o en las dos monedas.
- Órdenes de compra · Si IEPS está apagado en la razón social, ya no aparece en el producto, en órdenes de compra y venta, en el detalle, en PDF, Excel ni en la factura.
- Cobranza y pagos · Cobranza POS: en la línea del reporte, un cobro mixto de caja muestra las formas usadas (efectivo + tarjeta, tarjeta + cheque, etc.) y el Excel usa el mismo texto.
- aplicación y servidor · En el corte parcial, el campo de cantidad de billetes en dólares se recortaba; ahora se ve completo.
- Clientes · En CRM, cada actividad muestra siempre el vendedor: el autor de la nota, o si no hay el vendedor del cliente, o quien lo registró.
- Contabilidad · En Cobranza, la sucursal queda en la URL de todos los reportes de contabilidad para que al recargar siga seleccionada.
- Cobranza y pagos · En Cobranza POS, un cobro con importe muestra un ojo para ver el ticket, y vendedor y cajero ya no muestran el código.
- Proveedores · Se quitó el campo Nombre; el identificador queda en nombre de empresa en ficha, listados, compras, cuentas por pagar y Excel.
- aplicación y servidor · En caja, el cheque también se puede cobrar en dólares, con el tipo de cambio del corte.
- Órdenes de venta · Permiso ViewStats en inventario, órdenes de compra y órdenes de venta para ver las tarjetas de arriba; sin ese permiso no se muestran ni se entregan esos totales. Clientes ya lo tenía.
- Órdenes de compra · Pedimento en órdenes de compra: solo se guarda con el formato del SAT (15 dígitos) y el campo tiene máscara para capturarlo.
- Configuración · En el punto de venta las cartas del catálogo quedan más grandes: máximo tres por fila en monitor, y en pantallas angostas bajan a dos o una. El texto de stock y unidad queda centrado en las badges, sin pegarse arriba ni entre sí.

### Octubre 2026

#### Versión 0.0.83 · 31 oct

- Empleados · Listado de empleados: se aplicó la columna work_schedule que faltaba y tiraba 500
- Facturación · El PDF de la factura de OV no imprimía el IVA: el parser leía Impuestos del concepto en vez del comprobante; PDFs viejos se regeneran con ?regenerate=true

#### Versión 0.0.82 · 29 oct

- Empleados · Horario laboral en Editar usuario (tab Empleado) y botón Editar en el expediente para el admin

#### Versión 0.0.81 · 29 oct

- aplicación y servidor · Importar lotes: se quita la columna ubicacion; el grupo de cada fila es la ubicación
- Empleados · Portal de empleado: horario laboral semanal (lun-dom) que el empleado y RH pueden guardar

#### Versión 0.0.80 · 28 oct

- Cotizaciones · En el reporte de ventas a costo promedio, el folio de una cotización abre la cotización igual que el folio de una orden abre la orden.
- aplicación y servidor · Importar lotes: omite filas duplicadas o inválidas, importa el resto y deja lista copiable de las que no entraron

#### Versión 0.0.79 · 28 oct

- Logística · Junto a Editar, chofer y camión muestran palomita o aviso de carta porte en el cursor, y se creó un envío de prueba con la orden OSV-000315 de Rodolfo Sinergy.

#### Versión 0.0.78 · 28 oct

- Logística · En el alta y en un viaje existente, chofer y camión indican si la carta porte está completa y se pueden editar al elegirlos; se crearon 5 choferes y 5 camiones de prueba.

#### Versión 0.0.77 · 28 oct

- Logística · En la carta porte del envío se puede timbrar en demo para ver el PDF de prueba, y esa timbrada se puede reemplazar después por producción.

#### Versión 0.0.76 · 27 oct

- aplicación y servidor · Las solicitudes del día quedan en un changelog. El deploy escribe en el commit solo las pendientes y después las marca como enviadas.
