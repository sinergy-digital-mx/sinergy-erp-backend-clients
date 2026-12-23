"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SYSTEM_VERSION_RELEASES = void 0;
exports.SYSTEM_VERSION_RELEASES = [
    {
        "releaseKey": "frontend:0.0.407:0.0.407-1797361899810",
        "version": "0.0.407",
        "buildId": "0.0.407-1797361899810",
        "channel": "frontend",
        "title": "Versión 0.0.407",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva opción Vender sin inventario: el punto de venta vende sin revisar ni descontar existencias y el menú oculta Almacén. Activada para La Góndola de la Venecia.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_no_inventory"
                ]
            }
        ],
        "releasedAt": "2026-12-15T19:11:39.810Z"
    },
    {
        "releaseKey": "backend:0.0.373:0.0.373-backend-1797361932640",
        "version": "0.0.373",
        "buildId": "0.0.373-backend-1797361932640",
        "channel": "backend",
        "title": "Versión 0.0.373",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            }
        ],
        "releasedAt": "2026-12-15T19:12:12.640Z"
    },
    {
        "releaseKey": "frontend:0.0.408:0.0.408-1797362909893",
        "version": "0.0.408",
        "buildId": "0.0.408-1797362909893",
        "channel": "frontend",
        "title": "Versión 0.0.408",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva configuración del ticket en Configuración POS › Ticket: se elige qué lleva (nombre, fecha, dirección, productos, pagos, QR, mensaje) por organización, razón social o sucursal, con vista previa. La Góndola de la Venecia queda con ticke",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Ticket: los nombres largos ya no rompen el ticket (el nombre se acomoda a la izquierda y el precio queda alineado a la derecha) y se puede elegir letra en negrita o alta. En impresoras Star la letra sale más gruesa.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-15T19:28:29.893Z"
    },
    {
        "releaseKey": "backend:0.0.374:0.0.374-backend-1797362946732",
        "version": "0.0.374",
        "buildId": "0.0.374-backend-1797362946732",
        "channel": "backend",
        "title": "Versión 0.0.374",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en pos configuration"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-15T19:29:06.732Z"
    },
    {
        "releaseKey": "frontend:0.0.409:0.0.409-1797376894956",
        "version": "0.0.409",
        "buildId": "0.0.409-1797376894956",
        "channel": "frontend",
        "title": "Versión 0.0.409",
        "changes": [
            {
                "scope": "frontend",
                "message": "Logística › Choferes: nuevo botón Agregar chofer. Crea al chofer solo con acceso a su portal (sin administrador) y pide licencia y RFC para la carta porte. Los choferes que no tenían rol ya pueden entrar a su portal.",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            },
            {
                "scope": "frontend",
                "message": "Punto de venta en tableta (iPad, Samsung, Android): botones y letra más grandes, carrito más cómodo y la sucursal/vendedor en un solo botón arriba. En computadora se ve igual.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Anticipos ahora es un submódulo que se prende por organización (además de la casilla en cada razón social). Solo Madería lo tiene prendido; a nadie le cambia nada.",
                "module": "quotations",
                "moduleLabel": "Cotizaciones",
                "requires": [
                    "advance_payments"
                ]
            }
        ],
        "releasedAt": "2026-12-15T23:21:34.956Z"
    },
    {
        "releaseKey": "backend:0.0.375:0.0.375-backend-1797376931841",
        "version": "0.0.375",
        "buildId": "0.0.375-backend-1797376931841",
        "channel": "backend",
        "title": "Versión 0.0.375",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en cotizaciones"
            },
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-15T23:22:11.841Z"
    },
    {
        "releaseKey": "frontend:0.0.410:0.0.410-1797378415900",
        "version": "0.0.410",
        "buildId": "0.0.410-1797378415900",
        "channel": "frontend",
        "title": "Versión 0.0.410",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS en tableta: el menú de sucursal y vendedor se ve ordenado (etiqueta arriba, valor abajo, botón Cambiar) y vuelve a mostrar la terminal.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "POS en tableta: se quitó el botón + de las tarjetas; se agrega el producto tocando la tarjeta.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Venta directa sin caja (configurable por organización): Registrar venta la cobra en efectivo e imprime el ticket; sin cortes ni caja. También se puede configurar si el POS abre en cuadrícula o en lista. Activado para La Góndola de la Veneci",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale"
                ]
            },
            {
                "scope": "frontend",
                "message": "POS: botones de categoría arriba de los productos (configurable por organización), el texto ya no se selecciona y en el carrito se puede deslizar a la izquierda para quitar un producto. La Góndola ya tiene sus bebidas por categoría y se qui",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_category_chips"
                ]
            }
        ],
        "releasedAt": "2026-12-15T23:46:55.900Z"
    },
    {
        "releaseKey": "backend:0.0.376:0.0.376-backend-1797378455329",
        "version": "0.0.376",
        "buildId": "0.0.376-backend-1797378455329",
        "channel": "backend",
        "title": "Versión 0.0.376",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en inventario"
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
        "releasedAt": "2026-12-15T23:47:35.329Z"
    },
    {
        "releaseKey": "frontend:0.0.411:0.0.411-1797378713471",
        "version": "0.0.411",
        "buildId": "0.0.411-1797378713471",
        "channel": "frontend",
        "title": "Versión 0.0.411",
        "changes": [
            {
                "scope": "frontend",
                "message": "Corrección: la app se quedaba en blanco al abrir después de la actualización.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-15T23:51:53.471Z"
    },
    {
        "releaseKey": "backend:0.0.377:0.0.377-backend-1797378751567",
        "version": "0.0.377",
        "buildId": "0.0.377-backend-1797378751567",
        "channel": "backend",
        "title": "Versión 0.0.377",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-15T23:52:31.567Z"
    },
    {
        "releaseKey": "frontend:0.0.412:0.0.412-1797379366098",
        "version": "0.0.412",
        "buildId": "0.0.412-1797379366098",
        "channel": "frontend",
        "title": "Versión 0.0.412",
        "changes": [
            {
                "scope": "frontend",
                "message": "La Góndola: IVA 0% en el punto de venta (cobra el precio de lista). Venta directa ya no pide el código de vendedor después de imprimir ni avisa del corte; el menú entra directo a Ventas. Tickets en Android con precios en un solo renglón.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale",
                    "pos_zero_iva"
                ]
            }
        ],
        "releasedAt": "2026-12-16T00:02:46.098Z"
    },
    {
        "releaseKey": "backend:0.0.378:0.0.378-backend-1797379406644",
        "version": "0.0.378",
        "buildId": "0.0.378-backend-1797379406644",
        "channel": "backend",
        "title": "Versión 0.0.378",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T00:03:26.644Z"
    },
    {
        "releaseKey": "frontend:0.0.413:0.0.413-1797379852989",
        "version": "0.0.413",
        "buildId": "0.0.413-1797379852989",
        "channel": "frontend",
        "title": "Versión 0.0.413",
        "changes": [
            {
                "scope": "frontend",
                "message": "Tableta: el botón de sesión del POS muestra solo la sucursal; el vendedor sigue en el menú.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            },
            {
                "scope": "frontend",
                "message": "Tickets: hora de 12 h (am/pm) y, en tableta, el precio de cada producto en un solo renglón. La Góndola: encabezado «La Góndola de Venecia».",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-16T00:10:52.989Z"
    },
    {
        "releaseKey": "backend:0.0.379:0.0.379-backend-1797379891518",
        "version": "0.0.379",
        "buildId": "0.0.379-backend-1797379891518",
        "channel": "backend",
        "title": "Versión 0.0.379",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-16T00:11:31.518Z"
    },
    {
        "releaseKey": "frontend:0.0.414:0.0.414-1797380143468",
        "version": "0.0.414",
        "buildId": "0.0.414-1797380143468",
        "channel": "frontend",
        "title": "Versión 0.0.414",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS: ya no sale «Ocurrió un error en el POS» por cargas que se cortan al volver de imprimir; si una venta falla, el aviso dice el código.",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-16T00:15:43.468Z"
    },
    {
        "releaseKey": "backend:0.0.380:0.0.380-backend-1797380184770",
        "version": "0.0.380",
        "buildId": "0.0.380-backend-1797380184770",
        "channel": "backend",
        "title": "Versión 0.0.380",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T00:16:24.770Z"
    },
    {
        "releaseKey": "frontend:0.0.415:0.0.415-1797381283167",
        "version": "0.0.415",
        "buildId": "0.0.415-1797381283167",
        "channel": "frontend",
        "title": "Versión 0.0.415",
        "changes": [
            {
                "scope": "frontend",
                "message": "Venta directa: Folios muestra todas las ventas del día sin buscar; se quitan Cotizaciones y el botón Cotizar.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale"
                ]
            }
        ],
        "releasedAt": "2026-12-16T00:34:43.167Z"
    },
    {
        "releaseKey": "backend:0.0.381:0.0.381-backend-1797381321974",
        "version": "0.0.381",
        "buildId": "0.0.381-backend-1797381321974",
        "channel": "backend",
        "title": "Versión 0.0.381",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T00:35:21.974Z"
    },
    {
        "releaseKey": "frontend:0.0.416:0.0.416-1797381997552",
        "version": "0.0.416",
        "buildId": "0.0.416-1797381997552",
        "channel": "frontend",
        "title": "Versión 0.0.416",
        "changes": [
            {
                "scope": "frontend",
                "message": "Venta directa: botón Cortes junto a Folios. Inicia un corte, las ventas se suman a él y al cerrarlo se imprime un ticket con todas; puede haber varios cortes en el día y los cerrados se pueden reimprimir.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale"
                ]
            },
            {
                "scope": "frontend",
                "message": "Venta directa: Registrar venta imprime siempre 2 tickets.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale"
                ]
            }
        ],
        "releasedAt": "2026-12-16T00:46:37.552Z"
    },
    {
        "releaseKey": "backend:0.0.382:0.0.382-backend-1797382036740",
        "version": "0.0.382",
        "buildId": "0.0.382-backend-1797382036740",
        "channel": "backend",
        "title": "Versión 0.0.382",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-16T00:47:16.740Z"
    },
    {
        "releaseKey": "frontend:0.0.417:0.0.417-1797382396722",
        "version": "0.0.417",
        "buildId": "0.0.417-1797382396722",
        "channel": "frontend",
        "title": "Versión 0.0.417",
        "changes": [
            {
                "scope": "frontend",
                "message": "Venta directa: cada uno de los 2 tickets sale cortado, y en Folios cada venta tiene botón para ver y reimprimir su ticket.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale"
                ]
            }
        ],
        "releasedAt": "2026-12-16T00:53:16.722Z"
    },
    {
        "releaseKey": "backend:0.0.383:0.0.383-backend-1797382437090",
        "version": "0.0.383",
        "buildId": "0.0.383-backend-1797382437090",
        "channel": "backend",
        "title": "Versión 0.0.383",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T00:53:57.090Z"
    },
    {
        "releaseKey": "frontend:0.0.418:0.0.418-1797382771983",
        "version": "0.0.418",
        "buildId": "0.0.418-1797382771983",
        "channel": "frontend",
        "title": "Versión 0.0.418",
        "changes": [
            {
                "scope": "frontend",
                "message": "Venta directa: la segunda copia del ticket se imprime con un toque al regresar de imprimir (cada una cortada); reimprimir desde Folios saca un solo ticket.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale"
                ]
            }
        ],
        "releasedAt": "2026-12-16T00:59:31.983Z"
    },
    {
        "releaseKey": "backend:0.0.384:0.0.384-backend-1797382812264",
        "version": "0.0.384",
        "buildId": "0.0.384-backend-1797382812264",
        "channel": "backend",
        "title": "Versión 0.0.384",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T01:00:12.264Z"
    },
    {
        "releaseKey": "frontend:0.0.419:0.0.419-1797383190840",
        "version": "0.0.419",
        "buildId": "0.0.419-1797383190840",
        "channel": "frontend",
        "title": "Versión 0.0.419",
        "changes": [
            {
                "scope": "frontend",
                "message": "Folios (venta directa): la tarjeta de cada venta lleva «Ver ticket» y «Copiar a carrito» juntos a la derecha.",
                "module": "pos",
                "moduleLabel": "POS Ventas",
                "requires": [
                    "pos_direct_sale"
                ]
            }
        ],
        "releasedAt": "2026-12-16T01:06:30.840Z"
    },
    {
        "releaseKey": "backend:0.0.385:0.0.385-backend-1797383227751",
        "version": "0.0.385",
        "buildId": "0.0.385-backend-1797383227751",
        "channel": "backend",
        "title": "Versión 0.0.385",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T01:07:07.751Z"
    },
    {
        "releaseKey": "frontend:0.0.420:0.0.420-1797386832969",
        "version": "0.0.420",
        "buildId": "0.0.420-1797386832969",
        "channel": "frontend",
        "title": "Versión 0.0.420",
        "changes": [
            {
                "scope": "frontend",
                "message": "Configuración › Inteligencia artificial: cada empresa pone su proveedor y llave de IA. En Agregar chofer, la IA llena nombre y licencia desde la foto.",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-16T02:07:12.969Z"
    },
    {
        "releaseKey": "backend:0.0.386:0.0.386-backend-1797386869759",
        "version": "0.0.386",
        "buildId": "0.0.386-backend-1797386869759",
        "channel": "backend",
        "title": "Versión 0.0.386",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            }
        ],
        "releasedAt": "2026-12-16T02:07:49.759Z"
    },
    {
        "releaseKey": "frontend:0.0.421:0.0.421-1797453756192",
        "version": "0.0.421",
        "buildId": "0.0.421-1797453756192",
        "channel": "frontend",
        "title": "Versión 0.0.421",
        "changes": [
            {
                "scope": "frontend",
                "message": "Empleados con solo el rol Empleado ya entran directo a su portal (antes salía 'Tu cuenta no tiene módulos asignados').",
                "module": "employees",
                "moduleLabel": "Empleados"
            }
        ],
        "releasedAt": "2026-12-16T20:42:36.192Z"
    },
    {
        "releaseKey": "backend:0.0.387:0.0.387-backend-1797453790389",
        "version": "0.0.387",
        "buildId": "0.0.387-backend-1797453790389",
        "channel": "backend",
        "title": "Versión 0.0.387",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            },
            {
                "scope": "backend",
                "message": "Cambios en empleados"
            }
        ],
        "releasedAt": "2026-12-16T20:43:10.389Z"
    },
    {
        "releaseKey": "frontend:0.0.422:0.0.422-1797456050423",
        "version": "0.0.422",
        "buildId": "0.0.422-1797456050423",
        "channel": "frontend",
        "title": "Versión 0.0.422",
        "changes": [
            {
                "scope": "frontend",
                "message": "Alta de orden de venta y cotización con teclado tipo CONTPAQi: Enter pasa al siguiente campo, foco visible, cliente y productos se buscan solos y después de cantidad y precio regresa al buscador. Verdulería y Maderería ya no ven Tipo de ord",
                "module": "quotations",
                "moduleLabel": "Cotizaciones"
            }
        ],
        "releasedAt": "2026-12-16T21:20:50.423Z"
    },
    {
        "releaseKey": "backend:0.0.388:0.0.388-backend-1797456083266",
        "version": "0.0.388",
        "buildId": "0.0.388-backend-1797456083266",
        "channel": "backend",
        "title": "Versión 0.0.388",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T21:21:23.266Z"
    },
    {
        "releaseKey": "frontend:0.0.423:0.0.423-1797456172568",
        "version": "0.0.423",
        "buildId": "0.0.423-1797456172568",
        "channel": "frontend",
        "title": "Versión 0.0.423",
        "changes": [
            {
                "scope": "frontend",
                "message": "Menú lateral cerrado más angosto (64px) para monitores grandes.",
                "module": "platform",
                "moduleLabel": "Plataforma"
            }
        ],
        "releasedAt": "2026-12-16T21:22:52.568Z"
    },
    {
        "releaseKey": "backend:0.0.389:0.0.389-backend-1797456202814",
        "version": "0.0.389",
        "buildId": "0.0.389-backend-1797456202814",
        "channel": "backend",
        "title": "Versión 0.0.389",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T21:23:22.814Z"
    },
    {
        "releaseKey": "frontend:0.0.424:0.0.424-1797456292361",
        "version": "0.0.424",
        "buildId": "0.0.424-1797456292361",
        "channel": "frontend",
        "title": "Versión 0.0.424",
        "changes": [
            {
                "scope": "frontend",
                "message": "La primera pantalla del alta de orden de venta y cotización quedó en una sola tarjeta, en el orden de captura (fecha, cliente, razón social, sucursal, opciones, notas). Cada empresa sigue decidiendo qué campos ve en Configuración › Órdenes",
                "module": "quotations",
                "moduleLabel": "Cotizaciones"
            }
        ],
        "releasedAt": "2026-12-16T21:24:52.361Z"
    },
    {
        "releaseKey": "backend:0.0.390:0.0.390-backend-1797456324354",
        "version": "0.0.390",
        "buildId": "0.0.390-backend-1797456324354",
        "channel": "backend",
        "title": "Versión 0.0.390",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T21:25:24.354Z"
    },
    {
        "releaseKey": "frontend:0.0.425:0.0.425-1797457389208",
        "version": "0.0.425",
        "buildId": "0.0.425-1797457389208",
        "channel": "frontend",
        "title": "Versión 0.0.425",
        "changes": [
            {
                "scope": "frontend",
                "message": "Planificador: cada orden muestra la hora en que se creó (es la que acomoda) y, si el cliente pidió hora, sale abajo en otro color como opcional. Ya se puede reacomodar seguido en la vista del día y los envíos cuyo viaje ya salió muestran un",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "planner",
                    "shippings",
                    "trucks"
                ]
            },
            {
                "scope": "frontend",
                "message": "Alta de orden de venta y cotización: la razón social siempre arranca seleccionada y la hora de entrega dice que es opcional.",
                "module": "sales",
                "moduleLabel": "Ventas"
            }
        ],
        "releasedAt": "2026-12-16T21:43:09.208Z"
    },
    {
        "releaseKey": "backend:0.0.391:0.0.391-backend-1797457423560",
        "version": "0.0.391",
        "buildId": "0.0.391-backend-1797457423560",
        "channel": "backend",
        "title": "Versión 0.0.391",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en planner"
            }
        ],
        "releasedAt": "2026-12-16T21:43:43.560Z"
    },
    {
        "releaseKey": "frontend:0.0.426:0.0.426-1797458383948",
        "version": "0.0.426",
        "buildId": "0.0.426-1797458383948",
        "channel": "frontend",
        "title": "Versión 0.0.426",
        "changes": [
            {
                "scope": "frontend",
                "message": "Nueva pestaña «Crear orden con IA» en Órdenes de venta: chat con voz y capturas que arma el pedido, busca cada producto en el catálogo, da opciones cuando hay duda y abre el alta ya llena; aprende por cliente. Al abrir el alta, el calendari",
                "module": "sales",
                "moduleLabel": "Ventas"
            }
        ],
        "releasedAt": "2026-12-16T21:59:43.948Z"
    },
    {
        "releaseKey": "backend:0.0.392:0.0.392-backend-1797458430406",
        "version": "0.0.392",
        "buildId": "0.0.392-backend-1797458430406",
        "channel": "backend",
        "title": "Versión 0.0.392",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-16T22:00:30.406Z"
    },
    {
        "releaseKey": "frontend:0.0.427:0.0.427-1797458968751",
        "version": "0.0.427",
        "buildId": "0.0.427-1797458968751",
        "channel": "frontend",
        "title": "Versión 0.0.427",
        "changes": [
            {
                "scope": "frontend",
                "message": "Alta de orden: precio y lista en un solo campo (se llena con la lista y se puede cambiar; dice si es Manual) y la nota como campo chico en el renglón. Crear orden con IA: caja de mensaje rediseñada y buscador de cliente sin doble borde.",
                "module": "sales",
                "moduleLabel": "Ventas"
            }
        ],
        "releasedAt": "2026-12-16T22:09:28.751Z"
    },
    {
        "releaseKey": "backend:0.0.393:0.0.393-backend-1797459004074",
        "version": "0.0.393",
        "buildId": "0.0.393-backend-1797459004074",
        "channel": "backend",
        "title": "Versión 0.0.393",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T22:10:04.074Z"
    },
    {
        "releaseKey": "frontend:0.0.428:0.0.428-1797460239803",
        "version": "0.0.428",
        "buildId": "0.0.428-1797460239803",
        "channel": "frontend",
        "title": "Versión 0.0.428",
        "changes": [
            {
                "scope": "frontend",
                "message": "Crear orden con IA: datos de la orden en el borrador con las reglas de cada empresa (fecha, hora, razón social, sucursal, ruta…), cliente por su nombre con flechas, chat más chico, fotos en grande y acepta PDF y Excel. Alta de orden: Cantid",
                "module": "sales",
                "moduleLabel": "Ventas"
            }
        ],
        "releasedAt": "2026-12-16T22:30:39.803Z"
    },
    {
        "releaseKey": "backend:0.0.394:0.0.394-backend-1797460275591",
        "version": "0.0.394",
        "buildId": "0.0.394-backend-1797460275591",
        "channel": "backend",
        "title": "Versión 0.0.394",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-16T22:31:15.591Z"
    },
    {
        "releaseKey": "frontend:0.0.429:0.0.429-1797461072430",
        "version": "0.0.429",
        "buildId": "0.0.429-1797461072430",
        "channel": "frontend",
        "title": "Versión 0.0.429",
        "changes": [
            {
                "scope": "frontend",
                "message": "Crear orden con IA: cliente y datos de la orden en una sola línea con controles del mismo tamaño, productos con nombre legible y su stock, y la fecha se pone sola si el pedido dice para cuándo.",
                "module": "sales",
                "moduleLabel": "Ventas"
            }
        ],
        "releasedAt": "2026-12-16T22:44:32.430Z"
    },
    {
        "releaseKey": "backend:0.0.395:0.0.395-backend-1797461106597",
        "version": "0.0.395",
        "buildId": "0.0.395-backend-1797461106597",
        "channel": "backend",
        "title": "Versión 0.0.395",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            }
        ],
        "releasedAt": "2026-12-16T22:45:06.597Z"
    },
    {
        "releaseKey": "frontend:0.0.430:0.0.430-1797461414239",
        "version": "0.0.430",
        "buildId": "0.0.430-1797461414239",
        "channel": "frontend",
        "title": "Versión 0.0.430",
        "changes": [
            {
                "scope": "frontend",
                "message": "Crear orden con IA: nota en cada renglón (pasa al alta) y unidad abreviada a la derecha de la cantidad. Alta de orden: Razón social a la derecha de Moneda.",
                "module": "sales",
                "moduleLabel": "Ventas"
            }
        ],
        "releasedAt": "2026-12-16T22:50:14.239Z"
    },
    {
        "releaseKey": "backend:0.0.396:0.0.396-backend-1797461449023",
        "version": "0.0.396",
        "buildId": "0.0.396-backend-1797461449023",
        "channel": "backend",
        "title": "Versión 0.0.396",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-16T22:50:49.023Z"
    },
    {
        "releaseKey": "frontend:0.0.431:0.0.431-1797462874559",
        "version": "0.0.431",
        "buildId": "0.0.431-1797462874559",
        "channel": "frontend",
        "title": "Versión 0.0.431",
        "changes": [
            {
                "scope": "frontend",
                "message": "Órdenes sin stock configurables por empresa (Verdulería encendido): la orden queda Creada y el nuevo proceso en segundo plano «Surtir órdenes en espera» le aparta inventario en orden al llegar (recepción, cancelación de otra orden o cada 10",
                "module": "sales",
                "moduleLabel": "Ventas"
            }
        ],
        "releasedAt": "2026-12-16T23:14:34.559Z"
    },
    {
        "releaseKey": "backend:0.0.397:0.0.397-backend-1797462909979",
        "version": "0.0.397",
        "buildId": "0.0.397-backend-1797462909979",
        "channel": "backend",
        "title": "Versión 0.0.397",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en compras"
            },
            {
                "scope": "backend",
                "message": "Cambios en ventas"
            },
            {
                "scope": "backend",
                "message": "Cambios en background processes"
            }
        ],
        "releasedAt": "2026-12-16T23:15:09.979Z"
    },
    {
        "releaseKey": "frontend:0.0.432:0.0.432-1797464358768",
        "version": "0.0.432",
        "buildId": "0.0.432-1797464358768",
        "channel": "frontend",
        "title": "Versión 0.0.432",
        "changes": [
            {
                "scope": "frontend",
                "message": "Listas de precio por razón social (configurable por empresa; encendido en La Verdulería): al vender solo salen las listas de la razón social de la orden. Nuevo botón Duplicar lista con todos sus precios.",
                "module": "products",
                "moduleLabel": "Productos",
                "requires": [
                    "price_lists_by_fiscal"
                ]
            }
        ],
        "releasedAt": "2026-12-16T23:39:18.768Z"
    },
    {
        "releaseKey": "backend:0.0.398:0.0.398-backend-1797464395074",
        "version": "0.0.398",
        "buildId": "0.0.398-backend-1797464395074",
        "channel": "backend",
        "title": "Versión 0.0.398",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en clientes"
            },
            {
                "scope": "backend",
                "message": "Cambios en inventario"
            },
            {
                "scope": "backend",
                "message": "Cambios en price updates"
            },
            {
                "scope": "backend",
                "message": "Cambios en productos"
            },
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            }
        ],
        "releasedAt": "2026-12-16T23:39:55.074Z"
    },
    {
        "releaseKey": "frontend:0.0.433:0.0.433-1797475085855",
        "version": "0.0.433",
        "buildId": "0.0.433-1797475085855",
        "channel": "frontend",
        "title": "Versión 0.0.433",
        "changes": [
            {
                "scope": "frontend",
                "message": "Listas de precio: modal más ancho, tabla en columnas (número, lista, razón social, precio, márgenes, estado) y filtro por razón social",
                "module": "products",
                "moduleLabel": "Productos"
            }
        ],
        "releasedAt": "2026-12-17T02:38:05.855Z"
    },
    {
        "releaseKey": "backend:0.0.399:0.0.399-backend-1797475131399",
        "version": "0.0.399",
        "buildId": "0.0.399-backend-1797475131399",
        "channel": "backend",
        "title": "Versión 0.0.399",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-17T02:38:51.399Z"
    },
    {
        "releaseKey": "frontend:0.0.434:0.0.434-1797536364341",
        "version": "0.0.434",
        "buildId": "0.0.434-1797536364341",
        "channel": "frontend",
        "title": "Versión 0.0.434",
        "changes": [
            {
                "scope": "frontend",
                "message": "Asistente IA central (Maderería y Vexia): chat que consulta ventas, órdenes, clientes, productos y choferes según permisos; prepara alta de chofer desde la licencia y abre Crear orden con IA",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-17T19:39:24.341Z"
    },
    {
        "releaseKey": "backend:0.0.400:0.0.400-backend-1797536402519",
        "version": "0.0.400",
        "buildId": "0.0.400-backend-1797536402519",
        "channel": "backend",
        "title": "Versión 0.0.400",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            }
        ],
        "releasedAt": "2026-12-17T19:40:02.519Z"
    },
    {
        "releaseKey": "frontend:0.0.435:0.0.435-1797538869985",
        "version": "0.0.435",
        "buildId": "0.0.435-1797538869985",
        "channel": "frontend",
        "title": "Versión 0.0.435",
        "changes": [
            {
                "scope": "frontend",
                "message": "Carta porte: el domicilio fiscal del receptor usa el código postal fiscal de la razón social (nuevo campo en Razones sociales); los viajes desde Rosarito ya no se rechazan (CFDI40147)",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-17T20:21:09.985Z"
    },
    {
        "releaseKey": "backend:0.0.401:0.0.401-backend-1797538907833",
        "version": "0.0.401",
        "buildId": "0.0.401-backend-1797538907833",
        "channel": "backend",
        "title": "Versión 0.0.401",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en facturación"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-17T20:21:47.833Z"
    },
    {
        "releaseKey": "frontend:0.0.436:0.0.436-1797539576077",
        "version": "0.0.436",
        "buildId": "0.0.436-1797539576077",
        "channel": "frontend",
        "title": "Versión 0.0.436",
        "changes": [
            {
                "scope": "frontend",
                "message": "Asistente IA: respuestas con negritas y listas (sin asteriscos) y solo para administradores",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-17T20:32:56.077Z"
    },
    {
        "releaseKey": "backend:0.0.402:0.0.402-backend-1797539612819",
        "version": "0.0.402",
        "buildId": "0.0.402-backend-1797539612819",
        "channel": "backend",
        "title": "Versión 0.0.402",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            }
        ],
        "releasedAt": "2026-12-17T20:33:32.819Z"
    },
    {
        "releaseKey": "frontend:0.0.437:0.0.437-1797540764628",
        "version": "0.0.437",
        "buildId": "0.0.437-1797540764628",
        "channel": "frontend",
        "title": "Versión 0.0.437",
        "changes": [
            {
                "scope": "frontend",
                "message": "Asistente IA: también para roles de administrador como Dirección (Maderería)",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-17T20:52:44.628Z"
    },
    {
        "releaseKey": "backend:0.0.403:0.0.403-backend-1797540802803",
        "version": "0.0.403",
        "buildId": "0.0.403-backend-1797540802803",
        "channel": "backend",
        "title": "Versión 0.0.403",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en accesos y permisos"
            }
        ],
        "releasedAt": "2026-12-17T20:53:22.803Z"
    },
    {
        "releaseKey": "frontend:0.0.438:0.0.438-1797542501074",
        "version": "0.0.438",
        "buildId": "0.0.438-1797542501074",
        "channel": "frontend",
        "title": "Versión 0.0.438",
        "changes": [
            {
                "scope": "frontend",
                "message": "Descargas en PDF (carta porte y demás): si cambiaron los permisos, la sesión se renueva sola en lugar de marcar Unauthorized",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-17T21:21:41.074Z"
    },
    {
        "releaseKey": "backend:0.0.404:0.0.404-backend-1797542538690",
        "version": "0.0.404",
        "buildId": "0.0.404-backend-1797542538690",
        "channel": "backend",
        "title": "Versión 0.0.404",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-17T21:22:18.690Z"
    },
    {
        "releaseKey": "frontend:0.0.439:0.0.439-1797543366233",
        "version": "0.0.439",
        "buildId": "0.0.439-1797543366233",
        "channel": "frontend",
        "title": "Versión 0.0.439",
        "changes": [
            {
                "scope": "frontend",
                "message": "Viajes: las transferencias muestran si ya se recibieron (fecha, notas y cantidades recibidas); avisos claros si no abre el detalle o falla el PDF de carta porte",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-17T21:36:06.233Z"
    },
    {
        "releaseKey": "backend:0.0.405:0.0.405-backend-1797543403532",
        "version": "0.0.405",
        "buildId": "0.0.405-backend-1797543403532",
        "channel": "backend",
        "title": "Versión 0.0.405",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-17T21:36:43.532Z"
    },
    {
        "releaseKey": "frontend:0.0.440:0.0.440-1797543547019",
        "version": "0.0.440",
        "buildId": "0.0.440-1797543547019",
        "channel": "frontend",
        "title": "Versión 0.0.440",
        "changes": [
            {
                "scope": "frontend",
                "message": "Carta porte: si el SAT rechaza el domicilio fiscal (CFDI40147), el error dice qué razón social revisar y dónde capturar su código postal fiscal",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-17T21:39:07.020Z"
    },
    {
        "releaseKey": "backend:0.0.406:0.0.406-backend-1797543583406",
        "version": "0.0.406",
        "buildId": "0.0.406-backend-1797543583406",
        "channel": "backend",
        "title": "Versión 0.0.406",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-17T21:39:43.406Z"
    },
    {
        "releaseKey": "frontend:0.0.441:0.0.441-1797543676538",
        "version": "0.0.441",
        "buildId": "0.0.441-1797543676538",
        "channel": "frontend",
        "title": "Versión 0.0.441",
        "changes": [
            {
                "scope": "backend",
                "message": "Carta porte: ya se descarga el PDF (marcaba error 500)",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-17T21:41:16.538Z"
    },
    {
        "releaseKey": "backend:0.0.407:0.0.407-backend-1797543713726",
        "version": "0.0.407",
        "buildId": "0.0.407-backend-1797543713726",
        "channel": "backend",
        "title": "Versión 0.0.407",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-17T21:41:53.726Z"
    },
    {
        "releaseKey": "frontend:0.0.442:0.0.442-1797543953424",
        "version": "0.0.442",
        "buildId": "0.0.442-1797543953424",
        "channel": "frontend",
        "title": "Versión 0.0.442",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS: al agregar un precio desde la info del producto, el carrito muestra el nuevo precio al cerrar",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-17T21:45:53.424Z"
    },
    {
        "releaseKey": "backend:0.0.408:0.0.408-backend-1797543989745",
        "version": "0.0.408",
        "buildId": "0.0.408-backend-1797543989745",
        "channel": "backend",
        "title": "Versión 0.0.408",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-17T21:46:29.745Z"
    },
    {
        "releaseKey": "frontend:0.0.443:0.0.443-1797544628480",
        "version": "0.0.443",
        "buildId": "0.0.443-1797544628480",
        "channel": "frontend",
        "title": "Versión 0.0.443",
        "changes": [
            {
                "scope": "frontend",
                "message": "POS: al refrescar se conserva la búsqueda y la vista del catálogo (cuadrícula o lista)",
                "module": "pos",
                "moduleLabel": "POS Ventas"
            }
        ],
        "releasedAt": "2026-12-17T21:57:08.480Z"
    },
    {
        "releaseKey": "backend:0.0.409:0.0.409-backend-1797544665534",
        "version": "0.0.409",
        "buildId": "0.0.409-backend-1797544665534",
        "channel": "backend",
        "title": "Versión 0.0.409",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-17T21:57:45.534Z"
    },
    {
        "releaseKey": "frontend:0.0.444:0.0.444-1797544996696",
        "version": "0.0.444",
        "buildId": "0.0.444-1797544996696",
        "channel": "frontend",
        "title": "Versión 0.0.444",
        "changes": [
            {
                "scope": "frontend",
                "message": "Transferencias: los productos se agregan desde una ventana con «Agregar producto»; el modal solo muestra lo agregado",
                "module": "logistics",
                "moduleLabel": "Logística"
            }
        ],
        "releasedAt": "2026-12-17T22:03:16.696Z"
    },
    {
        "releaseKey": "backend:0.0.410:0.0.410-backend-1797545033617",
        "version": "0.0.410",
        "buildId": "0.0.410-backend-1797545033617",
        "channel": "backend",
        "title": "Versión 0.0.410",
        "changes": [
            {
                "scope": "frontend",
                "message": "Actualización de la plataforma."
            }
        ],
        "releasedAt": "2026-12-17T22:03:53.617Z"
    },
    {
        "releaseKey": "frontend:0.0.445:0.0.445-1797545368415",
        "version": "0.0.445",
        "buildId": "0.0.445-1797545368415",
        "channel": "frontend",
        "title": "Versión 0.0.445",
        "changes": [
            {
                "scope": "backend",
                "message": "Carta porte: PDF completo con logo, ruta con domicilios y km, mercancías, autotransporte, operador, QR y sellos del SAT",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-17T22:09:28.415Z"
    },
    {
        "releaseKey": "backend:0.0.411:0.0.411-backend-1797545404458",
        "version": "0.0.411",
        "buildId": "0.0.411-backend-1797545404458",
        "channel": "backend",
        "title": "Versión 0.0.411",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-17T22:10:04.458Z"
    },
    {
        "releaseKey": "frontend:0.0.446:0.0.446-1797546627266",
        "version": "0.0.446",
        "buildId": "0.0.446-1797546627266",
        "channel": "frontend",
        "title": "Versión 0.0.446",
        "changes": [
            {
                "scope": "frontend",
                "message": "Asistente IA: subir una foto a uno o varios productos desde el chat, con lista para marcar y ver la foto actual",
                "module": "settings",
                "moduleLabel": "Configuración"
            }
        ],
        "releasedAt": "2026-12-17T22:30:27.266Z"
    },
    {
        "releaseKey": "backend:0.0.412:0.0.412-backend-1797546664944",
        "version": "0.0.412",
        "buildId": "0.0.412-backend-1797546664944",
        "channel": "backend",
        "title": "Versión 0.0.412",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            }
        ],
        "releasedAt": "2026-12-17T22:31:04.944Z"
    },
    {
        "releaseKey": "frontend:0.0.447:0.0.447-1797547595387",
        "version": "0.0.447",
        "buildId": "0.0.447-1797547595387",
        "channel": "frontend",
        "title": "Versión 0.0.447",
        "changes": [
            {
                "scope": "frontend",
                "message": "Carta porte: km de cada tramo calculados por carretera (Google Maps) y se piden a mano si no se pueden calcular",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "shippings",
                    "trucks"
                ]
            }
        ],
        "releasedAt": "2026-12-17T22:46:35.387Z"
    },
    {
        "releaseKey": "backend:0.0.413:0.0.413-backend-1797547633044",
        "version": "0.0.413",
        "buildId": "0.0.413-backend-1797547633044",
        "channel": "backend",
        "title": "Versión 0.0.413",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-17T22:47:13.044Z"
    },
    {
        "releaseKey": "frontend:0.0.448:0.0.448-1797548146933",
        "version": "0.0.448",
        "buildId": "0.0.448-1797548146933",
        "channel": "frontend",
        "title": "Versión 0.0.448",
        "changes": [
            {
                "scope": "frontend",
                "message": "Asistente IA: dictado por micrófono y envío por WhatsApp (texto, foto o PDF) a clientes, con opción de capturar y guardar su número",
                "module": "settings",
                "moduleLabel": "Configuración"
            },
            {
                "scope": "backend",
                "message": "Rastreo GPS 3D Tracking: usuarios con espacios y mensaje con el código exacto cuando falla la conexión",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "gps_tracking"
                ]
            }
        ],
        "releasedAt": "2026-12-17T22:55:46.933Z"
    },
    {
        "releaseKey": "backend:0.0.414:0.0.414-backend-1797548184037",
        "version": "0.0.414",
        "buildId": "0.0.414-backend-1797548184037",
        "channel": "backend",
        "title": "Versión 0.0.414",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en ai"
            },
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-17T22:56:24.037Z"
    },
    {
        "releaseKey": "frontend:0.0.449:0.0.449-1797548409021",
        "version": "0.0.449",
        "buildId": "0.0.449-1797548409021",
        "channel": "frontend",
        "title": "Versión 0.0.449",
        "changes": [
            {
                "scope": "backend",
                "message": "Rastreo GPS: aviso claro cuando la cuenta de 3D Tracking no tiene acceso API (error 51113)",
                "module": "logistics",
                "moduleLabel": "Logística",
                "requires": [
                    "gps_tracking"
                ]
            }
        ],
        "releasedAt": "2026-12-17T23:00:09.021Z"
    },
    {
        "releaseKey": "backend:0.0.415:0.0.415-backend-1797548445194",
        "version": "0.0.415",
        "buildId": "0.0.415-backend-1797548445194",
        "channel": "backend",
        "title": "Versión 0.0.415",
        "changes": [
            {
                "scope": "backend",
                "message": "Cambios en logística"
            }
        ],
        "releasedAt": "2026-12-17T23:00:45.194Z"
    },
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
    }
];
//# sourceMappingURL=releases.generated.js.map