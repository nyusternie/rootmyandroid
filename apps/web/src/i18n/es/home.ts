// src/i18n/es/home.ts — diccionario de la página principal en español.
// Contrato: en/home.ts. Aplica el glosario de en/common.ts. Los títulos
// de las tarjetas de planes ("Guardian Angel FREE"…) son nombres de plan
// — van literales en el markup, nunca traducidos. Los fragmentos que
// terminan/empiezan con un espacio van partidos alrededor de enlaces
// inline (los href viven en el componente).
import type en from '../en/home'

const home: typeof en = {
  metaTitle: 'Libera tu PODER total',
  metaDescription:
    'Libera todo el poder de tu Android — escaneo de root gratis en el navegador, el conjunto de herramientas Rootz para usuarios avanzados y los controles parentales de Guardian Angel con estadísticas de uso, bloqueo de anuncios, monitoreo de apps y mensajes y más.',
  schemaAppDescription:
    'Libera todo el poder de tu Android: un escaneo gratis del dispositivo en el navegador con un plan de rooteo, el conjunto de herramientas Rootz para usuarios avanzados y la gestión de dispositivos parentales Guardian Angel.',
  heroH1Before: '¿Por qué hacer root a tu Android? ',
  heroH1Highlight: '¡Los beneficios!',
  heroH1After: '',
  heroLede:
    'Rotear tu teléfono Android desbloquea el control que el fabricante se reservó para sí. Escanea tu dispositivo directo en el navegador — privado, de solo lectura, nada sale de tu computadora — sigue un plan de rooteo a juego con tu modelo exacto, y pon ese poder a trabajar con nuestras dos apps: ',
  heroLedeAnd: ' y ',
  heroLedeEnd: '.',
  heroScanCta: 'Escanea tu dispositivo — ¡GRATIS!',
  heroDownloads: 'Galería de descargas',
  heroWhyRoot: '¿Por qué root? — ¡Descubre los beneficios!',
  heroImgAlt:
    'Ilustración del superhéroe SU — el robot mascota verde de Android de Root My Android con capa roja y escudo SU amarillo, sosteniendo en alto un teléfono Android brillante con un haz de escaneo verde',
  heroLedeMobile:
    'Rotear tu Android libera el control que el fabricante se reservó para sí. Instala la app y escanea tu teléfono en él mismo — privado, de solo lectura — sigue un plan de rooteo a juego con tu modelo exacto y pon ese poder a trabajar con Rootz y Guardian Angel.',
  heroAppCta: 'Descarga la app',
  heroScanNotePre: '¿En un escritorio con cable USB? ',
  heroScanNoteLink: 'Ejecuta el escaneo gratis en tu navegador',
  heroScanNotePost: ' — sin instalar nada, sin cuenta.',
  videoH2: 'Mira la película',
  videoP:
    'Noventa segundos de grabaciones reales: el escaneo gratis, el Device hub y las herramientas que el sistema de fábrica esconde.',
  videoFallback: 'Tu navegador no soporta la etiqueta de video.',
  step1Title: 'Conecta tu dispositivo',
  step1Text: 'Conéctalo por USB y arranca un escaneo desde tu navegador — sin instalaciones, totalmente privado.',
  step1Alt: 'Ilustración de un teléfono Android conectado por cable USB a una laptop',
  step2Title: 'Escanea localmente',
  step2Text:
    'El escaneo corre en tu computadora por ADB y es de solo lectura: estado del bootloader, build vigente y qué métodos de rooteo y ROMs funcionan de verdad en él. No se sube nada.',
  step2Alt:
    'Ilustración de una lupa escaneando la pantalla de un teléfono Android con un pequeño candado, simbolizando un escaneo local y privado',
  step3Title: 'Desbloquea tu teléfono',
  step3Text:
    'Un plan paso a paso de desbloqueo / mejora a juego con tu dispositivo y firmware exactos — no un hilo genérico de foro.',
  step3Alt: 'Ilustración de una lista de tareas en portapapeles con un pequeño cohete despegando de ella',
  whyH2: '¿Por qué rotear tu Android?',
  whyP1:
    'El acceso root — control de superusuario sobre tu propio teléfono — quita los límites con los que venía de fábrica. Tú decides qué corre, qué se conecta y qué se queda en tu dispositivo.',
  whyLi1Strong: 'Protección con firewall',
  whyLi1Rest: ' — decide exactamente qué apps pueden llegar a internet, app por app.',
  whyLi2Strong: 'Bloqueador de anuncios',
  whyLi2Rest: ' — bloquea anuncios en todo el sistema, en cada app y cada navegador.',
  whyP2Before:
    'Rotear también abre la puerta a ROMs personalizadas, debloating profundo, copias de seguridad de verdad y automatización que Android de fábrica se niega a ejecutar. ¿Nuevo en el rooteo? Lee primero la ',
  whyLinkRooting: 'guía de rooteo',
  whyP2And: ' y nuestra ',
  whyLinkRisk: 'declaración de riesgos de rooteo y desbloqueo',
  whyP2End: '.',
  whyRootH2: '¿Por qué rotear?',
  whyRootP:
    'Rotear desbloquea lo que Android esconde: copias completas del sistema, ROMs personalizadas, bloqueo de anuncios en todo el sistema y control real del hardware que ya pagaste.',
  whyRootCta: 'Descubre los beneficios',
  whyRootImgAlt: 'El robot androide súper héroe verde de SU, capa al viento',
  howRootH2: '¿Cómo rotear?',
  howRootP:
    'Empieza con nuestro escaneo gratuito en el navegador: de solo lectura, en tu dispositivo, genera un plan de rooteo para tu modelo exacto — y la guía te lleva paso a paso.',
  howRootCta: 'Lee la guía',
  howRootImgAlt: 'Ilustración del robot androide verde moderno entre una laptop y un segundo teléfono, ambos conectados a un teléfono Android brillante con un candado abierto — dos formas de rotear',
  howRootWaysKicker: 'Dos formas de rotear',
  howRootDesktopTitle: 'Usando una computadora o laptop',
  howRootDesktopText: 'Conecta tu teléfono a una computadora por USB — el escaneo gratuito del navegador lo lee, y fastboot y nuestras guías te acompañan en el desbloqueo y el rooteo.',
  howRootDesktopCta: 'Rotea desde una computadora',
  howRootDeviceTitle: 'Usando otro dispositivo Android',
  howRootDeviceText: 'Usa un segundo teléfono Android como anfitrión USB — la pestaña Root Another Device de la app Root My Android se conecta al otro teléfono y comprueba su identidad y el estado del bootloader.',
  howRootDeviceCta: 'Rotea desde otro dispositivo',
  whyImgAlt:
    'Ilustración del robot androide verde moderno de pie sobre un smartphone brillante, sosteniendo una llave dorada en alto mientras los candados se abren y las fichas de apps suben — desbloqueando todo el potencial de tu teléfono con acceso root',
  gaH2: 'Guardian Angel',
  gaP1:
    'Gestión parental de dispositivos para tu familia. Tú instalas Guardian Angel en el dispositivo de tu hijo y lo configuras tú mismo — corre en silencio en segundo plano y te reporta. Empieza gratis y mejora cuando necesites más.',
  gaExplore: 'Explora Guardian Angel',
  gaDownload: 'Descarga Guardian Angel',
  gaImgAlt:
    'Ilustración de The Guardian Angel — el robot android verde con halo dorado — protegiendo un smartphone que muestra estadísticas de uso de apps',
  gaFreeLi1: 'Estadísticas de uso a corto plazo de cada app',
  gaFreeLi2: 'Bloqueador de anuncios por DNS',
  gaFreeLi3: 'Limpieza y mantenimiento',
  gaLiteLi1: 'Leer las apps instaladas',
  gaLiteLi2: 'Leer los mensajes',
  gaLiteLi3: 'Cubre hasta 2 dispositivos',
  gaProLi1: 'Todo lo de LITE',
  gaProLi2: 'Leer el registro de llamadas',
  gaProLi3: 'Ver fotos y medios',
  gaProLi4: 'Ver cámara y video',
  rootzH2: 'Rootz',
  rootzP1:
    'El conjunto de herramientas para usuarios avanzados de tu propio dispositivo. Todo lo que el sistema de fábrica te esconde — profiling, automatización, logs, firewall, archivos y una terminal de verdad — en un solo lugar. El nivel gratis ya es una caja de herramientas completa; Rootz PRO agrega los instrumentos profesionales.',
  rootzExplore: 'Explora Rootz',
  rootzDownload: 'Descarga Rootz',
  rootzNewBefore: '¿Nuevo en el rooteo? Lee la ',
  rootzLinkGuide: 'guía de rooteo',
  rootzNewEnd: ' primero.',
  rootzImgAlt:
    'Ilustración de Colonel Soo — el sabio robot android verde de Rootz PRO, con barba y túnica, sosteniendo un báculo SU frente a una ventana de terminal brillante — herramientas profesionales Rootz PRO',
  rootzFreeLi1: 'Perfilador del sistema',
  rootzFreeLi2: 'Gestor de tareas y automatización',
  rootzFreeLi3: 'Lector de logcat',
  rootzFreeLi4: 'Gestor de firewall',
  rootzFreeLi5: 'Monitor de batería',
  rootzFreeLi6: 'Editor de terminal',
  rootzFreeLi7: 'Explorador / gestor de archivos',
  rootzFreeLi8: 'Instalador de APK',
  rootzFreeLi9: 'Mapeador de teclas',
  rootzProLi1: 'Log Analysis',
  rootzProLi2: 'AI harness — muy pronto',
  rootzProLi3: 'Gestor de archivos comprimidos, VNC, RDP — muy pronto',
  faqH2: 'Preguntas frecuentes',
  faqItems: [
    {
      q: '¿Qué significa rotear un teléfono Android?',
      a: 'Rotear te da acceso de superusuario (root) a tu propio dispositivo Android — el mismo nivel de control que el propio sistema. Con acceso root puedes eliminar el bloatware preinstalado, instalar ROMs personalizadas, correr un firewall de verdad y usar herramientas potentes que Android de fábrica bloquea.',
    },
    {
      q: '¿Por qué debería rotear mi Android?',
      a: 'Los dos beneficios que más les importan a nuestros usuarios son la protección con firewall — decidir exactamente qué apps pueden hablar con internet — y un bloqueador de anuncios en todo el sistema que funciona en cada app, no solo en el navegador. Rotear también te deja depurar el teléfono de bloat, afinar el rendimiento y respaldar cualquier cosa.',
    },
    {
      q: '¿Qué es Rootz?',
      a: 'Rootz es nuestro conjunto de herramientas para usuarios avanzados de tu propio dispositivo. El nivel gratis incluye un perfilador del sistema, gestor de tareas y automatización, lector de logcat, gestor de firewall, monitor de batería, editor de terminal, explorador y gestor de archivos, instalador de APK y mapeador de teclas. Rootz PRO agrega Log Analysis hoy, con un AI harness, gestor de archivos comprimidos, VNC y RDP en camino.',
    },
    {
      q: '¿Qué es Guardian Angel?',
      a: 'Guardian Angel es nuestra app de gestión parental de dispositivos: tú mismo la instalas y configuras en el dispositivo de tu hijo. El nivel gratis incluye estadísticas de uso a corto plazo de cada app, un bloqueador de anuncios por DNS y limpieza y mantenimiento. Guardian Angel LITE agrega leer apps y mensajes instalados; PRO agrega registro de llamadas, fotos y medios, cámara y video — LITE cubre hasta 2 dispositivos por cuenta, PRO hasta 5.',
    },
    {
      q: '¿Necesito instalar algo para escanear mi teléfono?',
      a: 'No. El escaneo corre por completo en un navegador de escritorio con WebUSB: conecta tu dispositivo Android con un cable USB y el escaneo le habla por ADB. No hay nada que instalar en tu computadora ni en tu teléfono.',
    },
    {
      q: '¿El escaneo cambia algo en mi teléfono?',
      a: 'No. El escaneo es estrictamente de solo lectura: lee las propiedades del dispositivo (marca, build, indicadores de bootloader y root) por ADB y nunca escribe, flashea ni modifica nada. Nada sale de tu computadora salvo que guardes tú mismo el reporte en un número de cuenta.',
    },
    {
      q: '¿Necesito una cuenta para escanear?',
      a: 'No. El escaneo del dispositivo es gratis y funciona sin cuenta, sin correo y sin contraseña. Un número de cuenta solo hace falta si quieres guardar tu reporte de escaneo o mejorar a un plan.',
    },
    {
      q: '¿Rotear anula mi garantía?',
      a: 'Puede. Desbloquear el bootloader puede anular la garantía del fabricante según el fabricante y tu jurisdicción, y el desbloqueo restablece el dispositivo de fábrica — respalda primero. Nuestros Términos del Servicio incluyen la declaración completa de riesgos de rooteo y desbloqueo.',
    },
  ],
  faqCloseBefore: 'Ambas apps están cubiertas por nuestros ',
  faqLinkTerms: 'Términos del Servicio',
  faqCloseAnd: ', incluida la declaración completa de ',
  faqLinkRisk: 'riesgos de rooteo y desbloqueo',
  faqCloseEnd: '.',
  agentsH2: '¿Construyendo un agente de IA?',
  agentsP1:
    'Root My Android está hecho para que lo maneje software, no solo para que lo visite gente. Una API REST pública y un servidor de Model Context Protocol (MCP) exponen cuentas, el catálogo de planes, el pago con cripto, el estado de pagos y el soporte humano — sin clave de API, sin registro — no se exige correo ni identidad de registro convencional.',
  agentsGuide: 'Lee la guía de agentes',
  agentsMcp: 'Abre el catálogo de herramientas /mcp',
  // The Resident Gurus, pay-per-use (owner ruling 2026-12-26, the
  // marketing review): NEVER called free — Sage + The Elder bill GURU
  // energy per turn; the free lanes (Hazel, human support, scan, guides)
  // stay named free; rooting covered $0.00 on any active plan. The
  // rewards line surfaces the referral credit (ruling: free GURU credit).
  gurusH2: '¿Atascado? Pregunta a un Gurú Residente',
  gurusP1: 'Sage y The Elder son nuestros Gurús Residentes — verdaderos expertos en rooteo de Android que responden tus preguntas directamente en el chat, paso a paso. Cada respuesta se cobra desde tu energía GURU al precio que ves antes de enviar — pago por uso, prepagado, sin renovación automática.',
  gurusP2: 'Las preguntas de rooteo están cubiertas: con cualquier plan activo, los Gurus te guían por el rooteo y el un-rooteo por $0.00. Y los carriles gratuitos siguen gratis: Hazel, nuestra atención al cliente, el soporte humano, el escaneo y cada guía.',
  gurusMeet: 'Conoce a los Gurus',
  gurusEnergy: 'Recarga energía GURU',
  gurusRewardsBefore: '¿Amigos con Android? ',
  gurusRewardsLink: 'Invítalos y gana crédito GURU',
  gurusRewardsAfter: ' — crédito real por cada hito, directo a tu saldo.',
  gurusImgAlt: 'El robot de Root My Android sostiene en alto un rayo brillante — el símbolo de la energía GURU',

}

export default home
