"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SYSTEM_VERSION_RELEASES = void 0;
exports.SYSTEM_VERSION_RELEASES = [
    {
        "releaseKey": "frontend:0.0.452:0.0.452-1797628076770",
        "version": "0.0.452",
        "buildId": "0.0.452-1797628076770",
        "channel": "frontend",
        "title": "Versión 0.0.452",
        "changes": [
            {
                "scope": "frontend",
                "message": "Anticipos: la venta que cierra un anticipo se factura al mismo cliente del anticipo y ya no se puede cambiar el cliente; corrige el error de persona física / régimen 601 al continuar.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T21:07:56.770Z"
    },
    {
        "releaseKey": "backend:0.0.416:0.0.416-backend-1797628113816",
        "version": "0.0.416",
        "buildId": "0.0.416-backend-1797628113816",
        "channel": "backend",
        "title": "Versión 0.0.416",
        "changes": [
            {
                "scope": "backend",
                "message": "Registrar en Finkok sube el CSD cuando el RFC ya existe"
            },
            {
                "scope": "backend",
                "message": "Permiso aparte para editar mi horario en el portal de empleado"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-18T21:08:33.816Z"
    },
    {
        "releaseKey": "frontend:0.0.453:0.0.453-1797628221469",
        "version": "0.0.453",
        "buildId": "0.0.453-1797628221469",
        "channel": "frontend",
        "title": "Versión 0.0.453",
        "changes": [
            {
                "scope": "frontend",
                "message": "Anticipos con productos: al continuar, el carrito carga el cliente de la cotización del anticipo.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T21:10:21.469Z"
    },
    {
        "releaseKey": "backend:0.0.417:0.0.417-backend-1797628255064",
        "version": "0.0.417",
        "buildId": "0.0.417-backend-1797628255064",
        "channel": "backend",
        "title": "Versión 0.0.417",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-18T21:10:55.064Z"
    },
    {
        "releaseKey": "frontend:0.0.454:0.0.454-1797629500611",
        "version": "0.0.454",
        "buildId": "0.0.454-1797629500611",
        "channel": "frontend",
        "title": "Versión 0.0.454",
        "changes": [
            {
                "scope": "frontend",
                "message": "Anticipos a público en general con el nombre de la persona; botón Cancelar en caja y en Folios → Anticipos que cancela facturas, cobro, venta y cotización",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T21:31:40.611Z"
    },
    {
        "releaseKey": "backend:0.0.418:0.0.418-backend-1797629542205",
        "version": "0.0.418",
        "buildId": "0.0.418-backend-1797629542205",
        "channel": "backend",
        "title": "Versión 0.0.418",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-18T21:32:22.205Z"
    },
    {
        "releaseKey": "frontend:0.0.455:0.0.455-1797631920582",
        "version": "0.0.455",
        "buildId": "0.0.455-1797631920582",
        "channel": "frontend",
        "title": "Versión 0.0.455",
        "changes": [
            {
                "scope": "frontend",
                "message": "Clientes: elegir régimen fiscal (catálogo SAT completo); la constancia lo llena y se usa al timbrar facturas y anticipos",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-18T22:12:00.582Z"
    },
    {
        "releaseKey": "backend:0.0.419:0.0.419-backend-1797631954306",
        "version": "0.0.419",
        "buildId": "0.0.419-backend-1797631954306",
        "channel": "backend",
        "title": "Versión 0.0.419",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-18T22:12:34.306Z"
    },
    {
        "releaseKey": "frontend:0.0.456:0.0.456-1797632355217",
        "version": "0.0.456",
        "buildId": "0.0.456-1797632355217",
        "channel": "frontend",
        "title": "Versión 0.0.456",
        "changes": [
            {
                "scope": "backend",
                "message": "Anticipos: al registrar la venta solo se timbra la factura de la mercancía con el anticipo descontado y relacionado; ya no se hace nota de crédito",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T22:19:15.217Z"
    },
    {
        "releaseKey": "backend:0.0.420:0.0.420-backend-1797632387867",
        "version": "0.0.420",
        "buildId": "0.0.420-backend-1797632387867",
        "channel": "backend",
        "title": "Versión 0.0.420",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-18T22:19:47.867Z"
    },
    {
        "releaseKey": "frontend:0.0.457:0.0.457-1797632940560",
        "version": "0.0.457",
        "buildId": "0.0.457-1797632940560",
        "channel": "frontend",
        "title": "Versión 0.0.457",
        "changes": [
            {
                "scope": "frontend",
                "message": "Caja: cancelar un anticipo ya no marca «Cotización no encontrada» cuando el cajero no es el vendedor",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T22:29:00.560Z"
    },
    {
        "releaseKey": "backend:0.0.421:0.0.421-backend-1797632984145",
        "version": "0.0.421",
        "buildId": "0.0.421-backend-1797632984145",
        "channel": "backend",
        "title": "Versión 0.0.421",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-18T22:29:44.145Z"
    },
    {
        "releaseKey": "frontend:0.0.458:0.0.458-1797634091733",
        "version": "0.0.458",
        "buildId": "0.0.458-1797634091733",
        "channel": "frontend",
        "title": "Versión 0.0.458",
        "changes": [
            {
                "scope": "frontend",
                "message": "Anticipos: la venta queda al cliente del anticipo, la factura hereda su uso de CFDI y el anticipo regresado se reenvía desde Folios con el mismo folio",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T22:48:11.733Z"
    },
    {
        "releaseKey": "backend:0.0.422:0.0.422-backend-1797634137580",
        "version": "0.0.422",
        "buildId": "0.0.422-backend-1797634137580",
        "channel": "backend",
        "title": "Versión 0.0.422",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-18T22:48:57.580Z"
    },
    {
        "releaseKey": "frontend:0.0.459:0.0.459-1797634518227",
        "version": "0.0.459",
        "buildId": "0.0.459-1797634518227",
        "channel": "frontend",
        "title": "Versión 0.0.459",
        "changes": [
            {
                "scope": "frontend",
                "message": "Anticipo a público en general desde Cotizar: sin cliente pide el nombre de la persona y timbra a XAXX/616/S01",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T22:55:18.227Z"
    },
    {
        "releaseKey": "backend:0.0.423:0.0.423-backend-1797634561065",
        "version": "0.0.423",
        "buildId": "0.0.423-backend-1797634561065",
        "channel": "backend",
        "title": "Versión 0.0.423",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-18T22:56:01.065Z"
    },
    {
        "releaseKey": "frontend:0.0.460:0.0.460-1797634756478",
        "version": "0.0.460",
        "buildId": "0.0.460-1797634756478",
        "channel": "frontend",
        "title": "Versión 0.0.460",
        "changes": [
            {
                "scope": "backend",
                "message": "Caja cobra y timbra el anticipo a público en general cuando el cliente no tiene datos fiscales",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            },
            {
                "scope": "frontend",
                "message": "Rastreo GPS: el error largo de la última prueba se recorta a 2 líneas y ya no tapa los botones",
                "module": "settings",
                "moduleLabel": "Configuración",
                "requires": [
                    "gps_tracking"
                ]
            }
        ],
        "releasedAt": "2026-12-18T22:59:16.478Z"
    },
    {
        "releaseKey": "backend:0.0.424:0.0.424-backend-1797634793776",
        "version": "0.0.424",
        "buildId": "0.0.424-backend-1797634793776",
        "channel": "backend",
        "title": "Versión 0.0.424",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-18T22:59:53.776Z"
    },
    {
        "releaseKey": "frontend:0.0.461:0.0.461-1797635077575",
        "version": "0.0.461",
        "buildId": "0.0.461-1797635077575",
        "channel": "frontend",
        "title": "Versión 0.0.461",
        "changes": [
            {
                "scope": "frontend",
                "message": "Anticipo sin productos: el concepto ya no se carga como producto al continuar; caja y folios muestran el nombre de la persona",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T23:04:37.575Z"
    },
    {
        "releaseKey": "backend:0.0.425:0.0.425-backend-1797635118774",
        "version": "0.0.425",
        "buildId": "0.0.425-backend-1797635118774",
        "channel": "backend",
        "title": "Versión 0.0.425",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-18T23:05:18.774Z"
    },
    {
        "releaseKey": "frontend:0.0.462:0.0.462-1797635487794",
        "version": "0.0.462",
        "buildId": "0.0.462-1797635487794",
        "channel": "frontend",
        "title": "Versión 0.0.462",
        "changes": [
            {
                "scope": "backend",
                "message": "Venta con anticipo: caja cobra exactamente lo de la factura (sin centavo de diferencia) y el ticket muestra el anticipo descontado",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T23:11:27.794Z"
    },
    {
        "releaseKey": "backend:0.0.426:0.0.426-backend-1797635520042",
        "version": "0.0.426",
        "buildId": "0.0.426-backend-1797635520042",
        "channel": "backend",
        "title": "Versión 0.0.426",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-18T23:12:00.042Z"
    },
    {
        "releaseKey": "frontend:0.0.463:0.0.463-1797637238944",
        "version": "0.0.463",
        "buildId": "0.0.463-1797637238944",
        "channel": "frontend",
        "title": "Versión 0.0.463",
        "changes": [
            {
                "scope": "frontend",
                "message": "Avisos claros al cancelar: anticipo sin cobrar ya no pide regresar dinero; cancelar una venta con anticipo avisa que también se cancela el anticipo.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-18T23:40:38.944Z"
    },
    {
        "releaseKey": "backend:0.0.427:0.0.427-backend-1797637279860",
        "version": "0.0.427",
        "buildId": "0.0.427-backend-1797637279860",
        "channel": "backend",
        "title": "Versión 0.0.427",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-18T23:41:19.860Z"
    },
    {
        "releaseKey": "frontend:0.0.464:0.0.464-1797643394408",
        "version": "0.0.464",
        "buildId": "0.0.464-1797643394408",
        "channel": "frontend",
        "title": "Versión 0.0.464",
        "changes": [
            {
                "scope": "frontend",
                "message": "Un solo ambiente de timbrado Demo/Producción por empresa en Configuración › Razones sociales; se quitaron los botones de cada pantalla (caja, cotizaciones, órdenes, notas de crédito, CEP, carta porte).",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "frontend",
                "message": "Caja: casilla «Facturar como público en general» (RFC genérico con el nombre del cliente) en venta y anticipo.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            },
            {
                "scope": "frontend",
                "message": "Flota: botón Descargar reporte en Excel con los datos de carta porte que faltan por camión.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-19T01:23:14.408Z"
    },
    {
        "releaseKey": "backend:0.0.428:0.0.428-backend-1797643439401",
        "version": "0.0.428",
        "buildId": "0.0.428-backend-1797643439401",
        "channel": "backend",
        "title": "Versión 0.0.428",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-19T01:23:59.401Z"
    },
    {
        "releaseKey": "frontend:0.0.465:0.0.465-1797650808257",
        "version": "0.0.465",
        "buildId": "0.0.465-1797650808257",
        "channel": "frontend",
        "title": "Versión 0.0.465",
        "changes": [
            {
                "scope": "frontend",
                "message": "Caja ya no pide una segunda factura en ventas con anticipo aplicado; la forma de pago del CFDI sale de cómo se cobró",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-19T03:26:48.257Z"
    },
    {
        "releaseKey": "backend:0.0.429:0.0.429-backend-1797650843343",
        "version": "0.0.429",
        "buildId": "0.0.429-backend-1797650843343",
        "channel": "backend",
        "title": "Versión 0.0.429",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-19T03:27:23.343Z"
    },
    {
        "releaseKey": "frontend:0.0.466:0.0.466-1797652318518",
        "version": "0.0.466",
        "buildId": "0.0.466-1797652318518",
        "channel": "frontend",
        "title": "Versión 0.0.466",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva opción por razón social: anticipos solo desde Punto de venta (activa en Maderería)",
                "module": "settings",
                "moduleLabel": "Configuración",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-19T03:51:58.518Z"
    },
    {
        "releaseKey": "backend:0.0.430:0.0.430-backend-1797652353793",
        "version": "0.0.430",
        "buildId": "0.0.430-backend-1797652353793",
        "channel": "backend",
        "title": "Versión 0.0.430",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-19T03:52:33.793Z"
    },
    {
        "releaseKey": "frontend:0.0.467:0.0.467-1797652536050",
        "version": "0.0.467",
        "buildId": "0.0.467-1797652536050",
        "channel": "frontend",
        "title": "Versión 0.0.467",
        "changes": [
            {
                "scope": "frontend",
                "message": "Razones sociales: cada pestaña ordenada en secciones (Impuestos, Inventario, Vigencia, Anticipos)",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-19T03:55:36.050Z"
    },
    {
        "releaseKey": "backend:0.0.431:0.0.431-backend-1797652576105",
        "version": "0.0.431",
        "buildId": "0.0.431-backend-1797652576105",
        "channel": "backend",
        "title": "Versión 0.0.431",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-19T03:56:16.105Z"
    },
    {
        "releaseKey": "frontend:0.0.468:0.0.468-1797669566584",
        "version": "0.0.468",
        "buildId": "0.0.468-1797669566584",
        "channel": "frontend",
        "title": "Versión 0.0.468",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cotización con anticipo (razón social de anticipos solo en POS): Convertir a venta y Cancelar cotización se bloquean en el detalle; se hacen desde Punto de venta.",
                "module": "quotations",
                "moduleLabel": "Cotizaciones",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-19T08:39:26.584Z"
    },
    {
        "releaseKey": "backend:0.0.432:0.0.432-backend-1797669606216",
        "version": "0.0.432",
        "buildId": "0.0.432-backend-1797669606216",
        "channel": "backend",
        "title": "Versión 0.0.432",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-19T08:40:06.216Z"
    },
    {
        "releaseKey": "frontend:0.0.469:0.0.469-1797716233986",
        "version": "0.0.469",
        "buildId": "0.0.469-1797716233986",
        "channel": "frontend",
        "title": "Versión 0.0.469",
        "changes": [
            {
                "scope": "frontend",
                "message": "Listas de precios por sucursal (submódulo «Listas por sucursal», solo La Góndola): una lista puede ser de una sucursal y en su punto de venta sale primero. Sucursal Otay creada.",
                "module": "settings",
                "moduleLabel": "Configuración",
                "requires": [
                    "price_lists_by_branch"
                ]
            }
        ],
        "releasedAt": "2026-12-19T21:37:13.986Z"
    },
    {
        "releaseKey": "backend:0.0.433:0.0.433-backend-1797716272488",
        "version": "0.0.433",
        "buildId": "0.0.433-backend-1797716272488",
        "channel": "backend",
        "title": "Versión 0.0.433",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            }
        ],
        "releasedAt": "2026-12-19T21:37:52.488Z"
    },
    {
        "releaseKey": "frontend:0.0.470:0.0.470-1797716767290",
        "version": "0.0.470",
        "buildId": "0.0.470-1797716767290",
        "channel": "frontend",
        "title": "Versión 0.0.470",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS: los botones de categoría solo muestran categorías con productos de la sucursal. Menú de Otay cargado (La Góndola).",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_category_chips",
                    "price_lists_by_branch"
                ]
            }
        ],
        "releasedAt": "2026-12-19T21:46:07.290Z"
    },
    {
        "releaseKey": "backend:0.0.434:0.0.434-backend-1797716804494",
        "version": "0.0.434",
        "buildId": "0.0.434-backend-1797716804494",
        "channel": "backend",
        "title": "Versión 0.0.434",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-19T21:46:44.494Z"
    },
    {
        "releaseKey": "frontend:0.0.471:0.0.471-1797717414591",
        "version": "0.0.471",
        "buildId": "0.0.471-1797717414591",
        "channel": "frontend",
        "title": "Versión 0.0.471",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS: la fila de categorías tiene flechas y se mueve con la rueda del mouse en computadora.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_category_chips"
                ]
            },
            {
                "scope": "frontend",
                "message": "Tickets: se quitó el link escrito (queda el QR), los importes ya no se parten en dos líneas (impresión directa, imagen y PDF) y el botón Imprimir se ve bien.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-19T21:56:54.591Z"
    },
    {
        "releaseKey": "backend:0.0.435:0.0.435-backend-1797717450120",
        "version": "0.0.435",
        "buildId": "0.0.435-backend-1797717450120",
        "channel": "backend",
        "title": "Versión 0.0.435",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-19T21:57:30.120Z"
    },
    {
        "releaseKey": "frontend:0.0.472:0.0.472-1797717869400",
        "version": "0.0.472",
        "buildId": "0.0.472-1797717869400",
        "channel": "frontend",
        "title": "Versión 0.0.472",
        "changes": [
            {
                "scope": "backend",
                "message": "Ya se pueden crear otra vez (fallaban con error del servidor).",
                "module": "purchase-orders",
                "moduleLabel": "Órdenes de compra"
            },
            {
                "scope": "backend",
                "message": "Caja puede abrir el detalle de una cotización desde Punto de venta (antes: No se pudo cargar la cotización).",
                "module": "quotations",
                "moduleLabel": "Cotizaciones"
            }
        ],
        "releasedAt": "2026-12-19T22:04:29.400Z"
    },
    {
        "releaseKey": "backend:0.0.436:0.0.436-backend-1797717904748",
        "version": "0.0.436",
        "buildId": "0.0.436-backend-1797717904748",
        "channel": "backend",
        "title": "Versión 0.0.436",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en compras"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            }
        ],
        "releasedAt": "2026-12-19T22:05:04.748Z"
    },
    {
        "releaseKey": "frontend:0.0.473:0.0.473-1797719314175",
        "version": "0.0.473",
        "buildId": "0.0.473-1797719314175",
        "channel": "frontend",
        "title": "Versión 0.0.473",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nuevo en Configuración: Errores del sistema. Cada organización ve las fallas del servidor que le pasaron (cuándo, quién y en qué pantalla) para reportarlas.",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "backend",
                "message": "Avisos de actualización: ya no salen cambios de funciones que tu organización no tiene.",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-19T22:28:34.175Z"
    },
    {
        "releaseKey": "backend:0.0.437:0.0.437-backend-1797719351908",
        "version": "0.0.437",
        "buildId": "0.0.437-backend-1797719351908",
        "channel": "backend",
        "title": "Versión 0.0.437",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en versiones"
            },
            {
                "scope": "backend",
                "message": "Cambios en error logs"
            }
        ],
        "releasedAt": "2026-12-19T22:29:11.908Z"
    },
    {
        "releaseKey": "frontend:0.0.474:0.0.474-1797725801993",
        "version": "0.0.474",
        "buildId": "0.0.474-1797725801993",
        "channel": "frontend",
        "title": "Versión 0.0.474",
        "changes": [
            {
                "scope": "frontend",
                "message": "Viajes: al generar la carta porte el itinerario ya no se queda vacío (los traspasos seguían en el viaje, solo dejaban de verse).",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings"
                ]
            },
            {
                "scope": "frontend",
                "message": "Ticket: vista previa con importes alineados, PDF con encabezado y pie centrados, Observaciones solo con la nota del vendedor y pie «¡GRACIAS POR SU PREFERENCIA!».",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-20T00:16:41.993Z"
    },
    {
        "releaseKey": "backend:0.0.438:0.0.438-backend-1797725839839",
        "version": "0.0.438",
        "buildId": "0.0.438-backend-1797725839839",
        "channel": "backend",
        "title": "Versión 0.0.438",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en error logs"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-20T00:17:19.839Z"
    },
    {
        "releaseKey": "frontend:0.0.475:0.0.475-1797841245311",
        "version": "0.0.475",
        "buildId": "0.0.475-1797841245311",
        "channel": "frontend",
        "title": "Versión 0.0.475",
        "changes": [
            {
                "scope": "frontend",
                "message": "Venta directa por sucursal: cada sucursal elige vender sin caja o usar POS Ventas y POS Caja (Configuración → Sucursal → Punto de venta).",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale"
                ]
            }
        ],
        "releasedAt": "2026-12-21T08:20:45.311Z"
    },
    {
        "releaseKey": "backend:0.0.439:0.0.439-backend-1797841284564",
        "version": "0.0.439",
        "buildId": "0.0.439-backend-1797841284564",
        "channel": "backend",
        "title": "Versión 0.0.439",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en usuarios"
            }
        ],
        "releasedAt": "2026-12-21T08:21:24.564Z"
    },
    {
        "releaseKey": "frontend:0.0.476:0.0.476-1797900478216",
        "version": "0.0.476",
        "buildId": "0.0.476-1797900478216",
        "channel": "frontend",
        "title": "Versión 0.0.476",
        "changes": [
            {
                "scope": "frontend",
                "message": "Al buscar cliente en Punto de venta ya aparece también por teléfono, correo o RFC.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-22T00:47:58.216Z"
    },
    {
        "releaseKey": "backend:0.0.440:0.0.440-backend-1797900522630",
        "version": "0.0.440",
        "buildId": "0.0.440-backend-1797900522630",
        "channel": "backend",
        "title": "Versión 0.0.440",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-22T00:48:42.630Z"
    },
    {
        "releaseKey": "frontend:0.0.477:0.0.477-1797974258171",
        "version": "0.0.477",
        "buildId": "0.0.477-1797974258171",
        "channel": "frontend",
        "title": "Versión 0.0.477",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de precio: el costo base se captura a mano y sobre él se aplica el margen de cada lista; ya no se usa el promedio de compras.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Actualización de precio: la última compra se marca al alza o a la baja contra la compra anterior, con filtros para ver solo esos productos.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Actualización de precio: al dar clic en un precio o en el costo base se abre una ventana del producto para editar todas las listas visibles a la vez.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            }
        ],
        "releasedAt": "2026-12-22T21:17:38.171Z"
    },
    {
        "releaseKey": "backend:0.0.441:0.0.441-backend-1797974307471",
        "version": "0.0.441",
        "buildId": "0.0.441-backend-1797974307471",
        "channel": "backend",
        "title": "Versión 0.0.441",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en price updates"
            }
        ],
        "releasedAt": "2026-12-22T21:18:27.471Z"
    },
    {
        "releaseKey": "frontend:0.0.478:0.0.478-1797976652348",
        "version": "0.0.478",
        "buildId": "0.0.478-1797976652348",
        "channel": "frontend",
        "title": "Versión 0.0.478",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de precio: la ventana para editar un producto es más compacta, muestra todas las listas en una línea cada una y ya no usa scroll.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            }
        ],
        "releasedAt": "2026-12-22T21:57:32.348Z"
    },
    {
        "releaseKey": "backend:0.0.442:0.0.442-backend-1797976699763",
        "version": "0.0.442",
        "buildId": "0.0.442-backend-1797976699763",
        "channel": "backend",
        "title": "Versión 0.0.442",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-22T21:58:19.763Z"
    },
    {
        "releaseKey": "frontend:0.0.479:0.0.479-1797980599329",
        "version": "0.0.479",
        "buildId": "0.0.479-1797980599329",
        "channel": "frontend",
        "title": "Versión 0.0.479",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de precio: captura el costo por caja, docena o saco, con margen por producto en cada lista. El precio se redondea y el kilo sale solo de la caja. También puedes agregar una nota de compras.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            }
        ],
        "releasedAt": "2026-12-22T23:03:19.329Z"
    },
    {
        "releaseKey": "backend:0.0.443:0.0.443-backend-1797980642839",
        "version": "0.0.443",
        "buildId": "0.0.443-backend-1797980642839",
        "channel": "backend",
        "title": "Versión 0.0.443",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en price updates"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            }
        ],
        "releasedAt": "2026-12-22T23:04:02.839Z"
    },
    {
        "releaseKey": "frontend:0.0.480:0.0.480-1797985164873",
        "version": "0.0.480",
        "buildId": "0.0.480-1797985164873",
        "channel": "frontend",
        "title": "Versión 0.0.480",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de precio: nueva vista Costos de compra. Compras captura el último costo de cada producto y entra solo al borrador abierto; la ventana del producto muestra claro el costo por caja, cuántos kilos trae y el costo por kilo",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            }
        ],
        "releasedAt": "2026-12-23T00:19:24.873Z"
    },
    {
        "releaseKey": "backend:0.0.444:0.0.444-backend-1797985206747",
        "version": "0.0.444",
        "buildId": "0.0.444-backend-1797985206747",
        "channel": "backend",
        "title": "Versión 0.0.444",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en price updates"
            }
        ],
        "releasedAt": "2026-12-23T00:20:06.747Z"
    },
    {
        "releaseKey": "frontend:0.0.481:0.0.481-1797987208250",
        "version": "0.0.481",
        "buildId": "0.0.481-1797987208250",
        "channel": "frontend",
        "title": "Versión 0.0.481",
        "changes": [
            {
                "scope": "frontend",
                "message": "Listas de flete: precio por pieza según cuántas piezas se piden; se activan por producto y en el punto de venta el vendedor decide si las cobra",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "product_freight"
                ]
            }
        ],
        "releasedAt": "2026-12-23T00:53:28.250Z"
    },
    {
        "releaseKey": "backend:0.0.445:0.0.445-backend-1797987257204",
        "version": "0.0.445",
        "buildId": "0.0.445-backend-1797987257204",
        "channel": "backend",
        "title": "Versión 0.0.445",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            }
        ],
        "releasedAt": "2026-12-23T00:54:17.204Z"
    },
    {
        "releaseKey": "frontend:0.0.482:0.0.482-1797988880172",
        "version": "0.0.482",
        "buildId": "0.0.482-1797988880172",
        "channel": "frontend",
        "title": "Versión 0.0.482",
        "changes": [
            {
                "scope": "frontend",
                "message": "En Editar producto las pestañas ya no se cortan: siempre se ven todas, incluida Fotos",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "Corte de caja: una sola diferencia en pesos sin contar el fondo, y botones para imprimir el corte parcial y el del día",
                "module": "pos-cash",
                "moduleLabel": "POS Caja"
            },
            {
                "scope": "frontend",
                "message": "Actualización de precio: Costos de compra es una sola lista viva y ya no mueve el borrador; la hoja avisa qué costos cambiaron para traer uno o todos, y cada lista publicada conserva los costos con los que se hizo",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            }
        ],
        "releasedAt": "2026-12-23T01:21:20.172Z"
    },
    {
        "releaseKey": "backend:0.0.446:0.0.446-backend-1797988925381",
        "version": "0.0.446",
        "buildId": "0.0.446-backend-1797988925381",
        "channel": "backend",
        "title": "Versión 0.0.446",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en price updates"
            }
        ],
        "releasedAt": "2026-12-23T01:22:05.381Z"
    },
    {
        "releaseKey": "frontend:0.0.483:0.0.483-1797991953111",
        "version": "0.0.483",
        "buildId": "0.0.483-1797991953111",
        "channel": "frontend",
        "title": "Versión 0.0.483",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de precio: cada cambio de costo queda como versión (v1, v2…) y la ventana del producto dice qué costo usas, de qué fecha, quién lo puso y la nota de Compras.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Actualización de precio: la ventana muestra cuántos precios cambiaron, el precio anterior y el historial. Al cambiar el margen cambia el precio, y al revés.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Actualización de precio: las tarjetas de arriba ahora son filtros junto a «Listas».",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            }
        ],
        "releasedAt": "2026-12-23T02:12:33.111Z"
    },
    {
        "releaseKey": "backend:0.0.447:0.0.447-backend-1797991997709",
        "version": "0.0.447",
        "buildId": "0.0.447-backend-1797991997709",
        "channel": "backend",
        "title": "Versión 0.0.447",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en price updates"
            }
        ],
        "releasedAt": "2026-12-23T02:13:17.709Z"
    },
    {
        "releaseKey": "frontend:0.0.484:0.0.484-1797993425735",
        "version": "0.0.484",
        "buildId": "0.0.484-1797993425735",
        "channel": "frontend",
        "title": "Versión 0.0.484",
        "changes": [
            {
                "scope": "frontend",
                "message": "Corte parcial y corte del día: ventanas nuevas en horizontal. Cuentas pesos y dólares a la izquierda y ves el resultado a la derecha; Enter pasa al siguiente billete.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja"
            }
        ],
        "releasedAt": "2026-12-23T02:37:05.735Z"
    },
    {
        "releaseKey": "backend:0.0.448:0.0.448-backend-1797993468873",
        "version": "0.0.448",
        "buildId": "0.0.448-backend-1797993468873",
        "channel": "backend",
        "title": "Versión 0.0.448",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T02:37:48.873Z"
    },
    {
        "releaseKey": "frontend:0.0.485:0.0.485-1797994431478",
        "version": "0.0.485",
        "buildId": "0.0.485-1797994431478",
        "channel": "frontend",
        "title": "Versión 0.0.485",
        "changes": [
            {
                "scope": "frontend",
                "message": "Corte de caja: regresan los botones de más y menos, con flechas y Tab. Al registrar un parcial o cerrar el día, el ticket se imprime solo con todas las ventas. Un anticipo cuya venta ya se cobró deja de salir como pendiente.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-23T02:53:51.478Z"
    },
    {
        "releaseKey": "backend:0.0.449:0.0.449-backend-1797994477780",
        "version": "0.0.449",
        "buildId": "0.0.449-backend-1797994477780",
        "channel": "backend",
        "title": "Versión 0.0.449",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-23T02:54:37.780Z"
    },
    {
        "releaseKey": "frontend:0.0.486:0.0.486-1797995279195",
        "version": "0.0.486",
        "buildId": "0.0.486-1797995279195",
        "channel": "frontend",
        "title": "Versión 0.0.486",
        "changes": [
            {
                "scope": "frontend",
                "message": "Corte parcial y final: botón «Ver ventas» con las ventas, salidas y retiros que suman lo que hay en caja.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja"
            }
        ],
        "releasedAt": "2026-12-23T03:07:59.195Z"
    },
    {
        "releaseKey": "backend:0.0.450:0.0.450-backend-1797995324535",
        "version": "0.0.450",
        "buildId": "0.0.450-backend-1797995324535",
        "channel": "backend",
        "title": "Versión 0.0.450",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T03:08:44.535Z"
    },
    {
        "releaseKey": "frontend:0.0.487:0.0.487-1797995829868",
        "version": "0.0.487",
        "buildId": "0.0.487-1797995829868",
        "channel": "frontend",
        "title": "Versión 0.0.487",
        "changes": [
            {
                "scope": "frontend",
                "message": "Corte parcial y final: «Ver ventas» abre una ventana aparte con buscador, para cortes con cientos de ventas.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja"
            }
        ],
        "releasedAt": "2026-12-23T03:17:09.868Z"
    },
    {
        "releaseKey": "backend:0.0.451:0.0.451-backend-1797995874906",
        "version": "0.0.451",
        "buildId": "0.0.451-backend-1797995874906",
        "channel": "backend",
        "title": "Versión 0.0.451",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T03:17:54.906Z"
    },
    {
        "releaseKey": "frontend:0.0.488:0.0.488-1797996271016",
        "version": "0.0.488",
        "buildId": "0.0.488-1797996271016",
        "channel": "frontend",
        "title": "Versión 0.0.488",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cierre del corte: el resultado es más claro y ya no vuelve a mostrar el fondo en la cuenta; la diferencia sale en grande.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja"
            }
        ],
        "releasedAt": "2026-12-23T03:24:31.016Z"
    },
    {
        "releaseKey": "backend:0.0.452:0.0.452-backend-1797996317456",
        "version": "0.0.452",
        "buildId": "0.0.452-backend-1797996317456",
        "channel": "backend",
        "title": "Versión 0.0.452",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T03:25:17.456Z"
    },
    {
        "releaseKey": "frontend:0.0.489:0.0.489-1797998971406",
        "version": "0.0.489",
        "buildId": "0.0.489-1797998971406",
        "channel": "frontend",
        "title": "Versión 0.0.489",
        "changes": [
            {
                "scope": "frontend",
                "message": "Caja: nuevo botón «Cobrar créditos». Registra un solo pago para varias órdenes a crédito, imprime un recibo con lo abonado y lo que queda de cada una, y timbra un solo complemento de pago para sus facturas.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja",
                "requires": [
                    "pos_credit_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-23T04:09:31.406Z"
    },
    {
        "releaseKey": "backend:0.0.453:0.0.453-backend-1797999010224",
        "version": "0.0.453",
        "buildId": "0.0.453-backend-1797999010224",
        "channel": "backend",
        "title": "Versión 0.0.453",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            }
        ],
        "releasedAt": "2026-12-23T04:10:10.224Z"
    },
    {
        "releaseKey": "frontend:0.0.490:0.0.490-1798000083827",
        "version": "0.0.490",
        "buildId": "0.0.490-1798000083827",
        "channel": "frontend",
        "title": "Versión 0.0.490",
        "changes": [
            {
                "scope": "frontend",
                "message": "«Cobrar créditos» es nueva por completo: muestra el crédito usado y disponible del cliente, y cada orden tiene su detalle y su ticket",
                "module": "pos-cash",
                "moduleLabel": "POS Caja",
                "requires": [
                    "pos_credit_payments"
                ]
            },
            {
                "scope": "backend",
                "message": "El PDF del complemento de pago trae la cantidad en letra, los documentos relacionados con sus saldos y la orden original",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "sales_orders"
                ]
            },
            {
                "scope": "frontend",
                "message": "Nuevo cargador de pantalla, más moderno",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-23T04:28:03.827Z"
    },
    {
        "releaseKey": "backend:0.0.454:0.0.454-backend-1798000131311",
        "version": "0.0.454",
        "buildId": "0.0.454-backend-1798000131311",
        "channel": "backend",
        "title": "Versión 0.0.454",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-23T04:28:51.311Z"
    },
    {
        "releaseKey": "frontend:0.0.491:0.0.491-1798002201779",
        "version": "0.0.491",
        "buildId": "0.0.491-1798002201779",
        "channel": "frontend",
        "title": "Versión 0.0.491",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cobrar créditos: si pagan en pesos una factura en dólares, se usa el tipo de cambio del día del pago",
                "module": "pos-cash",
                "moduleLabel": "POS Caja",
                "requires": [
                    "pos_credit_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-23T05:03:21.779Z"
    },
    {
        "releaseKey": "backend:0.0.455:0.0.455-backend-1798002237430",
        "version": "0.0.455",
        "buildId": "0.0.455-backend-1798002237430",
        "channel": "backend",
        "title": "Versión 0.0.455",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-23T05:03:57.430Z"
    },
    {
        "releaseKey": "frontend:0.0.492:0.0.492-1798004453512",
        "version": "0.0.492",
        "buildId": "0.0.492-1798004453512",
        "channel": "frontend",
        "title": "Versión 0.0.492",
        "changes": [
            {
                "scope": "frontend",
                "message": "Registrar pago: eliges si el cliente paga en pesos o dólares y se convierte con el tipo de cambio del día del pago. El complemento sale con lo que se recibió.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "pos_credit_payments"
                ]
            },
            {
                "scope": "frontend",
                "message": "Cobrar créditos: las órdenes en dólares sin factura también se cobran al tipo de cambio del día.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja",
                "requires": [
                    "pos_credit_payments"
                ]
            },
            {
                "scope": "frontend",
                "message": "Folios: ventana de Anticipos y Copiar orden más compacta, con un renglón por folio y botones más chicos.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-23T05:40:53.512Z"
    },
    {
        "releaseKey": "backend:0.0.456:0.0.456-backend-1798004494900",
        "version": "0.0.456",
        "buildId": "0.0.456-backend-1798004494900",
        "channel": "backend",
        "title": "Versión 0.0.456",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-23T05:41:34.900Z"
    },
    {
        "releaseKey": "frontend:0.0.493:0.0.493-1798016160975",
        "version": "0.0.493",
        "buildId": "0.0.493-1798016160975",
        "channel": "frontend",
        "title": "Versión 0.0.493",
        "changes": [
            {
                "scope": "frontend",
                "message": "IPhone: la barra de arriba ya no se ve borrosa en la app instalada (iOS 26 y 27) y el fondo del inicio de sesión ya no muestra divisiones ni franja blanca abajo.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-23T08:56:00.975Z"
    },
    {
        "releaseKey": "backend:0.0.457:0.0.457-backend-1798016200999",
        "version": "0.0.457",
        "buildId": "0.0.457-backend-1798016200999",
        "channel": "backend",
        "title": "Versión 0.0.457",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T08:56:40.999Z"
    },
    {
        "releaseKey": "frontend:0.0.494:0.0.494-1798017127947",
        "version": "0.0.494",
        "buildId": "0.0.494-1798017127947",
        "channel": "frontend",
        "title": "Versión 0.0.494",
        "changes": [
            {
                "scope": "frontend",
                "message": "IPhone: la barra de arriba toma el color de tu marca y ya no muestra el velo claro sobre la hora (iOS 26 y 27).",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-23T09:12:07.947Z"
    },
    {
        "releaseKey": "backend:0.0.458:0.0.458-backend-1798017167532",
        "version": "0.0.458",
        "buildId": "0.0.458-backend-1798017167532",
        "channel": "backend",
        "title": "Versión 0.0.458",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T09:12:47.532Z"
    },
    {
        "releaseKey": "frontend:0.0.495:0.0.495-1798046568778",
        "version": "0.0.495",
        "buildId": "0.0.495-1798046568778",
        "channel": "frontend",
        "title": "Versión 0.0.495",
        "changes": [
            {
                "scope": "frontend",
                "message": "Punto de venta: los productos con flete, como los Kober, ya salen al buscarlos aunque la sucursal no tenga existencia. Para agregarlos usa Filtros › Sin inventario; se pueden cotizar.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "codes"
                ]
            }
        ],
        "releasedAt": "2026-12-23T17:22:48.778Z"
    },
    {
        "releaseKey": "backend:0.0.459:0.0.459-backend-1798046617289",
        "version": "0.0.459",
        "buildId": "0.0.459-backend-1798046617289",
        "channel": "backend",
        "title": "Versión 0.0.459",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-23T17:23:37.289Z"
    },
    {
        "releaseKey": "frontend:0.0.496:0.0.496-1798047397824",
        "version": "0.0.496",
        "buildId": "0.0.496-1798047397824",
        "channel": "frontend",
        "title": "Versión 0.0.496",
        "changes": [
            {
                "scope": "frontend",
                "message": "Punto de venta: los productos con lista de flete, como los Kober, ya se venden aunque no haya existencia, sin encender «Sin inventario». Los demás productos siguen igual.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "codes"
                ]
            }
        ],
        "releasedAt": "2026-12-23T17:36:37.824Z"
    },
    {
        "releaseKey": "backend:0.0.460:0.0.460-backend-1798047436656",
        "version": "0.0.460",
        "buildId": "0.0.460-backend-1798047436656",
        "channel": "backend",
        "title": "Versión 0.0.460",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-23T17:37:16.656Z"
    },
    {
        "releaseKey": "frontend:0.0.497:0.0.497-1798052437482",
        "version": "0.0.497",
        "buildId": "0.0.497-1798052437482",
        "channel": "frontend",
        "title": "Versión 0.0.497",
        "changes": [
            {
                "scope": "frontend",
                "message": "Punto de venta: el filtro «Sin inventario» ahora también muestra los productos que nunca han tenido inventario en la sucursal, para poder cotizarlos",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "codes"
                ]
            }
        ],
        "releasedAt": "2026-12-23T19:00:37.482Z"
    },
    {
        "releaseKey": "backend:0.0.461:0.0.461-backend-1798052486604",
        "version": "0.0.461",
        "buildId": "0.0.461-backend-1798052486604",
        "channel": "backend",
        "title": "Versión 0.0.461",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-23T19:01:26.604Z"
    },
    {
        "releaseKey": "frontend:0.0.498:0.0.498-1798053202572",
        "version": "0.0.498",
        "buildId": "0.0.498-1798053202572",
        "channel": "frontend",
        "title": "Versión 0.0.498",
        "changes": [
            {
                "scope": "frontend",
                "message": "Punto de venta: al buscar salen siempre todos los productos, aunque no tengan inventario; el filtro ahora se llama «Agregar sin inventario» y solo permite agregarlos para cotizar",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "codes"
                ]
            }
        ],
        "releasedAt": "2026-12-23T19:13:22.572Z"
    },
    {
        "releaseKey": "backend:0.0.462:0.0.462-backend-1798053253031",
        "version": "0.0.462",
        "buildId": "0.0.462-backend-1798053253031",
        "channel": "backend",
        "title": "Versión 0.0.462",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-23T19:14:13.031Z"
    },
    {
        "releaseKey": "frontend:0.0.499:0.0.499-1798053707201",
        "version": "0.0.499",
        "buildId": "0.0.499-1798053707201",
        "channel": "frontend",
        "title": "Versión 0.0.499",
        "changes": [
            {
                "scope": "frontend",
                "message": "Portal del chofer: lista de entregas con fecha y mapa fijos. En cada orden inicia la entrega, marca cada producto completo, parcial o nada con su motivo, y termina con foto o firma. Sin señal, se guarda y se envía sola.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings"
                ]
            },
            {
                "scope": "frontend",
                "message": "Logística puede pasar una orden a otro viaje, o quitarla, aunque la unidad ya vaya en ruta. A los choferes les llega un aviso.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings"
                ]
            },
            {
                "scope": "frontend",
                "message": "Retorno de unidad: al iniciar el retorno se ve lo que debe venir en la unidad, y cada producto muestra el motivo que dio el chofer.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings"
                ]
            }
        ],
        "releasedAt": "2026-12-23T19:21:47.201Z"
    },
    {
        "releaseKey": "backend:0.0.463:0.0.463-backend-1798053745571",
        "version": "0.0.463",
        "buildId": "0.0.463-backend-1798053745571",
        "channel": "backend",
        "title": "Versión 0.0.463",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en driver portal"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            },
            {
                "scope": "backend",
                "message": "Cambios en unit returns"
            }
        ],
        "releasedAt": "2026-12-23T19:22:25.571Z"
    },
    {
        "releaseKey": "frontend:0.0.500:0.0.500-1798053913074",
        "version": "0.0.500",
        "buildId": "0.0.500-1798053913074",
        "channel": "frontend",
        "title": "Versión 0.0.500",
        "changes": [
            {
                "scope": "backend",
                "message": "Tickets: los montos ya no se cortan ni bajan de renglón en impresoras de 42 caracteres, y el ticket de retiro sale solo con el efectivo retirado, la nota y las firmas",
                "module": "pos-cash",
                "moduleLabel": "POS Caja",
                "requires": [
                    "codes"
                ]
            },
            {
                "scope": "frontend",
                "message": "POS: la vista de lista trae la «i» junto al nombre para abrir la configuración del producto sin agregarlo",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "codes"
                ]
            }
        ],
        "releasedAt": "2026-12-23T19:25:13.074Z"
    },
    {
        "releaseKey": "backend:0.0.464:0.0.464-backend-1798053950213",
        "version": "0.0.464",
        "buildId": "0.0.464-backend-1798053950213",
        "channel": "backend",
        "title": "Versión 0.0.464",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-23T19:25:50.213Z"
    },
    {
        "releaseKey": "frontend:0.0.501:0.0.501-1798054657325",
        "version": "0.0.501",
        "buildId": "0.0.501-1798054657325",
        "channel": "frontend",
        "title": "Versión 0.0.501",
        "changes": [
            {
                "scope": "frontend",
                "message": "Pago mixto: al recibir dólares y pesos el cambio sale bien, sin importar cuál se capture primero. El total se ve siempre arriba mientras cobras.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja"
            },
            {
                "scope": "frontend",
                "message": "Vista previa del ticket: los importes ya no se cortan al siguiente renglón.",
                "module": "pos-cash",
                "moduleLabel": "POS Caja"
            }
        ],
        "releasedAt": "2026-12-23T19:37:37.325Z"
    },
    {
        "releaseKey": "backend:0.0.465:0.0.465-backend-1798054693858",
        "version": "0.0.465",
        "buildId": "0.0.465-backend-1798054693858",
        "channel": "backend",
        "title": "Versión 0.0.465",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T19:38:13.858Z"
    },
    {
        "releaseKey": "frontend:0.0.502:0.0.502-1798057857471",
        "version": "0.0.502",
        "buildId": "0.0.502-1798057857471",
        "channel": "frontend",
        "title": "Versión 0.0.502",
        "changes": [
            {
                "scope": "frontend",
                "message": "Retorno de unidad rediseñado: primero cómo se entregó la orden y, si faltó algo, qué recibió de cada producto, por qué y si se le lleva después o ya no lo quiere.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings"
                ]
            },
            {
                "scope": "frontend",
                "message": "La orden muestra cada entrega: qué llevó, qué faltó, por qué y quién recibió. Lo que faltó puede ir en otra entrega de la misma orden (R1) o quitarse del total.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-23T20:30:57.471Z"
    },
    {
        "releaseKey": "backend:0.0.466:0.0.466-backend-1798057892605",
        "version": "0.0.466",
        "buildId": "0.0.466-backend-1798057892605",
        "channel": "backend",
        "title": "Versión 0.0.466",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en contabilidad"
            },
            {
                "scope": "backend",
                "message": "Cambios en driver portal"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en planner"
            },
            {
                "scope": "backend",
                "message": "Cambios en realtime"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            },
            {
                "scope": "backend",
                "message": "Cambios en unit returns"
            }
        ],
        "releasedAt": "2026-12-23T20:31:32.605Z"
    },
    {
        "releaseKey": "frontend:0.0.503:0.0.503-1798062363038",
        "version": "0.0.503",
        "buildId": "0.0.503-1798062363038",
        "channel": "frontend",
        "title": "Versión 0.0.503",
        "changes": [
            {
                "scope": "frontend",
                "message": "Módulo Contabilidad: catálogo de cuentas, pólizas y estado de resultados por razón social.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general_ledger"
                ]
            }
        ],
        "releasedAt": "2026-12-23T21:46:03.038Z"
    },
    {
        "releaseKey": "backend:0.0.467:0.0.467-backend-1798062394836",
        "version": "0.0.467",
        "buildId": "0.0.467-backend-1798062394836",
        "channel": "backend",
        "title": "Versión 0.0.467",
        "changes": [
            {
                "scope": "backend",
                "message": "Contabilidad: activar el módulo solo en Verdulería"
            },
            {
                "scope": "backend",
                "message": "Contabilidad: avisar si una venta contabilizada cambia de total"
            }
        ],
        "releasedAt": "2026-12-23T21:46:34.836Z"
    },
    {
        "releaseKey": "frontend:0.0.504:0.0.504-1798062809103",
        "version": "0.0.504",
        "buildId": "0.0.504-1798062809103",
        "channel": "frontend",
        "title": "Versión 0.0.504",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cada pregunta de la pantalla inicial tiene una «i» que explica las opciones.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general_ledger"
                ]
            }
        ],
        "releasedAt": "2026-12-23T21:53:29.103Z"
    },
    {
        "releaseKey": "backend:0.0.468:0.0.468-backend-1798062890892",
        "version": "0.0.468",
        "buildId": "0.0.468-backend-1798062890892",
        "channel": "backend",
        "title": "Versión 0.0.468",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T21:54:50.892Z"
    },
    {
        "releaseKey": "frontend:0.0.505:0.0.505-1798063315753",
        "version": "0.0.505",
        "buildId": "0.0.505-1798063315753",
        "channel": "frontend",
        "title": "Versión 0.0.505",
        "changes": [
            {
                "scope": "frontend",
                "message": "Las órdenes sin terminar ya no se pierden: al cerrar la ventana o cambiar de vista queda abajo «Orden sin terminar» para continuar. También en Crear orden con IA. Se activa por organización.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Modificar una orden usa la misma ventana que crearla, aunque ya esté en Mesa de Control, y puede avisar los cambios a un grupo de WhatsApp. Se activa por organización.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "warehouse_control"
                ]
            },
            {
                "scope": "frontend",
                "message": "Productos con cantidad 0 quedan «Por pesar» y Mesa de Control captura los kilos; si el precio va en $0 pide confirmar. Se activa por organización.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "warehouse_control"
                ]
            },
            {
                "scope": "frontend",
                "message": "Lista: filtro con o sin factura. Por organización: notas, fecha con hora de creación, aviso de monto mínimo y ocultar sucursal.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Historial de ventas y compras de cada producto al capturar (Ctrl+H), horario fácil de abrir con teclado y cambio de fecha y hora de entrega desde la orden.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Detalle del viaje: encabezado a la mitad de alto y tiempo estimado entre cada punto.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings"
                ]
            },
            {
                "scope": "frontend",
                "message": "En celular ya no salen textos en blanco sobre blanco en avisos y enlaces.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-23T22:01:55.753Z"
    },
    {
        "releaseKey": "backend:0.0.469:0.0.469-backend-1798063353840",
        "version": "0.0.469",
        "buildId": "0.0.469-backend-1798063353840",
        "channel": "backend",
        "title": "Versión 0.0.469",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en WhatsApp"
            }
        ],
        "releasedAt": "2026-12-23T22:02:33.840Z"
    },
    {
        "releaseKey": "frontend:0.0.506:0.0.506-1798063531976",
        "version": "0.0.506",
        "buildId": "0.0.506-1798063531976",
        "channel": "frontend",
        "title": "Versión 0.0.506",
        "changes": [
            {
                "scope": "frontend",
                "message": "Iniciar la contabilidad ahora es más claro: preguntas en lenguaje sencillo, con lo recomendado para tu régimen ya elegido. La «i» explica cada opción con un ejemplo y qué cambia en las deducciones.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general_ledger"
                ]
            }
        ],
        "releasedAt": "2026-12-23T22:05:31.976Z"
    },
    {
        "releaseKey": "backend:0.0.470:0.0.470-backend-1798063563842",
        "version": "0.0.470",
        "buildId": "0.0.470-backend-1798063563842",
        "channel": "backend",
        "title": "Versión 0.0.470",
        "changes": [
            {
                "scope": "backend",
                "message": "Contabilidad: pantalla inicial en lenguaje claro"
            }
        ],
        "releasedAt": "2026-12-23T22:06:03.842Z"
    },
    {
        "releaseKey": "frontend:0.0.507:0.0.507-1798065204258",
        "version": "0.0.507",
        "buildId": "0.0.507-1798065204258",
        "channel": "frontend",
        "title": "Versión 0.0.507",
        "changes": [
            {
                "scope": "frontend",
                "message": "Tarjetas de operación en Órdenes de venta (para hoy, atrasadas, faltantes, por surtir, en mesa, listas). Se activan por rol con un permiso nuevo.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Colores de la lista y del detalle de órdenes: cada usuario elige los suyos, por valor o por columna. Se activa en Configuración › Órdenes de venta.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Las órdenes capturadas con IA llevan una marca y se pueden filtrar. Se activa en Configuración › Órdenes de venta.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Enviar la confirmación al cliente al crear la orden o desde el detalle: foto con el folio y su documento, por WhatsApp, correo o ambos. Se activa en Configuración › Órdenes de venta.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Productos ligados a cada cliente: salen primero al capturar su orden y se puede dejar solo esos. Se activa en Configuración › Órdenes de venta.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "El filtro «Sin factura» ya muestra las órdenes sin factura; antes mostraba las que sí tenían.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Remisiones: junta varias de un cliente en una sola factura y regístrales un solo pago, completo o en abonos. Se activa en Configuración › Órdenes de venta.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "Nueva nota desde CRM, con cliente o sin cliente, y se edita desde la misma lista.",
                "module": "crm",
                "moduleLabel": "CRM"
            }
        ],
        "releasedAt": "2026-12-23T22:33:24.258Z"
    },
    {
        "releaseKey": "backend:0.0.471:0.0.471-backend-1798065250515",
        "version": "0.0.471",
        "buildId": "0.0.471-backend-1798065250515",
        "channel": "backend",
        "title": "Versión 0.0.471",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cobranza y pagos"
            },
            {
                "scope": "backend",
                "message": "Cambios en CRM"
            },
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en contabilidad"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en planner"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en WhatsApp"
            },
            {
                "scope": "backend",
                "message": "Cambios en usuarios"
            }
        ],
        "releasedAt": "2026-12-23T22:34:10.515Z"
    },
    {
        "releaseKey": "frontend:0.0.508:0.0.508-1798065405424",
        "version": "0.0.508",
        "buildId": "0.0.508-1798065405424",
        "channel": "frontend",
        "title": "Versión 0.0.508",
        "changes": [
            {
                "scope": "frontend",
                "message": "Contabilidad estrena Balance general, Balanza e IVA del mes, con descarga a Excel en los dos primeros. Un clic en una cuenta abre su auxiliar con saldo inicial, saldo final y el saldo de cada movimiento.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general_ledger"
                ]
            },
            {
                "scope": "backend",
                "message": "El catálogo inicial de cuentas incluye activo fijo, depreciación, sueldos, IMSS e impuestos por pagar y retenidos.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general_ledger"
                ]
            }
        ],
        "releasedAt": "2026-12-23T22:36:45.424Z"
    },
    {
        "releaseKey": "backend:0.0.472:0.0.472-backend-1798065436861",
        "version": "0.0.472",
        "buildId": "0.0.472-backend-1798065436861",
        "channel": "backend",
        "title": "Versión 0.0.472",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-23T22:37:16.861Z"
    },
    {
        "releaseKey": "frontend:0.0.509:0.0.509-1798066963745",
        "version": "0.0.509",
        "buildId": "0.0.509-1798066963745",
        "channel": "frontend",
        "title": "Versión 0.0.509",
        "changes": [
            {
                "scope": "backend",
                "message": "Cuentas por cobrar incluye las órdenes pendientes sin almacén asignado, que antes no aparecían.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "backend",
                "message": "Flujo de deuda muestra las órdenes pendientes de clientes con crédito activo, aunque la orden no se haya marcado a crédito.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-23T23:02:43.745Z"
    },
    {
        "releaseKey": "backend:0.0.473:0.0.473-backend-1798066994279",
        "version": "0.0.473",
        "buildId": "0.0.473-backend-1798066994279",
        "channel": "backend",
        "title": "Versión 0.0.473",
        "changes": [
            {
                "scope": "backend",
                "message": "Cobranza: Cuentas por cobrar y Flujo de deuda con la misma regla"
            }
        ],
        "releasedAt": "2026-12-23T23:03:14.279Z"
    },
    {
        "releaseKey": "frontend:0.0.510:0.0.510-1798141908152",
        "version": "0.0.510",
        "buildId": "0.0.510-1798141908152",
        "channel": "frontend",
        "title": "Versión 0.0.510",
        "changes": [
            {
                "scope": "frontend",
                "message": "Al quitar un almacén que ya tiene inventario, el sistema pregunta a qué almacén de la sucursal moverlo, hace la transferencia y lo deja inactivo con su historial. Antes, guardar la sucursal daba un error del servidor. Si hay órdenes apartad",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-24T19:51:48.152Z"
    },
    {
        "releaseKey": "backend:0.0.474:0.0.474-backend-1798141946604",
        "version": "0.0.474",
        "buildId": "0.0.474-backend-1798141946604",
        "channel": "backend",
        "title": "Versión 0.0.474",
        "changes": [
            {
                "scope": "backend",
                "message": "Sucursales: quitar un almacén mueve su inventario y lo deja inactivo"
            }
        ],
        "releasedAt": "2026-12-24T19:52:26.604Z"
    },
    {
        "releaseKey": "frontend:0.0.511:0.0.511-1798143972647",
        "version": "0.0.511",
        "buildId": "0.0.511-1798143972647",
        "channel": "frontend",
        "title": "Versión 0.0.511",
        "changes": [
            {
                "scope": "frontend",
                "message": "Al quitar un almacén ahora se describe todo lo que tiene (existencia, órdenes con producto apartado, transferencias, compras, auditorías y cotizaciones, con sus folios), eliges a qué almacén va y todo se mueve en un solo paso.",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-24T20:26:12.647Z"
    },
    {
        "releaseKey": "backend:0.0.475:0.0.475-backend-1798144008544",
        "version": "0.0.475",
        "buildId": "0.0.475-backend-1798144008544",
        "channel": "backend",
        "title": "Versión 0.0.475",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-24T20:26:48.544Z"
    },
    {
        "releaseKey": "frontend:0.0.512:0.0.512-1798144132572",
        "version": "0.0.512",
        "buildId": "0.0.512-1798144132572",
        "channel": "frontend",
        "title": "Versión 0.0.512",
        "changes": [
            {
                "scope": "frontend",
                "message": "La ventana para quitar un almacén es más ancha y muestra cada cosa en su tarjeta, con sus folios.",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-24T20:28:52.572Z"
    },
    {
        "releaseKey": "frontend:0.0.513:0.0.513-1798402212688",
        "version": "0.0.513",
        "buildId": "0.0.513-1798402212688",
        "channel": "frontend",
        "title": "Versión 0.0.513",
        "changes": [
            {
                "scope": "frontend",
                "message": "La ventana para quitar un almacén es más ancha y muestra cada cosa en su tarjeta, con sus folios.",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "frontend",
                "message": "La Góndola: el ticket en impresoras Star de computadora ahora se ajusta al ancho del papel (salía muy chico). En Impresoras se puede elegir el tamaño del ticket cuando la impresora es Star TSP100.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-27T20:10:12.688Z"
    },
    {
        "releaseKey": "frontend:0.0.514:0.0.514-1798490965851",
        "version": "0.0.514",
        "buildId": "0.0.514-1798490965851",
        "channel": "frontend",
        "title": "Versión 0.0.514",
        "changes": [
            {
                "scope": "frontend",
                "message": "La ventana para quitar un almacén es más ancha y muestra cada cosa en su tarjeta, con sus folios.",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "frontend",
                "message": "La Góndola: el ticket en impresoras Star de computadora ahora se ajusta al ancho del papel (salía muy chico). En Impresoras se puede elegir el tamaño del ticket cuando la impresora es Star TSP100.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Cuentas por cobrar: antigüedad de saldos con vencido y por vencer, estado de cuenta por razón social en PDF y Excel, y agente de cobranza por cliente. Sustituye a Flujo de deuda.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "Cobranza: marca varias ventas y registra un solo pago, con su cuenta de depósito y el complemento de las facturas PPD.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-28T20:49:25.851Z"
    },
    {
        "releaseKey": "backend:0.0.476:0.0.476-backend-1798491008866",
        "version": "0.0.476",
        "buildId": "0.0.476-backend-1798491008866",
        "channel": "backend",
        "title": "Versión 0.0.476",
        "changes": [
            {
                "scope": "backend",
                "message": "Notas de la versión 0.0.513"
            },
            {
                "scope": "backend",
                "message": "Notas de versión del frontend 0.0.512"
            },
            {
                "scope": "backend",
                "message": "Cambios en cobranza y pagos"
            },
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-28T20:50:08.866Z"
    },
    {
        "releaseKey": "frontend:0.0.515:0.0.515-1798491378409",
        "version": "0.0.515",
        "buildId": "0.0.515-1798491378409",
        "channel": "frontend",
        "title": "Versión 0.0.515",
        "changes": [
            {
                "scope": "frontend",
                "message": "Ya se puede eliminar un producto o un proveedor desde su lista: el aviso no mostraba el botón para confirmar.",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "frontend",
                "message": "Los avisos para descartar, eliminar o cancelar tienen un diseño más claro, con el botón de borrar en rojo.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-28T20:56:18.409Z"
    },
    {
        "releaseKey": "backend:0.0.477:0.0.477-backend-1798491421321",
        "version": "0.0.477",
        "buildId": "0.0.477-backend-1798491421321",
        "channel": "backend",
        "title": "Versión 0.0.477",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-28T20:57:01.321Z"
    },
    {
        "releaseKey": "frontend:0.0.516:0.0.516-1798491708262",
        "version": "0.0.516",
        "buildId": "0.0.516-1798491708262",
        "channel": "frontend",
        "title": "Versión 0.0.516",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cuentas por cobrar: el agente se cambia con un clic y el nombre del cliente pregunta si quieres ir a su perfil.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "El reporte de costo promedio solo aparece en Maderería.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "El aviso «Orden sin terminar» solo sale en Órdenes de venta.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-28T21:01:48.262Z"
    },
    {
        "releaseKey": "backend:0.0.478:0.0.478-backend-1798491749248",
        "version": "0.0.478",
        "buildId": "0.0.478-backend-1798491749248",
        "channel": "backend",
        "title": "Versión 0.0.478",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-28T21:02:29.248Z"
    },
    {
        "releaseKey": "frontend:0.0.517:0.0.517-1798492661254",
        "version": "0.0.517",
        "buildId": "0.0.517-1798492661254",
        "channel": "frontend",
        "title": "Versión 0.0.517",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva sección Aplicar pagos: elige la razón social (junta todas sus sucursales por RFC) y aplica un solo pago a varias facturas y remisiones. Reemplaza a Remisiones.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "Varias remisiones, aunque sean de distintas sucursales, se facturan juntas desde Aplicar pagos.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "El recibo electrónico de pago (CEP) sale con el logo, el color y los datos de contacto de la empresa. Se configura en la razón social.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "La orden de venta tiene su nota de remisión en PDF, en Documentos.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-28T21:17:41.254Z"
    },
    {
        "releaseKey": "backend:0.0.479:0.0.479-backend-1798492703452",
        "version": "0.0.479",
        "buildId": "0.0.479-backend-1798492703452",
        "channel": "backend",
        "title": "Versión 0.0.479",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cobranza y pagos"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación electrónica"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-28T21:18:23.452Z"
    },
    {
        "releaseKey": "frontend:0.0.518:0.0.518-1798493247779",
        "version": "0.0.518",
        "buildId": "0.0.518-1798493247779",
        "channel": "frontend",
        "title": "Versión 0.0.518",
        "changes": [
            {
                "scope": "frontend",
                "message": "Detalle de la orden: encabezado más compacto y claro, con «Modificar orden» arriba y más espacio para los productos.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-28T21:27:27.779Z"
    },
    {
        "releaseKey": "backend:0.0.480:0.0.480-backend-1798493288929",
        "version": "0.0.480",
        "buildId": "0.0.480-backend-1798493288929",
        "channel": "backend",
        "title": "Versión 0.0.480",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-28T21:28:08.929Z"
    },
    {
        "releaseKey": "frontend:0.0.519:0.0.519-1798493904632",
        "version": "0.0.519",
        "buildId": "0.0.519-1798493904632",
        "channel": "frontend",
        "title": "Versión 0.0.519",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva pestaña Complementos (CEP): todos los complementos de pago por periodo, con PDF, XML y descarga en ZIP con su relación en Excel.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "Aplicar pagos: las cuentas de depósito se agregan ahí mismo, junto a «Cuenta donde cayó».",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-28T21:38:24.632Z"
    },
    {
        "releaseKey": "backend:0.0.481:0.0.481-backend-1798493945405",
        "version": "0.0.481",
        "buildId": "0.0.481-backend-1798493945405",
        "channel": "backend",
        "title": "Versión 0.0.481",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-28T21:39:05.405Z"
    },
    {
        "releaseKey": "frontend:0.0.520:0.0.520-1798496234310",
        "version": "0.0.520",
        "buildId": "0.0.520-1798496234310",
        "channel": "frontend",
        "title": "Versión 0.0.520",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cobranza: los Excel de antigüedad de saldos y estado de cuenta tienen el acomodo de los reportes originales y salen primero en Descargar Excel, con su nombre de siempre.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-28T22:17:14.310Z"
    },
    {
        "releaseKey": "backend:0.0.482:0.0.482-backend-1798496280840",
        "version": "0.0.482",
        "buildId": "0.0.482-backend-1798496280840",
        "channel": "backend",
        "title": "Versión 0.0.482",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-28T22:18:00.840Z"
    },
    {
        "releaseKey": "frontend:0.0.521:0.0.521-1798496847051",
        "version": "0.0.521",
        "buildId": "0.0.521-1798496847051",
        "channel": "frontend",
        "title": "Versión 0.0.521",
        "changes": [
            {
                "scope": "frontend",
                "message": "Facturación de envíos: genera la factura o remisión de cada orden armada antes de iniciar el viaje e imprime la hoja del chofer con sus documentos. Se activa por empresa.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "delivery_billing"
                ]
            },
            {
                "scope": "frontend",
                "message": "Recepción de choferes en Caja: revisa documento por documento, muestra el efectivo que debe entregar y no libera la unidad hasta cerrar. Incluye recibo y reporte de choferes.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "driver_returns"
                ]
            },
            {
                "scope": "frontend",
                "message": "Folios independientes para remisión (RE), contado (CN), crédito (CR) y notificación (N), con filtro y búsqueda.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "delivery_billing"
                ]
            },
            {
                "scope": "frontend",
                "message": "Al crear o modificar una orden con envío se indica si sale con factura o remisión y cómo se cobra.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "delivery_billing"
                ]
            },
            {
                "scope": "frontend",
                "message": "Nuevos interruptores en Proceso de Mesa de Control: Facturación antes de salir y Caja recibe al chofer.",
                "module": "settings",
                "moduleLabel": "Configuración",
                "requires": [
                    "warehouse_control"
                ]
            },
            {
                "scope": "backend",
                "message": "Corregido el timbrado de facturas a público en general.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-28T22:27:27.051Z"
    },
    {
        "releaseKey": "backend:0.0.483:0.0.483-backend-1798496888655",
        "version": "0.0.483",
        "buildId": "0.0.483-backend-1798496888655",
        "channel": "backend",
        "title": "Versión 0.0.483",
        "changes": [
            {
                "scope": "backend",
                "message": "Facturación antes de salir, hoja del chofer y recepción en Caja, con reglas por empresa"
            }
        ],
        "releasedAt": "2026-12-28T22:28:08.655Z"
    },
    {
        "releaseKey": "frontend:0.0.523:0.0.523-1798500330516",
        "version": "0.0.523",
        "buildId": "0.0.523-1798500330516",
        "channel": "frontend",
        "title": "Versión 0.0.523",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nuevo filtro Cliente que busca por razón social, nombre, teléfono o RFC. Se puede elegir un cliente o todos los que comparten la razón social.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Aplicar pagos: el importe recibido se llena con el total seleccionado y se puede editar. Las cuentas de depósito nuevas ya aparecen en la razón social que cobra.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-28T23:25:30.516Z"
    },
    {
        "releaseKey": "backend:0.0.484:0.0.484-backend-1798500372898",
        "version": "0.0.484",
        "buildId": "0.0.484-backend-1798500372898",
        "channel": "backend",
        "title": "Versión 0.0.484",
        "changes": [
            {
                "scope": "backend",
                "message": "Muestra el transportista externo en Facturación y Caja"
            },
            {
                "scope": "backend",
                "message": "Filtro de cliente en órdenes y mejoras en Aplicar pagos"
            },
            {
                "scope": "backend",
                "message": "Envíos con transportista externo (sin unidad ni chofer propios)"
            }
        ],
        "releasedAt": "2026-12-28T23:26:12.898Z"
    },
    {
        "releaseKey": "frontend:0.0.524:0.0.524-1798503435119",
        "version": "0.0.524",
        "buildId": "0.0.524-1798503435119",
        "channel": "frontend",
        "title": "Versión 0.0.524",
        "changes": [
            {
                "scope": "frontend",
                "message": "Retorno de unidad queda en una sola sección, por día y por envío: paso 1 mercancía, paso 2 facturas y efectivo, con un solo inicio. Ya no existen Recepción de choferes ni Recepción en Caja por separado.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-29T00:17:15.119Z"
    },
    {
        "releaseKey": "backend:0.0.485:0.0.485-backend-1798503483076",
        "version": "0.0.485",
        "buildId": "0.0.485-backend-1798503483076",
        "channel": "backend",
        "title": "Versión 0.0.485",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            }
        ],
        "releasedAt": "2026-12-29T00:18:03.076Z"
    },
    {
        "releaseKey": "frontend:0.0.525:0.0.525-1798504439199",
        "version": "0.0.525",
        "buildId": "0.0.525-1798504439199",
        "channel": "frontend",
        "title": "Versión 0.0.525",
        "changes": [
            {
                "scope": "frontend",
                "message": "Aplicar pagos muestra solo facturas, con su folio CN o CR. Escribe el total recibido y se reparte solo; solo las PPD llevan complemento.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "Facturar remisiones: sección propia con las remisiones de todos los clientes y fechas programadas para saber a quién le toca.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "Autorizar crédito: la orden a crédito con saldo vencido o sobre el límite espera a Cobranza, que la autoriza sola o con un acuerdo de pago. Se enciende por empresa.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "Estados de cuenta programados: cada cuándo se envía el de cada cliente y lista de los que tocan hoy.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "frontend",
                "message": "El perfil del cliente, en Crédito, muestra cada cuándo se le envía su estado de cuenta.",
                "module": "customers",
                "moduleLabel": "Clientes"
            },
            {
                "scope": "frontend",
                "message": "Las órdenes que esperan autorización de crédito se marcan en la lista, en el detalle y en Mesa de Control.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "sales_orders"
                ]
            }
        ],
        "releasedAt": "2026-12-29T00:33:59.199Z"
    },
    {
        "releaseKey": "backend:0.0.486:0.0.486-backend-1798504484269",
        "version": "0.0.486",
        "buildId": "0.0.486-backend-1798504484269",
        "channel": "backend",
        "title": "Versión 0.0.486",
        "changes": [
            {
                "scope": "backend",
                "message": "Cobranza: solo facturas al aplicar pagos, facturar remisiones con fechas, crédito con autorización y estados de cuenta programados"
            }
        ],
        "releasedAt": "2026-12-29T00:34:44.269Z"
    },
    {
        "releaseKey": "frontend:0.0.526:0.0.526-1798504828094",
        "version": "0.0.526",
        "buildId": "0.0.526-1798504828094",
        "channel": "frontend",
        "title": "Versión 0.0.526",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva pestaña «Información adicional»: indica si el cliente trabaja con factura, remisión o público en general, a crédito o de contado",
                "module": "customers",
                "moduleLabel": "Clientes"
            },
            {
                "scope": "frontend",
                "message": "Facturación propone el documento y el cobro según con qué trabaja cada cliente, y lo muestra en la orden",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-29T00:40:28.094Z"
    },
    {
        "releaseKey": "backend:0.0.487:0.0.487-backend-1798504877232",
        "version": "0.0.487",
        "buildId": "0.0.487-backend-1798504877232",
        "channel": "backend",
        "title": "Versión 0.0.487",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-29T00:41:17.232Z"
    },
    {
        "releaseKey": "frontend:0.0.527:0.0.527-1798506733829",
        "version": "0.0.527",
        "buildId": "0.0.527-1798506733829",
        "channel": "frontend",
        "title": "Versión 0.0.527",
        "changes": [
            {
                "scope": "frontend",
                "message": "La clasificación del cliente queda en cuatro: factura crédito, factura contado, remisión y factura público",
                "module": "customers",
                "moduleLabel": "Clientes"
            },
            {
                "scope": "frontend",
                "message": "Al facturar se puede cambiar en cada venta entre factura, factura público, remisión y notificación",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-29T01:12:13.829Z"
    },
    {
        "releaseKey": "backend:0.0.488:0.0.488-backend-1798506779285",
        "version": "0.0.488",
        "buildId": "0.0.488-backend-1798506779285",
        "channel": "backend",
        "title": "Versión 0.0.488",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            }
        ],
        "releasedAt": "2026-12-29T01:12:59.285Z"
    },
    {
        "releaseKey": "frontend:0.0.528:0.0.528-1798507195398",
        "version": "0.0.528",
        "buildId": "0.0.528-1798507195398",
        "channel": "frontend",
        "title": "Versión 0.0.528",
        "changes": [
            {
                "scope": "frontend",
                "message": "Se quitó Autorizar crédito: las órdenes a crédito ya no se detienen ni esperan aprobación.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-29T01:19:55.398Z"
    },
    {
        "releaseKey": "backend:0.0.489:0.0.489-backend-1798507237988",
        "version": "0.0.489",
        "buildId": "0.0.489-backend-1798507237988",
        "channel": "backend",
        "title": "Versión 0.0.489",
        "changes": [
            {
                "scope": "backend",
                "message": "Se quita la autorización de crédito"
            }
        ],
        "releasedAt": "2026-12-29T01:20:37.988Z"
    },
    {
        "releaseKey": "frontend:0.0.529:0.0.529-1798507572104",
        "version": "0.0.529",
        "buildId": "0.0.529-1798507572104",
        "channel": "frontend",
        "title": "Versión 0.0.529",
        "changes": [
            {
                "scope": "frontend",
                "message": "Facturar remisiones: toda remisión entregada lleva su folio RE consecutivo, en la lista y en el PDF. Las que siguen preparándose dicen «Aún no sale».",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-29T01:26:12.104Z"
    },
    {
        "releaseKey": "backend:0.0.490:0.0.490-backend-1798507612526",
        "version": "0.0.490",
        "buildId": "0.0.490-backend-1798507612526",
        "channel": "backend",
        "title": "Versión 0.0.490",
        "changes": [
            {
                "scope": "backend",
                "message": "Folio RE en todas las remisiones entregadas"
            }
        ],
        "releasedAt": "2026-12-29T01:26:52.526Z"
    },
    {
        "releaseKey": "frontend:0.0.530:0.0.530-1798508520675",
        "version": "0.0.530",
        "buildId": "0.0.530-1798508520675",
        "channel": "frontend",
        "title": "Versión 0.0.530",
        "changes": [
            {
                "scope": "frontend",
                "message": "Formatos de documentos: cada razón social elige cómo imprime sus remisiones, con vista previa. Nuevo formato con pagaré, copias, color y lema.",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "frontend",
                "message": "Facturar remisiones muestra solo las que ya tienen folio RE; las órdenes que no han salido entran cuando salen.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-29T01:42:00.675Z"
    },
    {
        "releaseKey": "backend:0.0.491:0.0.491-backend-1798508563022",
        "version": "0.0.491",
        "buildId": "0.0.491-backend-1798508563022",
        "channel": "backend",
        "title": "Versión 0.0.491",
        "changes": [
            {
                "scope": "backend",
                "message": "Formatos de documentos por razón social y Facturar remisiones solo con RE"
            }
        ],
        "releasedAt": "2026-12-29T01:42:43.022Z"
    },
    {
        "releaseKey": "frontend:0.0.531:0.0.531-1798509067960",
        "version": "0.0.531",
        "buildId": "0.0.531-1798509067960",
        "channel": "frontend",
        "title": "Versión 0.0.531",
        "changes": [
            {
                "scope": "frontend",
                "message": "Al abrir una remisión, factura o complemento, el botón queda en espera: varios clics ya no abren varios recuadros.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            }
        ],
        "releasedAt": "2026-12-29T01:51:07.960Z"
    },
    {
        "releaseKey": "backend:0.0.492:0.0.492-backend-1798509110286",
        "version": "0.0.492",
        "buildId": "0.0.492-backend-1798509110286",
        "channel": "backend",
        "title": "Versión 0.0.492",
        "changes": [
            {
                "scope": "backend",
                "message": "Un solo visor de PDF aunque se den muchos clics"
            }
        ],
        "releasedAt": "2026-12-29T01:51:50.286Z"
    },
    {
        "releaseKey": "frontend:0.0.533:0.0.533-1798544000233",
        "version": "0.0.533",
        "buildId": "0.0.533-1798544000233",
        "channel": "frontend",
        "title": "Versión 0.0.533",
        "changes": [
            {
                "scope": "frontend",
                "message": "Contabilidad estrena «Cierre del mes»: qué falta antes de declarar, cuánto sale de IVA, ISR y retenciones, y cuándo vence cada declaración.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Descarga el catálogo y la balanza en XML para el Buzón Tributario y el archivo de la DIOT, listos para subir al SAT.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Sube los XML de tus gastos y queda una póliza en borrador por factura; recuerda la cuenta que usaste con cada proveedor.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Las pólizas pueden prepararse solas cada noche (se enciende en Configuración) y las fijas, como renta o nómina, se repiten cada mes.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            }
        ],
        "releasedAt": "2026-12-29T11:33:20.233Z"
    },
    {
        "releaseKey": "backend:0.0.493:0.0.493-backend-1798544036054",
        "version": "0.0.493",
        "buildId": "0.0.493-backend-1798544036054",
        "channel": "backend",
        "title": "Versión 0.0.493",
        "changes": [
            {
                "scope": "backend",
                "message": "Contabilidad: cierre del mes, archivos para el SAT, gastos por XML y pólizas automáticas"
            },
            {
                "scope": "backend",
                "message": "Unidad externa en el catálogo y carta porte del transportista en el viaje"
            }
        ],
        "releasedAt": "2026-12-29T11:33:56.054Z"
    },
    {
        "releaseKey": "frontend:0.0.534:0.0.534-1798544887752",
        "version": "0.0.534",
        "buildId": "0.0.534-1798544887752",
        "channel": "frontend",
        "title": "Versión 0.0.534",
        "changes": [
            {
                "scope": "frontend",
                "message": "Lo que se repone al cliente sale con su propia N, generada sola al cerrar el retorno, y se imprime solo con esos productos.",
                "module": "logistics",
                "moduleLabel": "Logística"
            },
            {
                "scope": "backend",
                "message": "Dos personas ya no pueden generar dos facturas o dos remisiones de la misma orden al mismo tiempo.",
                "module": "logistics",
                "moduleLabel": "Logística"
            },
            {
                "scope": "backend",
                "message": "Al verificar con faltantes, la orden por lo que faltó vuelve a crearse sin pedir fecha de entrega.",
                "module": "logistics",
                "moduleLabel": "Logística"
            },
            {
                "scope": "backend",
                "message": "Solo el equipo del almacén o quien coordina la Mesa puede surtir; quien verifica ya no cierra ese paso.",
                "module": "logistics",
                "moduleLabel": "Logística"
            },
            {
                "scope": "backend",
                "message": "Un pago o una factura con complemento vigente ya no se puede borrar ni cancelar hasta cancelar el complemento.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "backend",
                "message": "El crédito vence el día correcto aunque la venta se capture por la tarde, y una remisión se factura antes de cobrarse.",
                "module": "accounting",
                "moduleLabel": "Cobranza y pagos"
            },
            {
                "scope": "backend",
                "message": "Al cancelar una orden ya cargada, sale sola del viaje para que las demás puedan salir. No se guardan órdenes sin productos.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-29T11:48:07.752Z"
    },
    {
        "releaseKey": "backend:0.0.494:0.0.494-backend-1798544922648",
        "version": "0.0.494",
        "buildId": "0.0.494-backend-1798544922648",
        "channel": "backend",
        "title": "Versión 0.0.494",
        "changes": [
            {
                "scope": "backend",
                "message": "Reposiciones con su propia N, candados de factura, CEP, cobranza y viaje, y faltantes al verificar"
            }
        ],
        "releasedAt": "2026-12-29T11:48:42.648Z"
    },
    {
        "releaseKey": "frontend:0.0.535:0.0.535-1798572283870",
        "version": "0.0.535",
        "buildId": "0.0.535-1798572283870",
        "channel": "frontend",
        "title": "Versión 0.0.535",
        "changes": [
            {
                "scope": "frontend",
                "message": "Las facturas de proveedores llegan solas del SAT: se conecta la empresa con su e.firma y solo se confirma a qué gasto va cada una",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Cierre del mes con instrucciones arriba; cada aviso explica qué significa y cómo se corrige",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Nueva pestaña «Cómo funciona»: guía visual de la contabilidad paso a paso",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Pólizas del mes en XML para cuando el SAT las pide en una revisión, devolución o compensación",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Los textos de Contabilidad usan nombres completos en lugar de siglas",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            }
        ],
        "releasedAt": "2026-12-29T19:24:43.870Z"
    },
    {
        "releaseKey": "backend:0.0.495:0.0.495-backend-1798572315567",
        "version": "0.0.495",
        "buildId": "0.0.495-backend-1798572315567",
        "channel": "backend",
        "title": "Versión 0.0.495",
        "changes": [
            {
                "scope": "backend",
                "message": "Contabilidad: facturas de proveedores desde el SAT, pólizas en XML, cierre explicado y guía visual"
            }
        ],
        "releasedAt": "2026-12-29T19:25:15.567Z"
    },
    {
        "releaseKey": "frontend:0.0.536:0.0.536-1798572662344",
        "version": "0.0.536",
        "buildId": "0.0.536-1798572662344",
        "channel": "frontend",
        "title": "Versión 0.0.536",
        "changes": [
            {
                "scope": "frontend",
                "message": "La guía de Contabilidad y el cierre se explican en lenguaje sencillo, con ejemplos de los impuestos y las fechas del SAT",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            }
        ],
        "releasedAt": "2026-12-29T19:31:02.344Z"
    },
    {
        "releaseKey": "backend:0.0.496:0.0.496-backend-1798572692368",
        "version": "0.0.496",
        "buildId": "0.0.496-backend-1798572692368",
        "channel": "backend",
        "title": "Versión 0.0.496",
        "changes": [
            {
                "scope": "backend",
                "message": "Contabilidad: guía y cierre en lenguaje sencillo"
            }
        ],
        "releasedAt": "2026-12-29T19:31:32.368Z"
    },
    {
        "releaseKey": "frontend:0.0.537:0.0.537-1798574325452",
        "version": "0.0.537",
        "buildId": "0.0.537-1798574325452",
        "channel": "frontend",
        "title": "Versión 0.0.537",
        "changes": [
            {
                "scope": "frontend",
                "message": "Las unidades de un producto aceptan equivalencias con decimales: una caja puede traer 9.4 kg. Antes solo se podían números enteros.",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-29T19:58:45.452Z"
    },
    {
        "releaseKey": "backend:0.0.497:0.0.497-backend-1798574368784",
        "version": "0.0.497",
        "buildId": "0.0.497-backend-1798574368784",
        "channel": "backend",
        "title": "Versión 0.0.497",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-29T19:59:28.784Z"
    },
    {
        "releaseKey": "frontend:0.0.538:0.0.538-1798574499727",
        "version": "0.0.538",
        "buildId": "0.0.538-1798574499727",
        "channel": "frontend",
        "title": "Versión 0.0.538",
        "changes": [
            {
                "scope": "frontend",
                "message": "Punto de venta: al activar el flete en un producto, el botón «Agregar flete» ya sale sin tener que salir y volver a entrar",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "product_freight"
                ]
            }
        ],
        "releasedAt": "2026-12-29T20:01:39.727Z"
    },
    {
        "releaseKey": "backend:0.0.498:0.0.498-backend-1798574530211",
        "version": "0.0.498",
        "buildId": "0.0.498-backend-1798574530211",
        "channel": "backend",
        "title": "Versión 0.0.498",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-29T20:02:10.211Z"
    },
    {
        "releaseKey": "frontend:0.0.540:0.0.540-1798580801545",
        "version": "0.0.540",
        "buildId": "0.0.540-1798580801545",
        "channel": "frontend",
        "title": "Versión 0.0.540",
        "changes": [
            {
                "scope": "frontend",
                "message": "Cada cuenta, total y columna de Contabilidad tiene una «i» que explica qué es, en palabras sencillas. Pasa el mouse o tócala.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            }
        ],
        "releasedAt": "2026-12-29T21:46:41.545Z"
    },
    {
        "releaseKey": "backend:0.0.499:0.0.499-backend-1798580832455",
        "version": "0.0.499",
        "buildId": "0.0.499-backend-1798580832455",
        "channel": "backend",
        "title": "Versión 0.0.499",
        "changes": [
            {
                "scope": "backend",
                "message": "Contabilidad: explicación de cada concepto con una «i»"
            },
            {
                "scope": "backend",
                "message": "Ajustes de inventario: módulo propio (UNIQUE module_id+action)"
            },
            {
                "scope": "backend",
                "message": "Inventario: ajustes AJI (entrada manual y reclasificación con autorización)"
            },
            {
                "scope": "backend",
                "message": "Productos: catálogo único de Verdulería documentado"
            }
        ],
        "releasedAt": "2026-12-29T21:47:12.455Z"
    },
    {
        "releaseKey": "frontend:0.0.541:0.0.541-1798580929015",
        "version": "0.0.541",
        "buildId": "0.0.541-1798580929015",
        "channel": "frontend",
        "title": "Versión 0.0.541",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-29T21:48:49.015Z"
    },
    {
        "releaseKey": "backend:0.0.500:0.0.500-backend-1798580959130",
        "version": "0.0.500",
        "buildId": "0.0.500-backend-1798580959130",
        "channel": "backend",
        "title": "Versión 0.0.500",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-29T21:49:19.130Z"
    },
    {
        "releaseKey": "frontend:0.0.542:0.0.542-1798583529628",
        "version": "0.0.542",
        "buildId": "0.0.542-1798583529628",
        "channel": "frontend",
        "title": "Versión 0.0.542",
        "changes": [
            {
                "scope": "frontend",
                "message": "Folios por razón social: órdenes, compras, cotizaciones, inventario, remisiones y facturas llevan una cuenta por cada una. Se enciende en Razones sociales.",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-29T22:32:09.628Z"
    },
    {
        "releaseKey": "backend:0.0.501:0.0.501-backend-1798583559854",
        "version": "0.0.501",
        "buildId": "0.0.501-backend-1798583559854",
        "channel": "backend",
        "title": "Versión 0.0.501",
        "changes": [
            {
                "scope": "backend",
                "message": "Folios por razón social: regla por organización, series RE/CN/CR/N y pantalla"
            }
        ],
        "releasedAt": "2026-12-29T22:32:39.854Z"
    },
    {
        "releaseKey": "frontend:0.0.543:0.0.543-1798586969841",
        "version": "0.0.543",
        "buildId": "0.0.543-1798586969841",
        "channel": "frontend",
        "title": "Versión 0.0.543",
        "changes": [
            {
                "scope": "frontend",
                "message": "Agente de IA en Contabilidad: pregunta por cuentas, clientes, impuestos y qué falta para cerrar; prepara y cambia pólizas. No toca meses cerrados ni ya presentados.",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad"
            },
            {
                "scope": "frontend",
                "message": "Agente de IA en listas de precio: precio, últimas compras, costo y precio recomendado de un producto; cambia precios en el borrador y publica al confirmar.",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-29T23:29:29.841Z"
    },
    {
        "releaseKey": "backend:0.0.502:0.0.502-backend-1798587004388",
        "version": "0.0.502",
        "buildId": "0.0.502-backend-1798587004388",
        "channel": "backend",
        "title": "Versión 0.0.502",
        "changes": [
            {
                "scope": "backend",
                "message": "Agente de IA en Contabilidad y en actualización de precios"
            }
        ],
        "releasedAt": "2026-12-29T23:30:04.388Z"
    },
    {
        "releaseKey": "frontend:0.0.544:0.0.544-1798587531088",
        "version": "0.0.544",
        "buildId": "0.0.544-1798587531088",
        "channel": "frontend",
        "title": "Versión 0.0.544",
        "changes": [
            {
                "scope": "backend",
                "message": "Actualización de precios: un precio nuevo en una lista toma el IVA o IEPS que el producto ya usa en sus otras listas.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            }
        ],
        "releasedAt": "2026-12-29T23:38:51.088Z"
    },
    {
        "releaseKey": "backend:0.0.503:0.0.503-backend-1798587562151",
        "version": "0.0.503",
        "buildId": "0.0.503-backend-1798587562151",
        "channel": "backend",
        "title": "Versión 0.0.503",
        "changes": [
            {
                "scope": "backend",
                "message": "Precios: un precio nuevo toma el impuesto del producto"
            }
        ],
        "releasedAt": "2026-12-29T23:39:22.151Z"
    },
    {
        "releaseKey": "frontend:0.0.545:0.0.545-1798593573526",
        "version": "0.0.545",
        "buildId": "0.0.545-1798593573526",
        "channel": "frontend",
        "title": "Versión 0.0.545",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de precios: puede haber varios borradores a la vez, sin repetir lista, y cada uno muestra solo los productos con precio en sus listas.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Envío de listas: ya no depende de un borrador. Todas las listas activas salen siempre con los precios en uso para descargar o enviar por correo.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Envío de listas: con IA indicas cómo quieres el PDF o Excel de una lista o de un cliente, y puedes adjuntar un archivo de ejemplo.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "backend",
                "message": "Envío de listas: corregido el correo a clientes registrados, que se rechazaba.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            }
        ],
        "releasedAt": "2026-12-30T01:19:33.526Z"
    },
    {
        "releaseKey": "backend:0.0.504:0.0.504-backend-1798593608770",
        "version": "0.0.504",
        "buildId": "0.0.504-backend-1798593608770",
        "channel": "backend",
        "title": "Versión 0.0.504",
        "changes": [
            {
                "scope": "backend",
                "message": "Listas de precio: varios borradores, envío fijo y formato con IA"
            }
        ],
        "releasedAt": "2026-12-30T01:20:08.770Z"
    },
    {
        "releaseKey": "frontend:0.0.546:0.0.546-1798594942669",
        "version": "0.0.546",
        "buildId": "0.0.546-1798594942669",
        "channel": "frontend",
        "title": "Versión 0.0.546",
        "changes": [
            {
                "scope": "frontend",
                "message": "Listas de precio: al publicar un borrador puedes elegir fecha y hora y los precios cambian solos en ese momento.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Listas de precio: la hoja ya no se estira y la unidad (kilo, caja) queda junto al precio.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Preguntar a la IA abre a un lado sin tapar la pantalla y la lista se actualiza sola al aplicar un cambio.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_updates"
                ]
            },
            {
                "scope": "frontend",
                "message": "Encabezados más limpios: se quitó el texto gris junto al título en todas las pantallas.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-30T01:42:22.669Z"
    },
    {
        "releaseKey": "backend:0.0.505:0.0.505-backend-1798594975320",
        "version": "0.0.505",
        "buildId": "0.0.505-backend-1798594975320",
        "channel": "backend",
        "title": "Versión 0.0.505",
        "changes": [
            {
                "scope": "backend",
                "message": "Listas de precio: programar fecha y hora de entrada en vigor"
            }
        ],
        "releasedAt": "2026-12-30T01:42:55.320Z"
    },
    {
        "releaseKey": "frontend:0.0.547:0.0.547-1798596714686",
        "version": "0.0.547",
        "buildId": "0.0.547-1798596714686",
        "channel": "frontend",
        "title": "Versión 0.0.547",
        "changes": [
            {
                "scope": "frontend",
                "message": "El precio sale de la lista asignada al cliente y se ve el nombre de la lista. Nueva ventana con las últimas 10 compras del cliente de ese producto.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "La búsqueda encuentra productos aunque falte o cambie una letra, y ya no borra los espacios al escribir.",
                "module": "products",
                "moduleLabel": "Productos"
            },
            {
                "scope": "frontend",
                "message": "La IA propone clientes con nombre parecido cuando no encuentra el exacto. El chat es más angosto y sus líneas coinciden con la página.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            },
            {
                "scope": "frontend",
                "message": "Cambia el producto de un renglón sin quitarlo y agregarlo de nuevo; conserva cantidad y nota.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "La barra para buscar productos se queda visible al crear o editar órdenes largas.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Nueva columna con la fecha de entrega en la lista de órdenes.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-30T02:11:54.686Z"
    },
    {
        "releaseKey": "backend:0.0.506:0.0.506-backend-1798596748445",
        "version": "0.0.506",
        "buildId": "0.0.506-backend-1798596748445",
        "channel": "backend",
        "title": "Versión 0.0.506",
        "changes": [
            {
                "scope": "backend",
                "message": "Compras del cliente por producto, búsquedas tolerantes a errores y regla de fecha de entrega"
            }
        ],
        "releasedAt": "2026-12-30T02:12:28.445Z"
    },
    {
        "releaseKey": "frontend:0.0.548:0.0.548-1798647056658",
        "version": "0.0.548",
        "buildId": "0.0.548-1798647056658",
        "channel": "frontend",
        "title": "Versión 0.0.548",
        "changes": [
            {
                "scope": "frontend",
                "message": "La orden de venta o cotización que estás capturando se puede sacar a su propia ventana para moverla y ver el sistema al mismo tiempo.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Crear orden con IA se adapta a pantallas chicas y con zoom: chat y orden lado a lado, o en pestañas cuando no caben.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Corte sin contar el fondo; ticket con pesos, dólares y total global; ventas y anticipos separados; y solicitudes de cancelación que autoriza el gerente en Caja",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "advance_payments"
                ]
            },
            {
                "scope": "frontend",
                "message": "En la venta, «Solicitar cancelación» cuando la organización pide autorización para cancelar",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Punto de venta: nueva opción «Autorizar cancelaciones», apagada de inicio",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-30T16:10:56.658Z"
    },
    {
        "releaseKey": "backend:0.0.507:0.0.507-backend-1798647100218",
        "version": "0.0.507",
        "buildId": "0.0.507-backend-1798647100218",
        "channel": "backend",
        "title": "Versión 0.0.507",
        "changes": [
            {
                "scope": "backend",
                "message": "Corte sin fondo, ticket con total global y cancelaciones con autorización"
            }
        ],
        "releasedAt": "2026-12-30T16:11:40.218Z"
    },
    {
        "releaseKey": "frontend:0.0.549:0.0.549-1798657805545",
        "version": "0.0.549",
        "buildId": "0.0.549-1798657805545",
        "channel": "frontend",
        "title": "Versión 0.0.549",
        "changes": [
            {
                "scope": "frontend",
                "message": "Roles y permisos: asistente de accesos para Dirección: pregunta qué puede hacer cada persona y pide cambios con tus palabras. Se abre con tu contraseña, se cierra solo y nada se guarda sin confirmarlo.",
                "module": "settings",
                "moduleLabel": "Configuración",
                "requires": [
                    "access_assistant"
                ]
            },
            {
                "scope": "frontend",
                "message": "Roles y permisos: pantalla renovada como Usuarios: botón de regreso y una sola barra con búsqueda, filtros y Guardar.",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "frontend",
                "message": "Roles y permisos: cambiar el nombre de un rol ya no le quita sus permisos.",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-30T19:10:05.545Z"
    },
    {
        "releaseKey": "backend:0.0.508:0.0.508-backend-1798657843180",
        "version": "0.0.508",
        "buildId": "0.0.508-backend-1798657843180",
        "channel": "backend",
        "title": "Versión 0.0.508",
        "changes": [
            {
                "scope": "backend",
                "message": "Asistente de accesos para Dirección y pantalla de roles con una sola barra"
            }
        ],
        "releasedAt": "2026-12-30T19:10:43.180Z"
    },
    {
        "releaseKey": "frontend:0.0.550:0.0.550-1798662529224",
        "version": "0.0.550",
        "buildId": "0.0.550-1798662529224",
        "channel": "frontend",
        "title": "Versión 0.0.550",
        "changes": [
            {
                "scope": "frontend",
                "message": "Al bajar por los productos de una orden, los títulos de las columnas se quedan fijos arriba.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-30T20:28:49.224Z"
    },
    {
        "releaseKey": "backend:0.0.509:0.0.509-backend-1798662566369",
        "version": "0.0.509",
        "buildId": "0.0.509-backend-1798662566369",
        "channel": "backend",
        "title": "Versión 0.0.509",
        "changes": [
            {
                "scope": "backend",
                "message": "Cabeceras fijas en los productos de la orden de venta"
            }
        ],
        "releasedAt": "2026-12-30T20:29:26.369Z"
    },
    {
        "releaseKey": "frontend:0.0.551:0.0.551-1798663630946",
        "version": "0.0.551",
        "buildId": "0.0.551-1798663630946",
        "channel": "frontend",
        "title": "Versión 0.0.551",
        "changes": [
            {
                "scope": "frontend",
                "message": "Órdenes, pagos y facturas respetan los permisos de cada rol: sin permiso no aparece el botón y el servidor no deja hacerlo.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-30T20:47:10.946Z"
    },
    {
        "releaseKey": "backend:0.0.510:0.0.510-backend-1798663671107",
        "version": "0.0.510",
        "buildId": "0.0.510-backend-1798663671107",
        "channel": "backend",
        "title": "Versión 0.0.510",
        "changes": [
            {
                "scope": "backend",
                "message": "Permisos por rol en órdenes de venta, pagos y facturas"
            }
        ],
        "releasedAt": "2026-12-30T20:47:51.107Z"
    },
    {
        "releaseKey": "frontend:0.0.552:0.0.552-1798665080329",
        "version": "0.0.552",
        "buildId": "0.0.552-1798665080329",
        "channel": "frontend",
        "title": "Versión 0.0.552",
        "changes": [
            {
                "scope": "frontend",
                "message": "Órdenes y cotizaciones: cada producto se puede vender en todas sus unidades (kilo, mazo, docena, caja), con el precio que le toca a cada una.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Crear orden con IA: lee las notas generales del pedido y respeta la unidad que pidió el cliente.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Al crear una orden, los títulos de las columnas se quedan fijos arriba al bajar por los productos.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            },
            {
                "scope": "frontend",
                "message": "Crear orden en ventana aparte: al hacerla chica los productos salen en renglones compactos y caben varios a la vista.",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-30T21:11:20.329Z"
    },
    {
        "releaseKey": "backend:0.0.511:0.0.511-backend-1798665120149",
        "version": "0.0.511",
        "buildId": "0.0.511-backend-1798665120149",
        "channel": "backend",
        "title": "Versión 0.0.511",
        "changes": [
            {
                "scope": "backend",
                "message": "Unidades por producto, notas con IA y ventana compacta en órdenes de venta"
            }
        ],
        "releasedAt": "2026-12-30T21:12:00.149Z"
    },
    {
        "releaseKey": "frontend:0.0.553:0.0.553-1798673996855",
        "version": "0.0.553",
        "buildId": "0.0.553-1798673996855",
        "channel": "frontend",
        "title": "Versión 0.0.553",
        "changes": [
            {
                "scope": "frontend",
                "message": "Proveedores y órdenes de compra abren rápido aunque el catálogo tenga miles de proveedores. En las listas se busca por nombre o RFC.",
                "module": "vendors",
                "moduleLabel": "Proveedores"
            }
        ],
        "releasedAt": "2026-12-30T23:39:56.855Z"
    },
    {
        "releaseKey": "backend:0.0.512:0.0.512-backend-1798674041653",
        "version": "0.0.512",
        "buildId": "0.0.512-backend-1798674041653",
        "channel": "backend",
        "title": "Versión 0.0.512",
        "changes": [
            {
                "scope": "backend",
                "message": "Proveedores: listas rápidas con catálogos de miles"
            }
        ],
        "releasedAt": "2026-12-30T23:40:41.653Z"
    },
    {
        "releaseKey": "frontend:0.0.554:0.0.554-1798674161898",
        "version": "0.0.554",
        "buildId": "0.0.554-1798674161898",
        "channel": "frontend",
        "title": "Versión 0.0.554",
        "changes": [
            {
                "scope": "frontend",
                "message": "Si subes la factura de otro cliente, el sistema avisa de quién es y la pone en su orden con un clic",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "sales-orders"
                ]
            },
            {
                "scope": "frontend",
                "message": "Si subes la factura de otro proveedor, el sistema avisa de quién es y la pone en su compra. La misma factura ya no entra dos veces",
                "module": "purchase-orders",
                "moduleLabel": "Órdenes de compra",
                "requires": [
                    "purchase-orders"
                ]
            },
            {
                "scope": "frontend",
                "message": "Bancos: sube el estado de cuenta en Excel o PDF y ve qué movimientos tienen póliza, cuáles faltan y crea las que falten",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general-ledger"
                ]
            },
            {
                "scope": "frontend",
                "message": "Por pagar: lo que se le debe a cada proveedor por días de atraso, su estado de cuenta y las facturas de contado sin pagar",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general-ledger"
                ]
            },
            {
                "scope": "frontend",
                "message": "Devolución de IVA: junta póliza, factura, complemento y comprobante de cada pago del mes y descárgalos en un ZIP",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general-ledger"
                ]
            },
            {
                "scope": "frontend",
                "message": "Facturas recibidas muestra cuánto facturaste y cuánto te facturaron en el mes, por tipo",
                "module": "general-ledger",
                "moduleLabel": "Contabilidad",
                "requires": [
                    "general-ledger"
                ]
            },
            {
                "scope": "frontend",
                "message": "Lee la carátula del banco del proveedor y llena su cuenta y CLABE para que solo las revises",
                "module": "vendors",
                "moduleLabel": "Proveedores",
                "requires": [
                    "vendors"
                ]
            }
        ],
        "releasedAt": "2026-12-30T23:42:41.898Z"
    },
    {
        "releaseKey": "backend:0.0.513:0.0.513-backend-1798674206666",
        "version": "0.0.513",
        "buildId": "0.0.513-backend-1798674206666",
        "channel": "backend",
        "title": "Versión 0.0.513",
        "changes": [
            {
                "scope": "backend",
                "message": "Contabilidad: bancos, por pagar y devolución de IVA; aviso de factura de otro cliente o proveedor"
            }
        ],
        "releasedAt": "2026-12-30T23:43:26.666Z"
    },
    {
        "releaseKey": "frontend:0.0.555:0.0.555-1798675008147",
        "version": "0.0.555",
        "buildId": "0.0.555-1798675008147",
        "channel": "frontend",
        "title": "Versión 0.0.555",
        "changes": [
            {
                "scope": "frontend",
                "message": "Crear orden con IA usa la unidad de la lista de precios del cliente, no la del documento. Si pidió en otra, el renglón lo avisa para revisar la cantidad",
                "module": "sales-orders",
                "moduleLabel": "Órdenes de venta",
                "requires": [
                    "sales-orders"
                ]
            },
            {
                "scope": "frontend",
                "message": "Al volver de un cliente, la lista conserva tu búsqueda, filtros, orden y página",
                "module": "customers",
                "moduleLabel": "Clientes",
                "requires": [
                    "customers"
                ]
            }
        ],
        "releasedAt": "2026-12-30T23:56:48.147Z"
    },
    {
        "releaseKey": "backend:0.0.514:0.0.514-backend-1798675053201",
        "version": "0.0.514",
        "buildId": "0.0.514-backend-1798675053201",
        "channel": "backend",
        "title": "Versión 0.0.514",
        "changes": [
            {
                "scope": "backend",
                "message": "Unidad de la lista del cliente en órdenes con IA; la lista de clientes conserva la búsqueda"
            }
        ],
        "releasedAt": "2026-12-30T23:57:33.201Z"
    }
];
//# sourceMappingURL=releases.generated.js.map