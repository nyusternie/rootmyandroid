// src/i18n/es/rootz.ts — diccionario de la página de producto Rootz en
// español. Contrato: en/rootz.ts. Aplica el glosario de en/common.ts:
// nombres de producto/plan, mascotas (Colonel Soo), etiquetas de estado
// (LIVE / LABS / PLANNED), términos técnicos (ADB, MCP, TEE, StrongBox,
// Keystore, VNC, RDP, BYOK) y precios no se traducen. El arreglo FAQ
// alimenta AMBOS el markup visible Y el FAQPage JSON-LD. Los ítems de
// lista que renderizan <strong>inline</strong> en el markup original se
// modelan como objetos { s, t } (parte fuerte, resto); los simples son
// cadenas.
import type en from '../en/rootz'

const rootz: typeof en = {
  metaTitle: 'Rootz — el Android AI Harness',
  metaDescription:
    'Rootz es ante todo el Android AI Harness — IA de modelos abiertos, en el dispositivo — y el conjunto de herramientas para usuarios avanzados de tu Android: perfilador, automatización, firewall, logs, archivos y una terminal de verdad. Gratis, con herramientas profesionales PRO a $15.00/año. Cifrado en el cliente.',
  schemaDescription:
    'El Android AI Harness y el conjunto de herramientas para usuarios avanzados de Android: IA de modelos abiertos en el dispositivo, más perfilador, automatización, firewall, logs, archivos y una terminal de verdad — gratis, con herramientas profesionales PRO. Cifrado en el cliente.',
  heroH1Before: 'Rootz — tu Android, ',
  heroH1Highlight: 'bajo tu mando',
  heroH1After: '.',
  heroLede:
    'Rootz es ante todo el Android AI Harness — IA de modelos abiertos, en tu dispositivo — y el conjunto de herramientas para usuarios avanzados de tu propio dispositivo. Stock Android decide lo que puedes ver: Rootz te lo muestra — qué app está hablando con internet, qué te vació la batería hoy, qué intentan decirte los logs — y te devuelve el mando: perfila, automatiza, filtra y comanda tu propio teléfono.',
  heroDownload: 'Descargar Rootz',
  heroPlans: 'Ver planes y precios',
  heroImgAlt:
    'Ilustración de Colonel Soo — el sabio robot android verde de Rootz PRO, con barba y túnica, sosteniendo un báculo SU frente a una ventana de terminal brillante — herramientas profesionales Rootz PRO',
  videoH2: 'Mira la película',
  videoP:
    'Noventa segundos de grabaciones reales: el demonio, el emparejamiento, la terminal web y el guard que mantiene al dueño del dispositivo al mando.',
  videoFallback: 'Tu navegador no soporta la etiqueta de video.',
  labelsH2: 'Cómo leer las etiquetas de esta página',
  labelsPIntro: 'Cada capacidad de IA en esta página lleva una etiqueta de estado de lanzamiento. ',
  labelsLive: 'LIVE',
  labelsLiveMeans: ' significa disponible y con soporte ahora. ',
  labelsLabs: 'LABS',
  labelsLabsMeans: ' significa funcionalidad experimental opcional para dispositivos de prueba. ',
  labelsPlanned: 'PLANNED',
  labelsPlannedMeans: ' significa en desarrollo — no disponible, y no es parte de ninguna promesa de compra vigente. Nada etiquetado LABS o PLANNED es algo que puedas comprar hoy.',
  freeH2: 'La caja de herramientas gratis',
  freeP:
    'El nivel gratuito es una caja de herramientas completa — nueve instrumentos que resuelven molestias reales en tu propio dispositivo, sin cuenta:',
  freeTools: [
    'Perfilador del sistema — mira lo que tu teléfono está haciendo de verdad',
    'Gestor de tareas y automatización — frena a los devoradores de segundo plano, automatiza lo aburrido',
    'Lector de logcat — lee lo que tu teléfono intenta decirte',
    'Gestor de firewall — decide qué apps pueden conectarse',
    'Monitor de batería — caza la app que te está drenando',
    'Editor de terminal — una shell real en tu propio dispositivo',
    'Explorador / gestor de archivos — encuentra lo que la app de fábrica esconde',
    'Instalador de APK — instala lo que TÚ elijas',
    'Mapeador de teclas — haz que tus botones hagan lo que quieras'
  ],

  proH2: 'Rootz PRO — $15.00 / 365 días',
  proPBefore: 'PRO desbloquea el instrumento profesional: ',
  proPStrong: 'Log Analysis + Trae tu propio proveedor de IA',
  proPMid:
    ' hoy, con el gestor de archivos comprimidos, VNC, RDP y más llegando a medida que estén listos. Es un plazo independiente de 1 año que se combina con cualquier plan Guardian Angel — o va solo. Como todo plan aquí, es una mejora con límite de plazo: agrega tiempo cuando quieras — sin renovación automática, sin tarjeta guardada. Los paquetes de funciones se están finalizando — la alineación en nuestra ',
  proPLink: 'página de precios',
  proPEnd: ' es la oferta vigente.',
  aiH2: 'Rootz AI — asistencia basada en evidencia',
  aiP1: 'El harness de Rootz AI ya está disponible — incluido con Rootz LITE o PRO. Su diseño está fijado en torno a una promesa:',
  aiPromise: 'La IA explica la evidencia. Las herramientas deterministas validan el plan. Nada irreversible corre sin tu OK explícito.',
  aiColonelBefore: 'Tu guía es ',
  aiColonelStrong: 'Colonel Soo',
  aiColonelRest:
    ' — el sabio robot anciano del báculo SU de nuestras ilustraciones. Él explica la evidencia, recorre el plan contigo y ejecuta cada paso que tu conexión de dispositivo permita — tú confirmas los momentos físicos.',
  aiCards: [
    {
      h: 'Guía en vivo de tu dispositivo',
      p: 'Conecta y pregunta «¿por qué mi teléfono hace esto?» — el asistente lee la evidencia real de tu dispositivo y te lleva a la respuesta, de solo lectura como el escaneo de hoy.',
    },
    {
      h: 'Diagnósticos anclados en logs',
      p: 'Muéstrale un problema; te muestra las líneas de log que lo explican — observaciones separadas de suposiciones, y la siguiente comprobación segura.',
    },
    {
      h: 'Tu agente, tus permisos',
      p: 'Conéctate por MCP o el runtime de Root My Android. Los datos sensibles y las operaciones con consecuencias requieren tu autorización explícita — cada vez.',
    },
  ],

  agentsH2: 'Dos agentes, estrictamente limitados',
  agentCards: [
    {
      h: 'Rooting Guide Agent',
      lis: [
        'Lee evidencia aprobada del dispositivo.',
        'Explica el plan determinista de rooteo.',
        'Identifica prerrequisitos faltantes.',
        { s: 'No puede', t: ' elegir una imagen de arranque o partición solo con la salida del modelo.' },
        { s: 'No puede', t: ' ejecutar comandos de shell arbitrarios.' },
      ] as (string | { s: string; t: string })[],
    },
    {
      h: 'Rootz Diagnostic Agent',
      lis: [
        'Lee un paquete de logs autorizado.',
        'Produce hallazgos enlazados a evidencia.',
        'Sugiere sondas adicionales de solo lectura.',
        'Muestra incertidumbre y explicaciones alternativas.',
        'Se detiene en los límites de costo y llamadas de la sesión.',
      ] as (string | { s: string; t: string })[],
    },
  ],
  agentsNote:
    'Ningún agente rellena huecos de evidencia con suposiciones del modelo: los valores desconocidos se quedan desconocidos, y un dispositivo no soportado produce un honesto "no soportado" — nunca un plan alucinado.',
  capH2: 'Estado de capacidades',
  capCaption: 'Capacidades de Rootz AI, su estado de lanzamiento, a dónde van los datos y quién manda.',
  capHeaders: ['Capacidad', 'Estado', 'Destino de datos', 'Tu autoridad'],
  capRows: [
    { name: 'Escaneo local del dispositivo por ADB', status: 'LIVE', dest: 'Solo el navegador, por defecto', authority: 'Dispositivo físico y autorización ADB' },
    { name: 'Explicación del escaneo por IA', status: 'PLANNED', dest: 'Proveedor de inferencia nombrado', authority: 'Consentimiento separado por carga útil' },
    { name: 'Sesión de agente en vivo de solo lectura', status: 'PLANNED', dest: 'Puente local del dispositivo más evidencia aprobada', authority: 'Puedes detener en cualquier momento' },
    { name: 'Identidad de agente respaldada por hardware', status: 'LABS (al lanzarse)', dest: 'Solo metadatos de atestación', authority: 'Elegibilidad del dispositivo requerida' },
    { name: 'Operaciones de rooteo que cambian estado', status: 'LABS / futuro', dest: 'Agente local de operaciones', authority: 'Aprobación exacta de la operación' },
  ],
  secH2: 'El modelo de seguridad, en lenguaje claro',
  secLis: [
    { s: 'El modelo propone; no autoriza.', t: '' },
    'La salida del dispositivo y el texto de logs se tratan como datos no confiables, no como instrucciones.',
    'Un servicio determinista de políticas valida cada llamada a herramientas.',
    'Un agente local del dispositivo posee el USB y la ejecución en el dispositivo.',
    'Las acciones destructivas requieren un objeto de autorización separado y una confirmación local — de un solo uso, de vida corta y exacto: artefacto, objetivo, partición, slot y consecuencias de pérdida de datos detalladas.',
    'No existe un comando de shell generado por LLM con un botón genérico de Ejecutar, ni reintento automático de una escritura tras un timeout o desconexión.',
    'Las sesiones de agente se pueden detener y revocar en cualquier momento.',
    'El desbloqueo del bootloader y los pasos que borran datos siguen siendo acciones explícitas, físicas y guiadas por el fabricante — nunca operaciones silenciosas de un agente. Una petición de "encárgate de todo" no esquiva estos pasos.',
  ] as (string | { s: string; t: string })[],
  encH2: 'Cifrado en el cliente, por diseño',
  encP1Strong: 'Todo lo que sale de tu dispositivo se cifra primero en el dispositivo.',
  encP1Rest:
    ' Los logs, reportes y cualquier dato de Rootz sincronizado con tu cuenta se cifran antes de subir, con una clave que sostienes tú y nunca nosotros — no podemos descifrar tus datos ni recuperar una clave perdida. No hay correo, ni contraseña, ni perfil personal atado a nada de esto: tu cuenta es un número aleatorio de 16 dígitos.',
  encP2Before: 'El ',
  encP2Link: 'escaneo en el navegador',
  encP2Rest: ' va aún más lejos: corre 100% en tu computadora y no sube absolutamente nada salvo que guardes tú mismo el reporte.',
  encP3:
    'La única excepción a los datos sellados es una carga útil de IA que apruebas tú mismo: antes de que cualquier función de IA en la nube envíe algo, ves los campos y adjuntos exactos, las redacciones, el proveedor y el modelo, y das tu consentimiento afirmativo — por carga útil, cada vez. Sin esa aprobación, nada legible sale de tu dispositivo.',
  hwH2: 'Seguridad respaldada por hardware, rotulada con honestidad',
  hwP1: 'Aquí nunca verás una insignia genérica de "protegido por TEE". Cada implementación recibe la etiqueta que la describe con exactitud:',
  hwLis: [
    { t: 'Sesión de navegador → ', s: 'Sesión remota de IA estándar' },
    { t: 'Sandbox de la app Android → ', s: 'Runtime de agente en el dispositivo' },
    { t: 'Clave Keystore respaldada por hardware → ', s: 'Identidad criptográfica ligada al dispositivo' },
    { t: 'Atestación de clave verificada → ', s: 'Atestación de dispositivo/clave respaldada por hardware, verificada' },
    { t: 'StrongBox, donde esté disponible → ', s: 'Clave respaldada por StrongBox' },
  ],
  hwNote:
    'La identidad respaldada por hardware ayuda a proteger claves y verificar propiedades seleccionadas del dispositivo. La inferencia en la nube sigue ocurriendo con el proveedor nombrado y no se ejecuta dentro del TEE de Android. Y como los dispositivos roteados y desbloqueados pueden fallar los requisitos de verified-boot o atestación, Rootz ofrecerá un modo soportado de menor seguridad — claramente rotulado, nunca re-etiquetado en silencio como atestiguado.',
  billH2: 'Uso y facturación de IA',
  billP1:
    'Cuatro cosas distintas nunca se mezclarán: el tiempo de tu mejora Rootz PRO, una asignación de uso de IA incluida, uso de inferencia prepagado adicional y uso BYOK que pagas directamente a tu propio proveedor. Antes del primer cargo ves la función y la tarea, el proveedor y la clase de modelo, el cargo máximo estimado, un tope de gasto por sesión y tu asignación incluida restante. Durante el uso ves el cargo vigente y el presupuesto restante; la sesión se detiene limpiamente en el tope estricto.',
  billPanelStrong: 'Las herramientas locales son gratis. La IA en la nube usa tu asignación incluida o tu uso de IA prepagado. Sin sobrecargos automáticos.',
  billPanelRest: ' Sin descubierto, sin recargas automáticas y tu historial de uso nunca contiene mensajes ni contenido de prompts.',
  faqH2: 'Preguntas frecuentes',
  faqs: [
    {
      q: '¿Qué es Rootz?',
      a: 'Rootz es nuestro conjunto de herramientas para usuarios avanzados de tu propio dispositivo Android. El nivel gratis incluye un perfilador del sistema, gestor de tareas y automatización, lector de logcat, gestor de firewall, monitor de batería, editor de terminal, explorador y gestor de archivos, instalador de APK y mapeador de teclas. Rootz PRO agrega los instrumentos profesionales — Log Analysis, Trae tu propio proveedor de IA, gestor de archivos comprimidos, VNC, RDP y más — y el AI harness está incluido con Rootz LITE y Rootz PRO.',
    },
    {
      q: '¿Qué incluye Rootz PRO?',
      a: 'Rootz PRO es una mejora con límite de plazo de $15.00 / 365 días: Log Analysis, Trae tu propio proveedor de IA y el AI harness hoy, con el gestor de archivos comprimidos, VNC y RDP llegando a medida que estén listos. Es un plazo independiente de 1 año que se combina con cualquier plan Guardian Angel — o va solo.',
    },
    {
      q: '¿Rootz usa IA?',
      a: 'El núcleo de Rootz es determinista: escaneos, reglas de detección y planes son código, no salida de modelo. La asistencia de IA — explicaciones de tu reporte de escaneo y diagnósticos de logs — está en desarrollo y siempre será opcional: ves los datos exactos que se enviarían, eliges el proveedor y apruebas antes de que algo salga de tu dispositivo. La IA propone explicaciones; nunca autoriza ni ejecuta cambios.',
    },
    {
      q: '¿Puede un agente de IA rootear mi teléfono por mí?',
      a: 'No. El acceso por shell ADB por sí solo no rotea un dispositivo de producción de fábrica, y nuestro escáner de navegador deliberadamente no tiene ruta de fastboot ni flasheo. La orientación de IA es de solo lectura; el desbloqueo del bootloader y el flasheo siguen siendo acciones explícitas, físicas y guiadas por el fabricante que tú ejecutas y apruebas.',
    },
    {
      q: '¿Mis datos son privados?',
      a: 'Sí. Todo lo que Rootz sincroniza se cifra en tu dispositivo antes de subirlo, con una clave que sostienes tú y nunca nosotros — no podemos descifrar tus datos. El escaneo en el navegador va más lejos: corre por completo en tu computadora y no sube nada salvo que guardes tú mismo el reporte en tu número de cuenta.',
    },
    {
      q: '¿Cómo se facturará el uso de IA?',
      a: 'Las herramientas locales son gratis. La IA en la nube usará una asignación incluida o uso de IA prepagado, con el proveedor, la clase de modelo, el cargo máximo estimado y un tope estricto por sesión mostrados antes del primer cargo — sin sobrecargos automáticos y sin recargas automáticas, jamás.',
    },
  ],
  faqDownload: 'Descarga Rootz',
  faqScan: 'Escanea tu dispositivo — gratis',
}

export default rootz
