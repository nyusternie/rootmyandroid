// src/i18n/es/pricing.ts — diccionario de la página de precios en
// español. Contrato: en/pricing.ts. Glosario de en/common.ts: nombres de
// producto y plan (Guardian Angel LITE / PRO, Rootz LITE / PRO) y
// PRECIOS no se traducen — el precio queda '$5.00'/'$15.00'/'$30.00'/
// '$2.00' con priceCurrency USD en cada idioma (tabla de AGENTS.md; los
// descuentos nunca van codificados en clientes). Órdenes del propietario
// 2026-12-21: Rootz LITE reprecio $2.50 → $2.00 (enmienda al catálogo
// r.41); formato de dinero con decimales explícitos ($2.00, nunca $2);
// nombres de nivel EN MAYÚSCULAS (LITE/PRO); Rootz se presenta ante
// todo como el Android AI Harness (IA abierta, en el dispositivo — sin
// nombres de familias de modelos). Cambio de catálogo r.41
// (2026-12-19): Guardian Angel Pro ahora es $30/365 días (antes
// $15/30 días) — el marco LITE=mensual, PRO=anual. Barrido de lenguaje
// r.25: las palabras "suscripción"/"Suscribirse" están PROHIBIDAS — son
// "mejoras con límite de plazo" y el CTA dice "Mejorar". Los alt de los
// niveles Guardian son los aria-labels de las marcas SVG; el campo badge
// se mantiene (ignorado en las tarjetas Guardian; Colonel Soo lo renderiza
// para Rootz).
import type en from '../en/pricing'

const pricing: typeof en = {
  metaTitle: 'Precios',
  metaDescription:
    'Monitoreo Guardian Angel (LITE $5.00/mes, PRO $30.00/año) y Rootz — el Android AI Harness (LITE $2.00/mes, PRO $15.00/año). Mejoras con límite de plazo — sin correo, sin contraseña, sin renovación automática.',
  h1Before: 'Dos productos. ',
  h1Highlight: 'Mejoras con límite de plazo.',
  ledeLines: [
    'Guardian Angel cuida tus dispositivos — términos de monitorización mensuales y anuales.',
    'Rootz — el Android AI Harness, modelos abiertos y todo en tu dispositivo — desbloquea herramientas profesionales con un término LITE mensual y un PRO anual.',
    'Ambos funcionan con la misma cuenta basada en privacidad: sin correo, sin contraseña, solo tu número de cuenta. Añade tiempo cuando quieras — sin renovación automática, sin tarjeta guardada.',
  ],
  freeH2Name: 'Free',
  freeH2PriceSuffix: ' para siempre',
  freeText:
    'Escaneo del dispositivo en el navegador (ADB de solo lectura), detección de bootloader y desbloqueo, selección del método de rooteo y la biblioteca completa de guías — sin cuenta.',
  freeCta: 'Empieza gratis',
  // The mobile Plans screen details mirrored on /pricing (owner
  // order 2027-01-01): the prepaid line, the guarantee wording and
  // the payment note.
  prepaidLine: 'TODOS los planes son prepagados - AÑADE tiempo cuando quieras, SIN renovación automática, SIN información de pago guardada.',
  guaranteeTitle: 'Garantía de reembolso de 14 días',
  guaranteeNote: 'En compras de planes con PayPal — VALOR COMPLETO devuelto, SIN necesidad de motivo.',
  payNote: 'Paga con PayPal o con tarjeta de crédito/débito — NO hace falta cuenta de PayPal para tarjetas bancarias/débito.',
  guardianTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp',
      alt: 'Guardian Angel LITE — robot verde con un halo dorado',
      name: 'Guardian Angel LITE',
      price: '$5.00',
      per: 'mes',
      features: [
        'Leer las apps instaladas',
        'Leer los mensajes',
        'Cubre hasta 2 dispositivos',
        'Plazo de 30 días — agrega tiempo cuando quieras',
      ],
      ctaLabel: 'Mejorar a LITE',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp',
      alt: 'Guardian Angel PRO — robot verde con dos halos dorados',
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: 'año',
      features: [
        'Todo lo de Guardian Angel LITE',
        'Leer el registro de llamadas',
        'Ver fotos y medios',
        'Ver cámara y video',
        'Cubre hasta 5 dispositivos',
        'Plazo de 365 días — agrega tiempo cuando quieras',
        'Cambia entre LITE y PRO cuando quieras',
      ],
      ctaLabel: 'Mejorar a PRO',
      tag: 'Recomendado' as string | null,
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — robot android anciano y sabio con un báculo que lleva el emblema SU',
      name: 'Rootz LITE',
      price: '$2.00',
      per: 'mes',
      features: [
        'IA en el dispositivo — el Harness (incluido, nunca GURU)',
        'Túnel de relay + terminal remota — cifrado de extremo a extremo',
        'Clientes de sincronización segura — aprueba cada cliente nuevo en el teléfono',
        'Log Analysis con medición — 10 ejecuciones por ventana móvil de 30 días',
        'Chequeo de salud del rooteo',
        'Copias de seguridad cifradas en la nube — efímeras 72 h, 5 GB',
        'Plazo de 30 días — agrega tiempo cuando quieras',
      ],
      ctaLabel: 'Mejorar a LITE',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — robot android anciano y sabio con un báculo que lleva el emblema SU',
      name: 'Rootz PRO',
      price: '$15.00',
      per: 'año',
      features: [
        'Todo lo de Rootz LITE',
        'Log Analysis sin medición',
        'Editor de terminal',
        'Trae tu propio proveedor de IA',
        'Copias de seguridad cifradas en la nube — retención de 365 días, 5 GB',
        'Plazo independiente de 1 año',
        'Se combina con cualquier plan Guardian Angel — o va solo',
      ],
      ctaLabel: 'Mejorar a PRO',
      tag: 'Recomendado' as string | null,
      featured: true,
    },
  ],
  offerSuffix:
    'Mejora única con límite de plazo — sin renovación automática, sin tarjeta guardada.',
  footnotePoints: [
    'Todas las mejoras tienen límite de plazo — añade tiempo cuando quieras. Sin renovación automática, sin tarjeta guardada.',
    'Los usuarios de Guardian Angel pueden cambiar entre LITE y PRO en cualquier momento; Rootz PRO funciona un año y no requiere un plan de Guardian Angel.',
    'Paga con PayPal o con tarjeta de crédito/débito — NO hace falta cuenta de PayPal para tarjetas bancarias/débito.',
    'GURU es solo la unidad de inferencia: 1.00 GURU = $1.00 USD, se gasta por uso en los Gurus y nunca en tiempo de plan.',
    'Los paquetes de funciones se están finalizando — la alineación de arriba es la oferta actual.',
  ],
  refundKicker: 'Política de reembolsos',
  refundNote: 'Las compras con PayPal llevan nuestra garantía de devolución de 14 días; los pagos con cripto son definitivos salvo contadas excepciones — consulta la ',
  refundLink: 'Política de reembolsos',
  faqTitle: 'Preguntas sobre precios',
  faq: [
    {
      q: '¿Qué es gratis para siempre?',
      a: 'Los escaneos — web y de dispositivo — son gratis para siempre. Las guías de rooteo también, y el soporte humano sigue siendo gratis.',
    },
    {
      q: '¿Qué pasa cuando mi plan expiraEl rooteo hecho con Rootz sigue hecho — solo se detienen los servicios de pago. Las copias caducan según su calendario normal: Rootz LITE conserva cada copia 72 horas, Rootz PRO conserva 365 días — contados desde la creación de la copia, con el plan activo o no.',
      a: 'El rooteo hecho con Rootz sigue hecho — solo se detienen los servicios de pago. Copias de seguridad: Rootz LITE conserva 72 horas, Rootz PRO conserva 365 días.',
    },
    {
      q: '¿Cuál es el pago mínimo en criptomonedas?',
      a: '$1.00 es el mínimo del producto — se aceptan BTC, LTC, XRP, TON y más. Los mínimos por moneda los fija el procesador de pagos y se vuelven a comprobar al pagar.',
    },
    {
      q: '¿Puedo pagar con PayPal?',
      a: 'Sí — PayPal está disponible en las páginas de account, Rootz y Guardian Angel, junto con las criptomonedas.',
    },
    {
      q: '¿Cómo funciona la facturación de GURU?',
      a: 'GURU es solo la unidad de inferencia: recarga abierta, cualquier importe, mínimo 1.00 GURU = $1.00 USD — sin paquetes. La inferencia se factura una vez por turno, y GURU nunca compra tiempo de plan.',
    },
    {
      q: '¿Cuál es la política de reembolsos?',
      a: 'Las compras con PayPal tienen nuestra garantía de devolución de 14 días — precio completo, sin necesidad de justificación, una por compra. Los pagos en criptomonedas son finales con excepciones muy limitadas, y la GURU energy no es reembolsable. La política completa está en nuestra página de política de reembolsos.',
    },
    {
      q: '¿Existen descuentos?',
      a: 'No. Los precios son los precios.',
    },
  ],
}

export default pricing
