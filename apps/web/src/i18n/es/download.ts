// src/i18n/es/download.ts — diccionario de la página de descargas en
// español. Contrato: en/download.ts. Nombres de archivo APK, nombres de
// paquete, URLs, nombres de tiendas y cadenas de versión no se traducen.
import type en from '../en/download'

const download: typeof en = {
  metaTitle: 'Descarga las apps',
  metaDescription:
    'Descarga Root My Android — el cliente destacado, APK directo. Apple App Store y Google Play llegan pronto. Los APKs de Rootz y Guardian Angel siguen disponibles.',
  h1: 'Descarga las apps',
  tagline: 'Descargas directas de APK — cada build se instala directo desde esta página.',
  heroCta: 'Descarga la build más reciente',
  heroInstall: 'Cómo instalar',
  heroArtAlt:
    'El súper héroe SU de Root My Android — un robot android verde con capa roja sosteniendo un diamante amarillo brillante, tres baldosas de apps flotando a su alrededor',
  trustAndroid: 'Android 7.0+',
  trustSigned: 'APKs firmados',
  trustFree: 'Núcleo de escaneo gratis, sin cuenta',
  featuredEyebrow: 'Cliente destacado',
  featuredStatus: 'Build continua desde master — un APK fresco en cada corrida de CI',
  featuredArtAlt:
    'El súper héroe SU de Root My Android — un robot android verde con capa roja y el escudo SU amarillo en el pecho',
  appStoreName: 'Apple App Store',
  playStoreName: 'Google Play',
  comingSoon: 'Muy pronto',
  appsH2: 'Tres apps, una página de descargas',
  appsNote: 'Cada APK se instala directamente — sin cuenta de tienda.',
  downloadCta: 'Descargar',
  packageLabel: 'Paquete',
  featuredBadge: 'Build más reciente',
  rootzBadge: 'Vista previa continua',
  guardianBadge: 'Build continua',
  featuredPoint1: 'Escaneo del dispositivo de solo lectura por ADB',
  featuredPoint2: 'Copias de seguridad cifradas a tu cuenta',
  featuredPoint3: 'Dispositivos Guardian emparejados y herramientas',
  rootzPoint1: 'Emparejamiento y shell por ADB inalámbrico',
  rootzPoint2: 'Demonio de relé en teléfonos sin root',
  rootzPoint3: 'Editor de terminal y análisis de logs (Pro)',
  guardianPoint1: 'Estadísticas de uso y bloqueo de anuncios',
  guardianPoint2: 'Monitoreo de mensajes y registro de llamadas',
  guardianPoint3: '2 dispositivos en Lite, 5 en Pro por cuenta',
  rootzH2: 'Rootz',
  rootzArtAlt:
    'Colonel Soo — un robot android verde anciano con barba blanca, lentes redondos y túnica gris, sosteniendo un báculo con el diamante SU amarillo',
  guardianH2: 'Guardian Angel',
  guardianArtAlt: 'The Guardian Angel — un robot android verde con un halo dorado fino',
  startH2: '¿No sabes qué build elegir?',
  startP: 'Empieza con el escaneo gratis en el navegador — sin instalar, sin cuenta.',
  startCta: 'Abrir el escaneo gratis',
  installH2: 'Instalar',
  installStep1: 'Descarga el APK en tu dispositivo Android.',
  installStep2Before: 'Ábrelo y permite ',
  installStep2Strong: 'instalar apps de origen desconocido',
  installStep2After: ' para tu navegador cuando Android te lo pida.',
  installStep3Before: 'Toca ',
  installStep3Strong: 'Instalar',
  installStep3After: '.',
  scanH3: 'La comprobación de seguridad de Google',
  scanP:
    'Al instalar el APK, Google Play Protect ofrece analizarlo. Ese aviso es normal para cualquier app instalada fuera de Play Store: toca «Send this time» y Play Protect confirma que la compilación está limpia.',
  scanStep1: 'Toca «Send this time» cuando Play Protect lo pregunte.',
  scanStep2: 'Play Protect informa «No harmful apps found».',
  scanStep1Alt:
    'Diálogo de Google Play Protect: «Send app for a security check?» con el botón Send this time',
  scanStep2Alt: 'Pantalla de resultado de Play Protect: «No harmful apps found»',
  verifyH3: 'Verifica lo que descargas',
  verifyP:
    'La build destacada y Guardian Angel están firmados con nuestra clave de subida vigente. La vista previa de Rootz está firmada con una clave de depuración pública — solo vista previa.',
  verifyCurrent: 'Clave de subida vigente (SHA-256)',
  verifyNote:
    'Compara el certificado de firma contra esta huella con apksigner o tu gestor de archivos.',
  requiresBefore:
    'Requiere Android 7.0 (API 24) o posterior. Compara los APKs destacado y Guardian contra la huella de arriba, o navega las ',
  requiresLink: 'notas de la versión',
  requiresAfter: '.',
  previewNote:
    'Estas son builds de vista previa — las funciones del producto llegan por etapas. El nivel gratis cubre el escaneo básico y la documentación.',
  sideloadTitle: 'Antes de hacer sideload',
  sideloadApp: 'Descargando',
  sideloadStep1: 'Toca «Continuar a la descarga» — el APK llega a tu carpeta de Descargas.',
  sideloadStep2: 'Android pregunta por apps desconocidas: permite instalaciones para tu navegador (una sola vez).',
  sideloadStep3: 'Abre el APK desde la notificación o tu app de Descargas y toca «Instalar».',
  sideloadNote:
    'El APK destacado y Guardian Angel están firmados con nuestra clave de subida vigente; la vista previa de Rootz va firmada en modo depuración. Android rechaza actualizaciones a través de un cambio de firma — desinstala primero una build anterior.',
  sideloadContinue: 'Continuar a la descarga',
  sideloadCancel: 'Cancelar',
  kernelH2: 'Kernels',
  kernelBlurb: 'descarga gratuita, root KernelSU integrado, mantenidos por nosotros.',
  kernelCta: 'Ver nuestros kernels',
}

export default download
