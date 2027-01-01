// src/i18n/es/common.ts — diccionario de chrome en español (encabezado,
// pie, selector de idioma, meta por defecto). Contrato: en/common.ts
// (cada archivo no inglés se tipa `typeof en`). GLOSARIO — nunca se
// traduce: nombres de marca y producto (Root My Android, Guardian Angel,
// Rootz, Gurus), nombres de plan (Free / LITE / PRO), terceros (Magisk,
// TWRP, GrapheneOS…), comandos y rutas técnicas, y todos los precios
// ($5.00 / $15.00 — tabla de precios de AGENTS.md). Los textos de
// enlaces y las descripciones de funciones SÍ se traducen.
import type en from '../en/common'

const common: typeof en = {
  metaDescription:
    'Root My Android — escanea tu dispositivo Android y recibe un plan de rooteo / actualización. Sin correo, sin contraseña. Mejoras con límite de plazo, sencillas.',
  navGuides: 'Guías',
  navRoms: 'ROMs',
  navGurus: 'Gurus',
  navPricing: 'Precios',
  modalDismiss: 'Entendido',
  modalWarn: 'Un momento',
  modalOk: 'Confirmado',
  navScan: '¡ESCANEA AHORA!',
  navAccount: 'Mi cuenta',
  langLabel: 'Idioma',
  footerTagline:
    'Escanea tu dispositivo Android y recibe un plan de rooteo / actualización. Sin correo, sin contraseña.',
  navExplore: 'Explorar',
  footerAbout: 'Acerca de',
  themeLight: 'Claro',
  themeDark: 'Oscuro',
  themeSystem: 'Sistema',
  footerProduct: 'Producto',
  footerResources: 'Recursos',
  footerModels: 'Modelos',
  footerLegal: 'Legal',
  footerAccount: 'Mi cuenta',
  footerScan: 'Escaneo',
  footerGuides: 'Guías',
  footerCommandGuard: 'CommandGuard',
  footerMasterKey: 'Master Key',
  footerWhy: '¿Por qué rotear?',
  footerRoms: 'ROMs',
  footerDevices: 'Dispositivos',
  footerKernels: 'Kernels',
  footerRootz: 'Rootz',
  footerGa: 'Guardian Angel',
  footerGurus: 'Gurus',
  footerPricing: 'Precios',
  footerHarness: 'Harness',
  footerParents: 'Para padres',
  footerAgents: 'Para agentes',
  footerMcp: 'MCP',
  footerTerms: 'Términos',
  footerPrivacy: 'Privacidad',
  footerRefunds: 'Reembolsos',
  bannerText:
    'Google exigirá que toda app en dispositivos Android certificados venga de un desarrollador verificado por Google — el despliegue global empieza en 2027. Tu teléfono está a punto de dejar de ser tuyo.',
  bannerDismiss: 'Descartar el aviso',
  bannerCountdown:
    'Quedan <strong>{n}</strong> días para el bloqueo de apps — el despliegue global empieza en 2027. Tu teléfono está a punto de dejar de ser tuyo.',
  bannerPostDeadline: 'El despliegue del bloqueo de apps ya comenzó — mantén Android abierto.',
  // The plans-vs-GURU plain-English box (owner ruling 2026-12-26,
  // verbatim): plans lead, GURU is the secondary purchase — the
  // two-currency system legible in one read.
  plansBox: 'Los planes compran tiempo de herramientas. GURU compra pensamiento de IA. Ambos prepagados, ninguno se renueva.',

  // The "Shipped in the open" trust strip (owner ruling 2026-12-26, the
  // marketing review): the four VERIFIABLE trust facts at every money
  // moment — facts only; testimonials are never quoted without a source.
  trustStripTitle: 'Publicado en abierto',
  trustOpen: 'Código abierto',
  trustOpenSub: 'La app completa y este sitio — código público en GitHub',
  trustFdroid: 'Listado en F-Droid',
  trustFdroidSub: 'Builds verificadas y reproducibles en el repo de F-Droid',
  trustNoTrack: 'Sin rastreadores de terceros',
  trustNoTrackSub: 'Solo first-party, solo con consentimiento — nada llama a casa por defecto',
  trustRefund: '14 días de garantía',
  trustRefundSub: 'En compras de planes con PayPal — VALOR COMPLETO devuelto, SIN necesidad de motivo',

}

export default common
