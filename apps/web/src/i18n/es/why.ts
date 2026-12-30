// src/i18n/es/why.ts — diccionario en español: /why (Galería de Soluciones) y las páginas /why/<slug>. Contrato y glosario en en/why.ts.
import type en from '../en/why'

const why: typeof en = {
  metaTitle: '¿Por qué rootear tu Android? Los beneficios reales, explicados con honestidad',
  metaDescription:
    'Los beneficios de rootear tu teléfono o tableta Android: eliminar el bloatware para siempre, bloquear anuncios en todo el sistema, controlar qué apps llegan a internet, hacer copias de seguridad completas, instalar una ROM personalizada y mantener tu dispositivo en un Android actual durante años más.',
  h1Before: '¿Por qué rootear tu Android? ',
  h1Highlight: '¡Los beneficios!',
  h1After: '',
  lede:
    'Tu teléfono viene con límites que nunca aceptaste: apps que no puedes desinstalar, anuncios en todo, copias de seguridad que omiten lo importante y actualizaciones que terminan mientras el hardware sigue perfecto. El acceso root elimina esos límites — esto es exactamente lo que ganas.',
  ctaScan: 'Escanea tu dispositivo — ¡GRATIS!',
  ctaWhy: '¿Por qué root? — ¡Descubre los beneficios!',
  heroAlt:
    'Ilustración del robot androide verde moderno de pie sobre un smartphone brillante, sosteniendo una llave dorada en alto mientras los candados se abren y las fichas de apps suben — desbloqueando todo el potencial de tu teléfono con acceso root',
  galleryH2: 'Galería de Soluciones',
  galleryP:
    'Quince cosas que desbloquea el acceso root — toca cualquier tarjeta para ver qué hace y cómo lo ofrecemos.',
  solutions: [
    {
      slug: 'ai-harness',
      title: 'AI Harness',
      problem: 'Quieres potencia real de IA en tu teléfono — sin que tus preguntas salgan de él.',
      solution: 'El harness de Rootz ejecuta IA de modelos abiertos totalmente en tu teléfono — incluido con Rootz LITE o PRO.',
      blurb:
        'Rootz se presenta como el Android AI Harness — modelos abiertos, IA en el dispositivo. Nada de lo que dices o preguntas sale de tu dispositivo.',
      body:
        'El harness de Rootz ejecuta potencia real de IA completamente en tu teléfono. Está incluido con Rootz LITE o PRO — no hay nivel gratuito para el harness. El nivel gratuito es la caja de herramientas de Rootz.',
      points: [
        'IA de modelos abiertos en tu teléfono',
        'Nada sale de tu dispositivo',
        'Incluido con Rootz LITE o PRO',
      ],
    },
    {
      slug: 'de-googled-os',
      title: 'SO Des-Googleado',
      problem: 'El Android de fábrica viene con los servicios de Google integrados.',
      solution: 'Reemplaza todo el sistema por una compilación comunitaria des-googleada como GrapheneOS.',
      blurb:
        'Reemplaza todo el sistema operativo por una compilación comunitaria des-googleada como GrapheneOS.',
      body:
        'Una ROM des-googleada reemplaza el sistema del fabricante por una compilación comunitaria que deja fuera los servicios de Google. Lee nuestra guía de GrapheneOS y explora el catálogo de ROMs para encontrar una compilación para tu dispositivo.',
      points: [
        'Sistema comunitario sin servicios de Google',
        'Compilaciones de GrapheneOS y LineageOS',
        'Explora el catálogo de ROMs para tu dispositivo',
      ],
    },
    {
      slug: 'parental-controls',
      title: 'Control Parental',
      problem: 'Cuidar del teléfono de un hijo no debería significar verlo todo.',
      solution: 'Guardian Angel es gestión parental de dispositivos con la privacidad primero — cifrado en el cliente, niveles LITE y PRO.',
      blurb:
        'Guardian Angel es gestión parental de dispositivos para tu familia — estadísticas de uso, bloqueo de anuncios y monitoreo de mensajes/registro de llamadas, cifrado en el cliente.',
      body:
        'Instala y configura Guardian Angel en el dispositivo de tu hijo; reporta a tu cuenta privada. LITE ($5.00 / 30 días, 2 dispositivos) y PRO ($30.00 / 365 días, 5 dispositivos) añaden visibilidad de mensajes, apps, registro de llamadas y medios.',
      points: [
        'Cifrado en el cliente',
        'LITE cubre 2 dispositivos, PRO cubre 5',
        'Resúmenes de actividad con IA en desarrollo',
      ],
    },
    {
      slug: 'custom-roms',
      title: 'ROMs Personalizadas',
      problem: 'Los fabricantes dejan de enviar actualizaciones mientras el hardware sigue perfecto.',
      solution: 'Una ROM personalizada como LineageOS reemplaza el sistema — más limpio, o un Android más nuevo en un teléfono abandonado.',
      blurb:
        'Reemplaza todo el sistema operativo por una compilación comunitaria como LineageOS — un sistema más limpio o uno completamente des-googleado. Explora nuestro catálogo de ROMs.',
      body:
        'Una ROM personalizada reemplaza el sistema que trajo tu fabricante — una compilación más limpia o un Android más nuevo en un teléfono que el fabricante abandonó. Nuestra sección de ROMs lista compilaciones verificadas para cada dispositivo con sus fuentes oficiales.',
      points: [
        'LineageOS y compilaciones comunitarias',
        'Android más nuevo en teléfonos abandonados',
        'Compilaciones verificadas por dispositivo con fuentes oficiales',
      ],
    },
    {
      slug: 'remove-bloatware',
      title: 'Eliminar Bloatware',
      problem: 'El Android de fábrica solo deja "desactivar" las apps preinstaladas — siguen en el dispositivo ocupando espacio.',
      solution: 'El acceso root las desinstala de verdad y te devuelve el espacio.',
      blurb:
        'El Android de fábrica solo te deja "desactivar" las apps preinstaladas — siguen en el dispositivo ocupando espacio. Con root las desinstalas de verdad y recuperas ese espacio.',
      body:
        'Las apps preinstaladas que nunca pediste ocupan almacenamiento y recursos en segundo plano. El acceso root te deja desinstalarlas por completo en vez de esconderlas — nuestro Gestor de apps lista cada app con su tamaño real para que veas qué vale la pena quitar.',
      points: [
        'Desinstala apps preinstaladas en vez de desactivarlas',
        'Recupera almacenamiento y recursos en segundo plano',
        'Mira tamaños reales de apps en el Gestor de apps',
      ],
    },
    {
      slug: 'maintained-kernels',
      title: 'Kernels Mantenidos',
      problem: 'Los teléfonos al final de su vida pierden las correcciones de seguridad dos veces: primero el fabricante, luego la línea del kernel.',
      solution: 'Construimos y publicamos kernels mantenidos — root de KernelSU integrado, animación de arranque de marca, descargas gratuitas y hashes reales.',
      blurb:
        'Los teléfonos al final de su vida pierden las correcciones de seguridad dos veces: primero se rinde el fabricante y luego muere la línea del kernel. Rootear abre el camino a un kernel personalizado mantenido.',
      body:
        'El último kernel del Pixel 5 salió en noviembre de 2023 y el parche final de Linux 4.19 llegó en diciembre de 2024. Nosotros construimos y publicamos kernels mantenidos — con root de KernelSU integrado, animación de arranque de marca, descargas gratuitas y hashes reales.',
      points: [
        'Kernels mantenidos para teléfonos huérfanos',
        'Root de KernelSU integrado',
        'Descargas gratuitas con hashes reales',
      ],
    },
    {
      slug: 'block-ads-everywhere',
      title: 'Bloquear Anuncios en Todas Partes',
      problem: 'Los anuncios y rastreadores están en cada app y navegador — y el Android de fábrica no tiene interruptor para todo el sistema.',
      solution: 'Root bloquea anuncios y rastreadores a nivel de archivo hosts — una lista cubre cada app y cada navegador.',
      blurb:
        'Root permite bloquear anuncios y rastreadores a nivel de archivo hosts: una lista de bloqueo cubre cada app y cada navegador del dispositivo, no solo una pestaña del navegador.',
      body:
        'Una lista de bloqueo en el archivo hosts funciona en todo el dispositivo — cada app, cada navegador. El Android de fábrica no te da un interruptor para todo el sistema; root sí. Sin root, un bloqueador de anuncios por DNS en nuestro nivel gratuito de Guardian Angel cubre los anuncios en apps y navegadores.',
      points: [
        'Bloqueo en todo el sistema a nivel de archivo hosts',
        'Cubre cada app y cada navegador',
        'Opción parcial sin root: bloqueador DNS de Guardian Angel',
      ],
    },
    {
      slug: 'app-firewall',
      title: 'Firewall de Apps',
      problem: 'El control de firewall por app está más allá de los ajustes de fábrica.',
      solution: 'Un firewall con root decide qué apps llegan a internet, app por app — todas las redes, solo Wi-Fi o solo móvil.',
      blurb:
        'Un firewall con root te pone al mando de qué apps pueden llegar a internet, app por app — control de permisos mucho más allá de los ajustes de fábrica.',
      body:
        'Decide exactamente qué apps pueden llegar a internet. El gestor de firewall de Rootz bloquea una app por red — todas las redes, solo Wi-Fi o solo datos móviles — y forma parte de la caja de herramientas gratuita de Rootz.',
      points: [
        'Control de internet por app',
        'Reglas por red: Todas, Wi-Fi, Móvil',
        'Gestor de firewall en la caja de herramientas gratuita de Rootz',
      ],
    },
    {
      slug: 'disk-cleanup',
      title: 'Limpieza de Disco',
      problem: 'Las cachés se acumulan y comen almacenamiento — y limpiarlas nunca debe tocar tus datos.',
      solution: 'La limpieza de disco libera espacio de las cachés, estrictamente del lado de la caché — tus datos nunca se tocan.',
      blurb:
        'Limpia cachés y libera almacenamiento — estrictamente del lado de la caché en la línea caché/datos, nunca tus datos.',
      body:
        'La limpieza de disco libera espacio borrando cachés, manteniéndose estrictamente del lado de la caché en la línea caché/datos. Tus datos de apps nunca se tocan — pm clear jamás.',
      points: [
        'Libera espacio de las cachés',
        'Nunca borra datos de apps',
        'Integrado en la app principal',
      ],
    },
    {
      slug: 'complete-backups',
      title: 'Copias de Seguridad Completas',
      problem: 'Las copias de fábrica omiten los datos de las apps.',
      solution: 'Las copias con root incluyen datos de apps — cifradas con AES-256-GCM antes de subir, claves en el Android Keystore.',
      blurb:
        'Las copias de fábrica omiten los datos de las apps. Las copias con root los incluyen — tus ajustes, partidas y sesiones vuelven exactamente como estaban.',
      body:
        'Las copias con root incluyen datos de apps, no solo la copia parcial en la nube. Nuestra app sube copias cifradas con AES-256-GCM, con las claves guardadas en el Android Keystore.',
      points: [
        'Datos de apps incluidos en las copias',
        'Cifrado con AES-256-GCM antes de subir',
        'Las claves se quedan en el Android Keystore',
      ],
    },
    {
      slug: 'deep-customization',
      title: 'Personalización Profunda',
      problem: 'Temas para todo el sistema, kernels personalizados y automatización: cosas que el Android de fábrica se niega a ejecutar.',
      solution: 'Root abre la personalización profunda — con Magisk, KernelSU o APatch gestionando el acceso root.',
      blurb:
        'Temas para todo el sistema, kernels personalizados y automatización que el Android de fábrica se niega a ejecutar — funciones que tu fabricante nunca ofreció, con herramientas como Magisk.',
      body:
        'Temas para todo el sistema, kernels personalizados y automatización que el Android de fábrica se niega a ejecutar. Gestores de root como Magisk, KernelSU y APatch manejan el acceso root en sí, y nuestros kernels añaden funciones que tu fabricante nunca ofreció.',
      points: [
        'Temas para todo el sistema',
        'Kernels personalizados y automatización',
        'Root gestionado por Magisk, KernelSU o APatch',
      ],
    },
    {
      slug: 'tracker-scanner',
      title: 'Escáner de Rastreadores',
      problem: 'No puedes ver qué rastreadores lleva una app antes de decidir conservarla.',
      solution: 'El escáner de rastreadores compara las firmas incrustadas con el espejo de Exodus — paridad con Exodus.',
      blurb:
        'Mira quién informa sobre ti — el escáner de rastreadores muestra qué rastreadores incrustan las apps, con paridad con Exodus.',
      body:
        'El escáner de rastreadores compara las firmas de rastreadores incrustadas en las apps con el espejo de Exodus, con atribución a Exodus bajo AGPL. Los resultados te dicen qué rastreadores lleva una app antes de que decidas conservarla.',
      points: [
        'Escanea apps en busca de rastreadores incrustados',
        'Coincidencia con paridad Exodus',
        'Atribución a Exodus (AGPL)',
      ],
    },
    {
      slug: 'privacy-lockdown',
      title: 'Bloqueo de Privacidad',
      problem: 'Los controles de privacidad están dispersos y son difíciles de encontrar.',
      solution: 'El bloqueo de privacidad lleva los controles a la app principal — en niveles root y sin root, y accesible por el relay con aprobación.',
      blurb:
        'Toma el control de los ajustes de privacidad de tu teléfono con el bloqueo de privacidad — integrado en la app principal.',
      body:
        'El bloqueo de privacidad lleva los controles de privacidad del dispositivo a la app principal, disponible tanto en niveles root como sin root. El demonio Rootzd expone privacy status y set a través del relay protegido por aprobación.',
      points: [
        'Controles de privacidad integrados en la app principal',
        'Disponible en niveles root y sin root',
        'Accesible por el relay, con aprobación',
      ],
    },
    {
      slug: 'secure-device-sync',
      title: 'Sincronización Segura de Dispositivos',
      problem: 'Cada cliente remoto es una puerta a tu teléfono.',
      solution: 'La sincronización segura cierra (fail-closed) cada puente sin aprobación en el dispositivo — el almacén de conocidos es local, y el kill switch revoca al instante.',
      blurb:
        'Conecta clientes de navegador y de dispositivo a tu teléfono — cada cliente nuevo necesita tu aprobación en el dispositivo.',
      body:
        'El nodo cierra (fail-closed) cada puente sin aprobación en el dispositivo. El almacén de clientes conocidos es local al dispositivo, y Forget-all más el kill switch revocan el acceso al instante. La inscripción está limitada al plan Rootz.',
      points: [
        'Aprobación en el dispositivo para cada cliente nuevo',
        'Almacén de conocidos local al dispositivo',
        'El kill switch revoca al instante',
      ],
    },
    {
      slug: 'root-management',
      title: 'Gestión de Root',
      problem: 'El acceso root es la base — y necesita un gestor de confianza.',
      solution: 'Magisk, KernelSU y APatch gestionan el acceso root en sí; nuestros kernels mantenidos incluyen root de KernelSU integrado.',
      blurb:
        'Magisk, KernelSU y APatch gestionan el acceso root en sí — la base sobre la que se construyen todas las demás soluciones.',
      body:
        'Gestores de root como Magisk, KernelSU y APatch manejan el acceso de superusuario en tu dispositivo. Nuestros kernels mantenidos incluyen root de KernelSU integrado, y la guía de rooteo te acompaña en el desbloqueo y el rooteo.',
      points: [
        'Magisk, KernelSU o APatch gestionan el root en sí',
        'Root de KernelSU integrado en nuestros kernels',
        'La base de todas las demás soluciones',
      ],
    },
  ],
  problemLabel: 'El problema del usuario',
  solutionLabel: 'Nuestra solución RMA',
  backToGallery: 'Todas las soluciones',
  aliveH2: 'Mantén vivo un buen teléfono años más',
  aliveP1:
    'Los fabricantes dejan de enviar actualizaciones mientras el hardware sigue perfectamente usable. Una ROM personalizada como ',
  aliveLinkLineage: 'LineageOS',
  aliveP2:
    ' mantiene el dispositivo en una versión actual de Android después de que su fabricante se detuvo — así que rootear no es solo más funciones, es no tirar un teléfono que funciona. Nuestra ',
  aliveLinkRoms: 'sección de ROMs',
  aliveP3: ' lista compilaciones verificadas por dispositivo con sus fuentes oficiales.',
  rootedH2: 'Qué puedes hacer una vez rooteado',
  rootedP1Before: 'Rootear es la base; las herramientas son la recompensa. ',
  rootedLinkMagisk: 'Magisk',
  rootedP1Mid: ' y ',
  rootedLinkKernelSU: 'KernelSU',
  rootedP1Mid2: ' gestionan el acceso root en sí, y nuestra app ',
  rootedLinkRootz: 'Rootz',
  rootedP1After:
    ' pone ese poder a trabajar — perfilado, automatización, registros, firewall, archivos y una terminal real en tu propio dispositivo. Para la familia, ',
  rootedLinkGa: 'Guardian Angel',
  rootedP1End:
    ' añade gestión parental de dispositivos con todo cifrado en el dispositivo antes de salir.',
  tradeoffsH2: 'Las contrapartidas honestas',
  tradeoffsPBefore:
    'Beneficios así de grandes traen consecuencias reales, y preferimos que las escuches de nosotros: desbloquear el bootloader restablece el dispositivo de fábrica, rootear puede anular tu garantía y las apps bancarias y de pago pueden negarse a funcionar. Lee la ',
  tradeoffsLinkTerms: 'declaración de riesgos de rooteo y desbloqueo',
  tradeoffsP1: ' y nuestra ',
  tradeoffsLinkHowTo: 'guía de rooteo',
  tradeoffsP2: ' antes de empezar — luego deja que el ',
  tradeoffsLinkScan: 'escáner',
  tradeoffsPEnd: ' gratuito confirme qué soporta tu dispositivo exacto.',
  faqH2: 'Preguntas frecuentes',
  faq: [
    {
      q: '¿Cuál es el principal beneficio de rootear Android?',
      a: 'Control total sobre tu propio dispositivo. El acceso root elimina los límites que trajo el fabricante: puedes desinstalar bloatware en vez de desactivarlo, bloquear anuncios y rastreadores en todo el sistema, hacer copias de seguridad completas incluyendo datos de apps, instalar una ROM personalizada y personalizar el sistema mucho más allá de los ajustes de fábrica.',
    },
    {
      q: '¿Rootear hace más rápido un teléfono?',
      a: 'El acceso root por sí solo no cambia la velocidad — desbloquea las herramientas que pueden hacerlo. Quitar apps preinstaladas libera almacenamiento y recursos en segundo plano, y los kernels personalizados pueden ajustar el rendimiento y el comportamiento de la batería. Los resultados dependen del dispositivo, por eso nuestro escáner primero construye un plan para tu modelo exacto.',
    },
    {
      q: '¿Sigue valiendo la pena rootear en 2026?',
      a: 'Sí, cuando quieres lo que el Android de fábrica todavía se niega a darte: copias completas de apps y sus datos, bloqueo de anuncios y rastreadores en todo el sistema, control de firewall por app y una versión más nueva de Android en teléfonos que el fabricante abandonó. La contrapartida es que las apps bancarias y de pago comprueban root vía Play Integrity — la mayoría se puede sortear, pero es un juego del gato y el ratón continuo.',
    },
    {
      q: '¿Puedo obtener alguno de estos beneficios sin root?',
      a: 'Algunos, parcialmente. Un bloqueador de anuncios por DNS — como el del nivel gratuito de Guardian Angel — funciona sin root y cubre anuncios en apps y navegadores. Las copias completas de datos de apps, desinstalar bloatware, reglas de firewall por app y las ROMs personalizadas sí requieren realmente desbloquear y rootear el dispositivo.',
    },
  ],
  bottomCta: 'Escanea tu dispositivo — gratis',
}

export default why
