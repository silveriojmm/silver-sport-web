# SILVER SPORT RD

Plataforma deportiva en español para consultar resultados, marcadores, estadísticas y contenidos de la NBA, MLB, NHL y LIDOM. Su interfaz adapta fechas y horas a República Dominicana (America/Santo_Domingo) y está diseñada para computadoras y teléfonos.

**Sitio público:** [silversportrd.com](https://silversportrd.com/)  
**Responsable del proyecto:** José Manuel Martínez Silverio ([@silveriojmm](https://github.com/silveriojmm)).

## Funcionalidades

- Marcadores por liga y día, estados del encuentro, fichas de partidos, alineaciones y estadísticas de jugadores.
- Clasificaciones y líderes de temporada; sección dedicada al béisbol invernal dominicano.
- Pronóstico NBA con análisis de puntos, rebotes, asistencias y combinaciones; históricos, líneas y comparaciones, sin presentar el rendimiento anterior como garantía.
- [Mi boleto](https://silversportrd.com/#mi-boleto): reconocimiento OCR de capturas, revisión de selecciones, consulta del progreso y registro local. No realiza apuestas ni registra transacciones en casas de apuestas.
- Análisis estadístico y consultas deportivas en español (Silver IA), noticias y resúmenes multimedia.
- Aplicación web progresiva (PWA), instalable según navegador y dispositivo.
- Espacios de publicidad aislados, sujetos al consentimiento del usuario.

## Arquitectura y tecnologías

Aplicación web estática, sin proceso de compilación obligatorio ni dependencias de servidor instalables en este repositorio. HTML5, CSS3 y JavaScript nativo; APIs web Fetch, Local Storage, Service Worker, Web Manifest y Notifications; Tesseract.js/WebAssembly para OCR. Se despliega mediante GitHub Pages y utiliza servicios externos para los datos dinámicos y funciones opcionales.

```mermaid
flowchart LR
    U[Usuario y navegador] --> I[index.html + CSS]
    I --> D[Marcadores y fichas]
    I --> B[Mi boleto y OCR]
    I --> A[Análisis y pronóstico]
    D --> F[Fuentes deportivas externas]
    B --> F
    B --> L[Almacenamiento local]
    A --> F
    A --> L
    I --> S[Service worker y manifiesto PWA]
    B -. avisos opcionales .-> W[Servicio externo de notificaciones]
    I -. consentimiento .-> P[Publicidad aislada]
```

Los clientes consultan datos de resultados y estadísticas de ESPN y MLB, además de recursos de NBA y LIDOM cuando corresponda. Se normalizan fechas, abreviaturas y estados antes de presentar los resultados. Los datos históricos pueden estar sujetos a demoras, errores de terceros o restricciones CORS. Las consultas de análisis local calculan promedios y cobertura de líneas sobre los valores disponibles; las opciones remotas dependen de servicios externos.

## Estructura del código

| Archivo o grupo | Responsabilidad |
|---|---|
| `index.html` | Pantallas, navegación, metadatos, sección editorial de pronóstico y contenido base |
| `silver.css`, `sportsboard.css`, `court.css`, `sports-extra.css` | Diseño, componentes y vista adaptable |
| `feed.js`, `teams.js`, `league-teams.js`, `leagues.js` | Consulta, caché y normalización de fuentes y equipos |
| `matchdesk-v20.js`, `ficha.js`, `baseball-gameday.js`, `player-history.js` | Marcadores, ficha de partidos, historial y detalle por jugador |
| `standings.js`, `season-leaders.js`, `ranking.js` | Clasificaciones, líderes e históricos |
| `ticket.js`, `ticket-alerts.js`, `browser-background.js` | Reconocimiento, registro, resultados y avisos de selecciones |
| `tesseract.min.js`, recursos WASM y modelo OCR | Motor OCR ejecutado en navegador |
| `analysis.js`, `analysis-chat.js`, `line-controls.js`, `pronostico-jugadores.js`, `pronostico-acierto.js` | Análisis de usuarios, consultas, filtros y presentación del pronóstico |
| `nba-resumenes.js`, `multimedia.js`, `multimedia.css` | Resúmenes y multimedia |
| `pages.js`, `silver.js` | Navegación y comportamiento general |
| `manifest.webmanifest`, `sw.js`, iconos e instalación | PWA, caché de recursos e instalación |
| `advertica-frame.html`, `advertica-frame.js`, `adsterra-banners.js`, sus estilos y otros marcos | Integración publicitaria y consentimiento |
| `portafolio.html`, recursos `pf-jm-*` | Presentación del responsable y sus proyectos |
| `CNAME`, `.nojekyll`, `ads.txt` | Configuración de distribución y publicidad |

### Inventario técnico auditado

En la revisión del repositorio inmediatamente anterior a este README (commit número 95), se identificaron 97 archivos. El código y la configuración propios sumaban 8,231 líneas físicas: 33 JavaScript (5,185 líneas), 10 CSS (1,184), seis HTML (1,759), ocho SVG (40), un manifiesto (62) y assetlinks.json (1). Cuatro archivos de Tesseract distribuidos por terceros sumaban 572 líneas físicas adicionales. Estas cifras excluyen imágenes y archivos binarios; el código empaquetado o minificado puede contener líneas de gran longitud, por lo que el recuento no mide complejidad ni esfuerzo. Al incorporar este README, el inventario total cambia.

### Lenguajes, temas y diseño adaptable

- **HTML5:** estructura semántica, navegación por identificadores, tarjetas, tablas, formularios, metadatos para compartir, `dialog` y atributos ARIA. El punto de entrada es `index.html`; su bloque de estilos base declara variables como --bg, --card, --cyan y --edge.
- **CSS3:** la cascada de hojas externas compone el estilo según el orden de inclusión. Las variables de tema definidas en :root controlan fondo, superficie, bordes, texto y acentos. Por ejemplo, `sportsboard.css` define --bg: #0a0f17 y --accent: #ff6e64; `court.css` define --page: 1180px y --r: 16px. Flexbox permite distribuir menús y controles; Grid y unidades relativas permiten distribuir tarjetas; clamp() limita tamaños de texto y espaciado.
- **JavaScript:** módulos IIFE y objetos de funciones manejan eventos del DOM, validan y normalizan datos, actualizan componentes, cargan recursos asíncronos, registran almacenamiento local y gestionan disponibilidad de la red. JSON es el formato de intercambio de datos externos y el manifiesto PWA. WebAssembly soporta el motor OCR; no se debe modificar el binario manualmente.

| Hoja de estilo | Qué controla, dónde editar |
|---|---|
| sportsboard.css | Variables de tema, navegación sticky (.top), números tabulares, disposición de encabezado, marcadores y ajustes 1060/780/600/480px; también modo standalone. |
| silver.css | Botón y paneles de Mi boleto (#navTicket, #primaryTicket), historiales y controles; animación shine solo cuando no se prefiere movimiento reducido. |
| court.css | Variables y tipografía global, formularios, botones y layout del tablero; ajusta componentes a 1110, 970, 780, 630 y 440 px; contiene reglas de escritorio. |
| sports-extra.css | Tarjetas de deportes (.extra-card) y .extra-grid con repeat(auto-fit, minmax()), barra Flexbox que permite salto de línea, formularios y layout para pantallas pequeñas. |
| season-leaders.css | Tablas y detalles expandibles de líderes, controles flexibles y ajustes hasta 480px. |
| multimedia.css | Grid de recursos multimedia, controles de filtro y navegación con Flexbox, estados aria-current / aria-pressed y acciones con área mínima de 44px. |
| pronostico-jugadores.css | Diálogo interactivo de ficha del jugador (.ss-forecast-player, máximo 720px de ancho y 92dvh de alto) y estados de foco y hover. |
| adsterra-banners.css | Ancho máximo, alineación, banner iframe y cuadro de consentimiento; incluye ajuste a 350px. |
| portafolio-enlace.css | Tarjeta del portafolio en portada/pie, Grid, recorte de imagen, espacios y media queries de 780/390/340px. |

Editar primero el módulo visual correspondiente y probar la cascada completa; no duplicar reglas globales si basta una regla localizada. Mantener contraste de texto, focus-visible, movimiento reducido y desplazamiento de tablas en móvil.

### Flujos principales

1. La pantalla inicial selecciona una liga y fecha; el módulo correspondiente realiza la consulta externa y presenta partidos. La ficha recupera datos adicionales, cuando están disponibles.
2. Mi boleto recibe una imagen; el OCR propone texto y selecciones. El usuario comprueba equipo, mercado, línea y dirección antes de guardar. La aplicación consulta el progreso y conserva el historial local.
3. El analizador recibe una métrica, línea y hasta diez resultados históricos por grupo. Calcula cobertura y márgenes, separando una devolución de un acierto, y presenta un resumen.
4. La PWA administra su caché y permite acceso directo desde el dispositivo; los avisos en segundo plano dependen tanto del entorno de navegador como del servicio remoto y su configuración.
5. El pronóstico editorial se actualiza verificando fecha, lesiones, históricos y líneas reales antes de reemplazar exclusivamente su sección. No se deben completar cupos con cifras inventadas.

## Ejecutar localmente

Requisitos: Git, Python 3 (u otro servidor estático), navegador moderno y conexión a Internet para proveedores externos.

```bash
git clone https://github.com/silveriojmm/silver-sport-web.git
cd silver-sport-web
python -m http.server 8000
```

Abrir [http://localhost:8000/](http://localhost:8000/). No abrir directamente con `file://`: el OCR, la red y el service worker requieren un origen HTTP adecuado. El arranque del PWA puede depender del dominio/base configurado para producción; si algún recurso no carga en local, comprobar las rutas absolutas, las restricciones CORS y el alcance del worker. Probar el sitio público en HTTPS para confirmar instalación y funciones dependientes de dominio.

## Configuración

No se necesitan credenciales para renderizar la interfaz local. Los módulos definen URLs públicas de fuentes deportivas y servicios reales; para adaptar la solución a otro ambiente, reemplazar exclusivamente las referencias correspondientes, revisar la política CSP, el alcance y rutas del manifiesto/worker, y utilizar un origen autorizado. La configuración privada de los servicios externos de notificación, consulta remota y publicidad **no forma parte de este repositorio**. No agregar claves, tokens, credenciales de proveedores ni archivos sensibles al frontend o al historial de Git.

## Servicios y cuentas externas

| Servicio | Motivo del registro e integración | Configuración y estado |
|---|---|---|
| GitHub / GitHub Pages | Control de versiones y alojamiento estático | El proyecto se publica desde `main`. Configurar Pages desde Settings > Pages, asociar dominio propio si se utiliza y verificar HTTPS. Publicado. [Documentación](https://docs.github.com/pages). |
| Cloudflare | Gestión de DNS y medición de tráfico | Añadir dominio, configurar registros DNS según el alojamiento y validar Web Analytics con su fragmento para el dominio autorizado. Analítica instalada; las visitas no equivalen a impresiones publicitarias. [Documentación](https://developers.cloudflare.com/web-analytics/). |
| Adsterra | Monetización mediante espacios publicitarios de la web | Crear cuenta de publisher, registrar sitio y obtener código oficial del banner. Integración aislada y condicionada al consentimiento; registra impresiones. [Plataforma](https://publishers.adsterra.com/). |
| Advertica | Red publicitaria adicional | Crear cuenta de publisher, registrar dominio y utilizar su código autorizado en el marco correspondiente. La corrección de arranque asíncrono del banner se publicó; la contabilización de impresiones reales sigue pendiente de confirmarse. [Centro de ayuda](https://help.advertica.com/es/). |
| Google AdSense | Solicitud de monetización adicional | Registrar el dominio, seguir la verificación y revisión en la cuenta del operador y revisar ads.txt según indicaciones oficiales. El sitio sigue en preparación/revisión, no se considera aprobado. [Ayuda oficial](https://support.google.com/adsense/). |
| Firebase / Firebase Cloud Messaging | Notificaciones nativas de la APK Android | Registrar un proyecto en Firebase y vincular la aplicación Android con su identificador; configurar el servicio exclusivamente con credenciales de servidor de alcance mínimo. Aún falta la validación integral de las notificaciones nativas en segundo plano; no está disponible como solución terminada desde este repositorio web. [Guía](https://firebase.google.com/docs/cloud-messaging). |

Los informes de tráfico y de impresiones deben consultarse en cada proveedor; no se deben generar impresiones artificiales. La identidad comercial, las credenciales y la configuración privada de pago se mantienen fuera del repositorio. Si se reproduce el proyecto, cada operador debe registrar y gestionar sus propias cuentas y sus propios identificadores sin copiar los de producción.

## Validación y mantenimiento

Lista de verificación antes de publicar cambios:

- Navegar por las cuatro ligas y seleccionar fechas anteriores, del día y siguientes.
- Abrir una ficha, revisar los minutos, estado y estadísticas con una fuente publicada y volver al listado.
- Importar una captura de prueba, revisar reconocimiento de equipo/mercado y editar discrepancias; verificar operaciones de seguimiento sin usar boletos personales.
- Comparar la cobertura calculada con una tabla pequeña de resultados controlados.
- Probar navegación, imágenes, vídeos, desplazamiento y diseño en escritorio y móvil.
- Probar PWA y caché en HTTPS; si se modifica un recurso precargado, actualizar su versión de caché.
- Revisar mensajes de error en DevTools. Probar aviso y consentimiento sin generar tráfico artificial ni clics publicitarios.

Como comprobación rápida de sintaxis de los scripts propios (Node.js es opcional):

```bash
node --check ticket.js
node --check analysis.js
node --check feed.js
node --check sw.js
```

No se debe confundir esta comprobación con una prueba funcional. Cuando un proveedor falla, comprobar la respuesta de red, la fecha solicitada, la caché y la política CORS; si no se puede verificar el dato, mostrarlo como no disponible, no como cero. Ante problemas OCR, revisar carga de recursos WASM/modelo, calidad de imagen y permisos. Si hay contenido anterior, comprobar versiones y caché del service worker. En caso de fallo de avisos en segundo plano, revisar compatibilidad del navegador, permiso y servicio externo.

## Publicación y estado

La rama principal es `main`. El sitio público utiliza GitHub Pages y dominio personalizado. Antes de hacer un cambio de producción se recomienda revisar el diff, actualizar únicamente los archivos necesarios, comprobar la ejecución local y verificar que la publicación de Pages sea correcta. Validar la versión en el dominio, no solo el commit. Conservar `CNAME`, políticas de privacidad, consentimiento y configuración de publicación.

El sitio web está publicado. El soporte de avisos nativos Android y su APK tienen un ciclo de desarrollo y validación separado; no deben considerarse terminados gracias únicamente a esta publicación web. Los resultados deportivos dependen de terceros y los pronósticos no garantizan resultados futuros.

## Licencias y atribuciones

Los archivos de licencia de Tesseract y sus datos acompañan a los recursos correspondientes. Las marcas, logotipos y recursos de ligas y proveedores pertenecen a sus titulares. Respetar sus condiciones de uso y las políticas de los servicios externos.

