// src/i18n/es/guardian.ts — diccionario de la página de producto
// Guardian Angel en español. Contrato: en/guardian.ts. Aplica el
// glosario de en/common.ts; los nombres de nivel ("Guardian Angel FREE"…)
// y los precios no se traducen. Los arreglos de niveles y FAQ alimentan
// AMBOS el markup visible Y el JSON-LD — los datos estructurados reflejan
// la copia en cada idioma.
import type en from '../en/guardian'

const guardian: typeof en = {
  metaTitle: 'Guardian Angel — gestión parental de dispositivos Android',
  metaDescription:
    'Guardian Angel es la app de gestión parental que respeta la privacidad: estadísticas de uso, bloqueo de anuncios y monitoreo de mensajes y llamadas en LITE ($5.00/30 días) y PRO ($30.00/365 días). Cifrada en el cliente; resúmenes de IA en desarrollo.',
  schemaDescription:
    'Gestión parental de dispositivos para tu familia: estadísticas de uso, bloqueo de anuncios y monitoreo de mensajes, llamadas y medios hasta 5 dispositivos en PRO (2 en LITE) — cifrado en el cliente, con resúmenes de actividad por IA en desarrollo.',
  heroH1Before: 'Guardian Angel — ',
  heroH1Highlight: 'vela por ellos',
  heroH1After: ', sin vigilarlo todo.',
  heroLede:
    'Guardian Angel es la gestión parental de dispositivos para tu familia. Tú mismo la instalas y configuras en el dispositivo de tu hijo, y reporta a tu cuenta privada — sin correo, sin contraseña, y todo cifrado en el dispositivo antes de salir. La asistencia de IA se está construyendo para convertir esa actividad en resúmenes tranquilos y legibles.',
  heroDownload: 'Descarga Guardian Angel',
  heroPlans: 'Ver planes y precios',
  heroImgAlt:
    'Ilustración de The Guardian Angel — el robot android verde con halo dorado — protegiendo un smartphone que muestra estadísticas de uso de apps',
  videoH2: 'Mira la película',
  videoP:
    'Noventa segundos de grabaciones reales: la sincronización, la protección y la vista de la cuenta sobre cada teléfono administrado.',
  videoFallback: 'Tu navegador no soporta la etiqueta de video.',
  plansH2: 'Planes que respetan a tu familia',
  plansP:
    'Empieza gratis y mejora cuando necesites más. Cada plan es una mejora con límite de plazo: agrega tiempo cuando quieras — sin renovación automática, sin tarjeta guardada.',
  tiers: [
    {
      name: 'Guardian Angel FREE',
      price: '$0.00',
      per: 'para siempre',
      features: [
        'Estadísticas de uso a corto plazo de cada app',
        'Bloqueador de anuncios por DNS',
        'Limpieza y mantenimiento',
      ],
    },
    {
      name: 'Guardian Angel LITE',
      price: '$5.00',
      per: '30 días',
      features: [
        'Leer las apps instaladas',
        'Leer los mensajes',
        'Copias de seguridad cifradas a la nube por 72 horas (5 GB)',
        'Cubre hasta 2 dispositivos',
        '30 días por recarga — agrega tiempo cuando quieras',
      ],
    },
    {
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: '365 días',
      features: [
        'Todo lo de Guardian Angel LITE',
        'Leer el registro de llamadas',
        'Ver fotos y medios',
        'Ver cámara y video',
        'Copias de seguridad cifradas permanentes en la nube (5 GB)',
        '365 días por recarga — agrega tiempo cuando quieras',
        'Cambia entre LITE y PRO cuando quieras',
      ],
    },
  ],
  plansNoteBefore: 'Los paquetes de funciones se están finalizando — la alineación en nuestra ',
  plansNoteLink: 'página de precios',
  plansNoteEnd: ' es la oferta vigente.',
  encH2: 'Cifrado en el cliente — sin preocupaciones de privacidad, por diseño',
  encPStrong: 'Todo lo que Guardian Angel sincroniza se cifra en el dispositivo de tu hijo antes de salir, con una clave que sostienes tú y nunca nosotros.',
  encPRest:
    ' Estadísticas de uso, mensajes, registro de llamadas, fotos — lo que cubra tu plan llega a nuestros servidores como texto cifrado que no podemos descifrar, ligado a un número de cuenta que no identifica a nadie. No podemos leer los datos de tu hijo, no podemos recuperar una clave perdida y no existe perfil personal de tu hijo — los únicos registros son tu número de cuenta y los datos cifrados del dispositivo administrado.',
  encFoss:
    'Código abierto bajo la Licencia MIT — cualquiera puede revisar el cifrado por sí mismo en github.com/nyusternie/rootmyandroid.',
  encLi1: 'Sin correo, sin contraseña, sin nombre, sin número de teléfono — no hay campo donde ingresarlos.',
  encLi2: 'Sin identificadores publicitarios ni rastreo entre sitios de ningún tipo.',
  encLi3: 'Sin venta, alquiler ni intercambio de tus datos con nadie.',
  encLi4: 'Tú mismo instalas y configuras la app; sincroniza con tu número de cuenta y con el de nadie más.',
  encNoteBefore: 'Los detalles completos están en nuestra ',
  encNoteLink: 'Política de Privacidad',
  encNoteEnd: ', incluido exactamente qué se guarda y por qué.',
  aiH2: 'Guardian Angel AI',
  aiBadge: 'PLANNED',
  aiP:
    'Guardian Angel AI está en nuestra hoja de ruta y en desarrollo — no es parte de ningún plan que puedas comprar hoy. Su trabajo es reducir el ruido, no vigilar más: convierte la actividad filtrada localmente en resúmenes que un padre de verdad puede leer, y se explica a medida que avanza. Tu guía es el propio Guardian Angel — el robot verde del halo dorado de nuestras ilustraciones: observa en silencio y luego explica.',
  aiLi1Strong: 'Categorización de apps y uso',
  aiLi1Rest: ' — qué tipo de apps llenan el día de tu hijo.',
  aiLi2Strong: 'Agrupado de alertas duplicadas',
  aiLi2Rest: ' — un hallazgo en lugar de cincuenta notificaciones.',
  aiLi3Strong: 'Resúmenes de actividad',
  aiLi3Rest: ' — un resumen legible para padres, en tu horario.',
  aiLi4Strong: 'Explicaciones',
  aiLi4Rest: ' — por qué una regla generó una alerta, en lenguaje claro.',
  aiLi5Strong: 'Recomendaciones de sensibilidad de alertas',
  aiLi5Rest: ' — ajusta las reglas con razones, no adivinanzas.',
  aiLi6Strong: 'Tu ciclo de retroalimentación',
  aiLi6Rest: ' — marca lo que sirva, falso positivo, o ignorar similares.',
  aiWhereH3: 'Dónde ocurre el procesamiento — rotulado en cada pantalla',
  aiWhereP: 'Cada resultado de IA lleva una etiqueta visible de procesamiento para que siempre sepas a dónde fueron los datos de tu familia:',
  aiWhereLi1Strong: 'En el dispositivo',
  aiWhereLi1Rest: ' — filtrado y categorización que nunca salen del teléfono.',
  aiWhereLi2Strong: 'IA en la nube — datos de actividad minimizados',
  aiWhereLi2Rest: ' — solo agregados y categorías, enviados con tu consentimiento.',
  aiWhereLi3Strong: 'IA en la nube — contenido sensible',
  aiWhereLi3Rest: ' — solo si algún día se aprueba tal procesamiento, y solo con una autorización separada y exacta para esa categoría.',
  aiWhereLi4Strong: 'Proveedor externo — nombre del proveedor',
  aiWhereLi4Rest: ' — cuando se usa un modelo de terceros, su nombre va en la etiqueta.',
  aiMediaP:
    'El procesamiento de medios viene desactivado por defecto y fuera del lanzamiento inicial. Los mensajes y medios crudos jamás se suben por defecto — los resúmenes de IA trabajan con datos de actividad filtrados localmente y minimizados.',
  aiChooseH3: 'Tú eliges, categoría por categoría',
  aiChooseP:
    'Controles separados para decisiones separadas: filtrado local; resúmenes de IA en la nube; procesamiento del contenido de mensajes, si algún día se soporta; procesamiento de medios; selección de proveedor y modelo donde esté permitido; retención y borrado. Revocar el procesamiento en la nube nunca borra tus reglas locales — el monitoreo sigue funcionando en el dispositivo, exactamente igual que antes.',
  aiNeverH3: 'Lo que Guardian Angel AI nunca hará',
  aiNeverLi1: 'Tomar decisiones disciplinarias autónomas — castigar, bloquear o contactar a alguien.',
  aiNeverLi2: 'Diagnosticar salud mental ni declarar contenido "seguro".',
  aiNeverLi3: 'Expandir en silencio lo que se monitorea.',
  aiNeverLi4: 'Garantizar resultados de seguridad — informa a los padres; no los reemplaza.',
  billH2: 'Cómo se facturará el uso de IA',
  billP1:
    'El tiempo de tu mejora de Guardian Angel y el uso de IA son cosas distintas y seguirán siéndolo: el plan, una asignación de IA incluida, uso de inferencia prepagado adicional y uso BYOK que pagas directamente a tu propio proveedor. Antes del primer cargo verás la función y la tarea, el proveedor y el modelo, el cargo máximo estimado y un tope estricto de gasto por sesión — y la sesión se detiene limpiamente en ese tope.',
  billPanelStrong: 'Las herramientas locales son gratis. La IA en la nube usa tu asignación incluida o tu uso de IA prepagado. Sin sobrecargos automáticos.',
  billPanelRest: ' Sin descubierto, sin recargas automáticas y el historial de facturación nunca contiene mensajes ni contenido de prompts.',
  builtinH2: '¿Ya usas los controles integrados?',
  builtinPBefore:
    "Guardian Angel agrega la capa de monitoreo sobre los controles integrados de Android y Google Family Link — no los reemplaza. Nuestra ",
  builtinLink: 'guía de controles parentales',
  builtinPEnd:
    ' recorre las tres capas e incluye una comparación lado a lado para que decidas qué necesita tu familia en realidad.',
  faqH2: 'Preguntas frecuentes',
  faqs: [
    {
      q: '¿Qué es Guardian Angel?',
      a: "Guardian Angel es nuestra app de gestión parental de dispositivos: tú mismo la instalas y configuras en el dispositivo de tu hijo, y reporta a tu cuenta privada. El nivel gratis incluye estadísticas de uso a corto plazo de cada app, un bloqueador de anuncios por DNS y limpieza y mantenimiento; LITE y PRO agregan visibilidad de mensajes, apps, llamadas y medios hasta 2 dispositivos en LITE, 5 en PRO.",
    },
    {
      q: '¿Necesito un correo o una cuenta?',
      a: 'Sin correo y sin contraseña — las cuentas son números aleatorios de 16 dígitos, y el propio número es la credencial. Nada de ti ni de tu hijo queda atado a un nombre, una dirección o un número de teléfono.',
    },
    {
      q: '¿Qué incluyen los planes LITE y PRO?',
      a: 'LITE ($5.00 / 30 días) lee las apps instaladas y los mensajes, cubriendo hasta 2 dispositivos por cuenta. PRO ($30.00 / 365 días) agrega registro de llamadas, fotos y medios, cámara y video, y hasta 5 dispositivos por cuenta. Ambos son mejoras con límite de plazo — sin renovación automática, sin tarjeta guardada — y puedes cambiar entre LITE y PRO cuando quieras.',
    },
    {
      q: '¿Quién puede leer los mensajes y fotos de mi hijo?',
      a: 'Solo tú. Todo lo que Guardian Angel sincroniza se cifra en el dispositivo antes de subirlo, con una clave que sostienes tú y nunca nosotros — no podemos descifrar tus datos de monitoreo. Los resúmenes de IA, cuando lleguen, usan datos de actividad filtrados y minimizados localmente, y el contenido de mensajes solo se procesa si esa categoría exacta fue autorizada aparte por ti.',
    },
    {
      q: '¿Guardian Angel AI toma decisiones sobre mi hijo?',
      a: 'No. Guardian Angel AI se está construyendo para resumir y explicar — agrupar alertas duplicadas, categorizar el uso de apps y explicar por qué se disparó una regla — nunca para castigar, bloquear, diagnosticar ni contactar a nadie de forma autónoma. Es una función planificada y no es parte de ningún plan vigente.',
    },
  ],
  faqDownload: 'Descarga Guardian Angel',
  faqPlans: 'Planes y precios',
}

export default guardian
