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
// se mantiene (ignorado en las tarjetas Guardian; Colonel Su lo renderiza
// para Rootz).
import type en from '../en/pricing'

const pricing: typeof en = {
  metaTitle: 'Precios',
  metaDescription:
    'Monitoreo Guardian Angel (LITE $5.00/mes, PRO $30.00/año) y Rootz — el Android AI Harness (LITE $2.00/mes, PRO $15.00/año). Mejoras con límite de plazo — sin correo, sin contraseña, sin renovación automática.',
  h1Before: 'Dos productos. ',
  h1Highlight: 'Mejoras con límite de plazo.',
  lede:
    'Guardian Angel vela por tus dispositivos con plazos de monitoreo mensuales y anuales. Rootz — el Android AI Harness, de modelos abiertos y en el dispositivo — desbloquea las herramientas profesionales con un plazo LITE mensual y un plazo PRO anual. Ambos funcionan con la misma cuenta privada — sin correo, sin contraseña, solo tu número de cuenta. Agrega tiempo con una mejora cuando quieras — sin renovación automática, sin tarjeta guardada.',
  freeH2Name: 'Free',
  freeH2PriceSuffix: ' para siempre',
  freeText:
    'Escaneo del dispositivo en el navegador (ADB de solo lectura), detección de bootloader y desbloqueo, selección del método de rooteo y la biblioteca completa de guías — sin cuenta.',
  freeCta: 'Empieza gratis',
  guardianTiers: [
    {
      badge: '/img/badge-guardian-lite.webp',
      alt: 'Guardian Angel LITE — escudo con un halo',
      name: 'Guardian Angel',
      level: 'LITE',
      price: '$5.00',
      per: 'mes',
      features: [
        'Leer las apps instaladas',
        'Leer los mensajes',
        'Copias de seguridad cifradas a la nube por 72 horas (5 GB)',
        'Cubre hasta 2 dispositivos',
        'Plazo de 30 días — agrega tiempo cuando quieras',
      ],
      ctaLabel: 'Mejorar',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: '/img/badge-guardian-pro.webp',
      alt: 'Guardian Angel PRO — escudo con dos halos',
      name: 'Guardian Angel PRO',
      level: 'PRO',
      price: '$30.00',
      per: 'año',
      features: [
        'Todo lo de Guardian Angel LITE',
        'Leer el registro de llamadas',
        'Ver fotos y medios',
        'Ver cámara y video',
        'Copias de seguridad cifradas permanentes en la nube (5 GB)',
        'Plazo de 365 días — agrega tiempo cuando quieras',
        'Cambia entre LITE y PRO cuando quieras',
      ],
      ctaLabel: 'Mejorar',
      tag: 'Recomendado' as string | null,
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: '/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su — robot android anciano y sabio con un báculo que lleva el emblema SU',
      name: 'Rootz — el Android AI Harness',
      level: 'LITE',
      price: '$2.00',
      per: 'mes',
      features: [
        'Log Analysis con medición',
        'Chequeo de salud del rooteo',
        'IA en el dispositivo — el Harness (incluido, nunca GURU)',
        'Plazo de 30 días — agrega tiempo cuando quieras',
      ],
      ctaLabel: 'Mejorar',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: '/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su — robot android anciano y sabio con un báculo que lleva el emblema SU',
      name: 'Rootz — el Android AI Harness',
      level: 'PRO',
      price: '$15.00',
      per: 'año',
      features: [
        'Log Analysis',
        'IA en el dispositivo — el Harness (incluido, nunca GURU)',
        'Plazo independiente de 1 año',
        'Se combina con cualquier plan Guardian Angel — o va solo',
      ],
      ctaLabel: 'Mejorar',
      tag: null as string | null,
      featured: false,
    },
  ],
  offerSuffix:
    'Mejora única con límite de plazo — sin renovación automática, sin tarjeta guardada.',
  footnote:
    'Todas las mejoras tienen límite de plazo: agrega tiempo cuando quieras — sin renovación automática, sin tarjeta guardada. Los usuarios de Guardian Angel pueden cambiar entre LITE y PRO cuando quieran; Rootz PRO corre en un plazo de 1 año y funciona con o sin plan Guardian Angel. El pago con tarjeta de los planes se hace en la página de cuenta a través de PayPal. GURU es solo la unidad de inferencia: 1.00 GURU = $1.00, gastado por uso en los Gurus y nunca en tiempo de plan. Los paquetes de funciones se están finalizando — la alineación de arriba es la oferta vigente.',
}

export default pricing
