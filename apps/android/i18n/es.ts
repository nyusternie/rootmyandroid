/**
 * apps/android/i18n/es.ts — the Spanish dictionary, generic Spanish
 * (es-ES law: covers es-US/es-MX; owner ruling 2026-12-21), the FIRST
 * locale registered after the scaffold (owner order 2026-12-21 evening:
 * "i want to see the new localization on the Pixel 5").
 *
 * THE PARITY LAW: this file is typed `typeof en` — completeness and
 * exact key-set are COMPILER-ENFORCED; a missing or extra key fails
 * tsc. Every {token} in a template is interpolated at runtime and MUST
 * survive translation verbatim.
 *
 * COPY LAWS carried (same as en.ts): LITE/PRO ALL CAPS; money with
 * EXPLICIT decimals ($5.00, never $5 — USD amounts are not reformatted);
 * the GURU rate line verbatim 1.00 GURU = $1.00 USD; the brand glossary
 * do-not-translate (GURU · Rootz · Guardian Angel · Sage · The Elder ·
 * rootzd · CorpseFinder · Terminal Editor · Log Analysis · Root My
 * Android); no "suscripción" (the r.25 dead word, Spanish arm); no
 * future-tense teases; informal tú (the contributor-established voice).
 *
 * Wave-2 v1 boundary HOLDS here (documented in en.ts): pure-module
 * jest-pinned literals (scan.ts status tokens, privacy.ts toggle
 * labels/stateLabels/RELAY_CUT_WARNING, apps.ts compStateLabel/
 * shareSheetMessage/maskAccountTail) stay English in this build — the
 * screens that surface them render those pockets in English inside
 * Spanish prose. Moving them is the sanctioned deliberate follow-up
 * with test updates; this file is not that wave.
 *
 * @format
 */

import { en } from './en';

export const es: typeof en = {
  // ── shared.tsx: the plan catalog ──────────────────────────────────
  plan_guardian_lite_label: 'Guardian Angel LITE',
  plan_guardian_lite_price: '$5.00',
  plan_guardian_lite_period: '30 días',
  plan_guardian_lite_f1: 'Leer apps instaladas',
  plan_guardian_lite_f2: 'Leer mensajes',
  plan_guardian_lite_f3: 'Copias de seguridad cifradas en la nube con vigencia de 72 horas (5 GB)',
  plan_guardian_lite_f4: 'Cubre hasta 2 dispositivos',
  plan_guardian_pro_label: 'Guardian Angel PRO',
  plan_guardian_pro_price: '$30.00',
  plan_guardian_pro_period: '365 días',
  plan_guardian_pro_f1: 'Todo lo de LITE',
  plan_guardian_pro_f2: 'Leer el registro de llamadas',
  plan_guardian_pro_f3: 'Ver fotos y multimedia',
  plan_guardian_pro_f4: 'Ver cámara / video',
  plan_guardian_pro_f5: 'Copias de seguridad cifradas en la nube permanentes (5 GB)',
  plan_guardian_pro_f6: 'Cubre hasta 5 dispositivos',
  plan_rootz_lite_label: 'Rootz LITE',
  plan_rootz_lite_price: '$2.00',
  plan_rootz_lite_period: '30 días',
  plan_rootz_lite_f1: 'Metered Log Analysis',
  plan_rootz_lite_f2: 'Root health check',
  plan_rootz_pro_label: 'Rootz PRO',
  plan_rootz_pro_price: '$15.00',
  plan_rootz_pro_period: '365 días',
  plan_rootz_pro_f1: 'Terminal Editor',
  plan_rootz_pro_f2: 'Log Analysis',

  // ── shared.tsx: TelemetryConsentSheet (posture A) ─────────────────
  consent_title: 'La app se cerró inesperadamente',
  consent_body:
    '¿Nos ayudas a arreglarlo? Ambas opciones son anónimas, están desactivadas por defecto y puedes cambiarlas cuando quieras en Ajustes.',
  consent_crash: 'Enviar informes de errores anónimos.',
  consent_usage: 'Enviar estadísticas de uso anónimas.',
  consent_privacy: 'Política de privacidad',
  consent_need: 'Elige al menos una opción — o toca Ahora no.',
  consent_not_now: 'Ahora no',
  consent_enable: 'Activar',
  consent_a11y_dismiss: 'Descartar el consentimiento de telemetría',
  consent_a11y_privacy: 'Abrir la política de privacidad en el sitio web',
  consent_a11y_not_now: 'Ahora no',
  consent_a11y_enable: 'Activar la telemetría seleccionada',

  // ── shared.tsx: ShareSheet ────────────────────────────────────────
  share_sheet_title: 'Root My Android',
  share_title: '¿Disfrutas de Root My Android?',
  share_body: 'Comparte la app — así otros dueños de Android nos encuentran.',
  share_no_thanks: 'No, gracias',
  share_share: 'Compartir',
  share_a11y_dismiss: 'Descartar la sugerencia de compartir',
  share_a11y_no_thanks: 'No, gracias',
  share_a11y_share: 'Compartir Root My Android',
  chip_guru_setup: 'Configurar',

  // ── shared.tsx: ConfirmSheet + Badge + BackRow ────────────────────
  confirm_cancel: 'Cancelar',
  learn_more: 'Más información',
  acc_topup_title: 'Recargas',
  backups_sheet_title: 'Copias cifradas',
  a11y_learn_more: 'Más sobre {label}',
  acc_topup_short: 'Recarga en la web: https://rootmyandroid.com/account',
  confirm_a11y_dismiss: 'Descartar la confirmación',
  confirm_a11y_cancel: 'Cancelar la confirmación',
  badge_pro: 'PRO',
  back_a11y: 'Volver a {label}',

  // ── shared.tsx: useTrackers + useRootzInstaller ───────────────────
  trackers_db_failed: 'No se pudo cargar la base de datos de rastreadores. Revisa tu conexión e inténtalo de nuevo.',
  trackers_scan_failed: 'El análisis falló.',
  installer_unavailable: 'El instalador de Rootz no está disponible en esta compilación.',
  installer_start_failed: 'No se pudo iniciar la instalación de Rootz.',
  installer_not_installed: 'Rootz todavía no está instalado.',

  // ── App.tsx: UpdateSheet ──────────────────────────────────────────
  update_a11y_dismiss: 'Descartar el aviso de actualización',
  update_title: 'Actualización disponible',
  update_version: 'Versión {version}',
  update_version_mb: ' — {mb} MB',
  update_scanner_pre_warn:
    'El escáner de seguridad del teléfono puede mostrar una pantalla de advertencia por instalar fuera de las tiendas de apps — incluso “Esta app puede ser dañina”. Esa pantalla es normal; si aparece, toca “Instalar de todos modos” para continuar.',
  update_downloading: 'Descargando la actualización…',
  update_installer_opened: 'Instalador abierto — confirma la instalación en el teléfono.',
  update_skip: 'Omitir esta versión',
  update_a11y_skip: 'Omitir esta versión',
  update_downloading_short: 'Descargando…',
  update_upgrade_now: 'Actualizar ahora',
  update_a11y_upgrade: 'Actualizar ahora',

  // ── App.tsx: shell ────────────────────────────────────────────────
  tab_scan: 'Escanear',
  tab_device: 'Dispositivo',
  tab_files: 'Archivos',
  account_title: 'Cuenta',
  account_done: 'Listo',
  a11y_qr: 'Escanear el código QR para sincronizar con la web',
  a11y_account: 'Cuenta',
  about_title: 'Acerca de',
  about_opensource: 'Código abierto (MIT)',
  about_website: 'Sitio web',
  about_community: 'Comunidad',
  about_check_updates: 'Buscar actualizaciones',
  about_version_dash: 'Versión —',
  about_version: 'Versión {version}',
  about_checking: 'Comprobando…',
  about_up_to_date: 'Actualizada ({version})',

  // ── App.tsx: the QR scanner modal ──────────────────────────────────
  qr_pair_title: 'Vincular un dispositivo',
  qr_scan_title: 'Escanear para sincronizar con la web',
  qr_close: 'Cerrar',
  qr_scanned: 'Escaneado',
  qr_save: 'Guardar como dispositivo vinculado',
  qr_saved_note: 'El dispositivo queda guardado en este teléfono. No se sube nada.',
  qr_decode_note:
    'Se decodifica en el dispositivo. Usa Cuenta → Vincular un dispositivo nuevo para guardar un código como dispositivo vinculado.',
  qr_hint: 'Apunta la cámara al código QR que muestra el cliente web.',

  // ── ScanScreen ─────────────────────────────────────────────────────
  scan_title: 'Análisis del dispositivo',
  scan_intro: 'Analiza este dispositivo para planear un root o una actualización.\nEl análisis es GRATIS.',
  scan_device_panel: 'Dispositivo',
  scan_model: 'Modelo',
  scan_android: 'Android',
  scan_build: 'Compilación',
  scan_bootloader: 'Bootloader',
  scan_no_bootloader_props: 'el bootloader no expone propiedades',
  scan_root_panel: 'Estado de root',
  scan_rooted: 'Con root',
  scan_yes: 'Sí',
  scan_no: 'No',
  scan_integrity: 'Integridad',
  scan_integrity_note:
    'La integridad se deriva del estado del bootloader en el dispositivo — no es un veredicto de Play Integrity.',
  scan_details_panel: 'Detalles de la compilación',
  scan_manufacturer: 'Fabricante',
  scan_codename: 'Nombre en clave',
  scan_brand: 'Marca',
  scan_hardware: 'Hardware',
  scan_abi: 'ABI',
  scan_build_tags: 'Etiquetas de compilación',
  scan_security_patch: 'Parche de seguridad',
  scan_fingerprint: 'Huella de compilación',
  scan_age_unknown: 'antigüedad desconocida',
  scan_age_days: 'hace {days} días',
  scan_unknown: 'desconocido',

  // ── ScanScreen: the scan action + properties list ────────────────
  scan_run: 'Ejecutar análisis',
  scan_scanning: 'Analizando…',
  scan_runs_note: 'El análisis se ejecuta en el dispositivo.\nNo se envía nada hasta que elijas hacer una copia de seguridad.',
  scan_failed: 'El análisis falló en este dispositivo.',
  scan_props_all: 'Propiedades del dispositivo ({total})',
  scan_props_filtered: 'Propiedades del dispositivo ({shown} de {total})',
  scan_filter_ph: 'Filtrar propiedades…',
  scan_no_props: 'No hay propiedades que coincidan.',
  scan_props_note: 'Volcado completo de getprop, de solo lectura desde el dispositivo. Nada de aquí sale del teléfono.',

  // ── ScanScreen: the backup audit + sync ───────────────────────────
  scan_audit_panel: 'Auditoría de copias de seguridad',
  scan_audit_intro:
    'Qué apps instaladas están cubiertas por la copia de seguridad de Android y cuáles se excluyeron por completo. Se lee en vivo del sistema — sin root.',
  scan_run_audit: 'Ejecutar auditoría de copias',
  scan_auditing: 'Auditando…',
  scan_audit_failed: 'La auditoría de copias falló en este dispositivo.',
  scan_participating: 'Participan en la copia de seguridad',
  scan_not_covered: 'Sin cobertura alguna',
  scan_user_apps: 'Apps de terceros instaladas',
  scan_opted_out: 'Excluidas de la copia: {labels}',
  scan_opted_more: ' +{n} más',
  scan_sync_intro: 'Sincroniza esta auditoría con tu número de cuenta para verla en rootmyandroid.com/audit.',
  scan_account_ph: '1234 5678 9012 3456',
  scan_sync: 'Sincronizar auditoría con la cuenta',
  scan_syncing: 'Sincronizando…',
  scan_enter_account: 'Escribe el número de cuenta de 16 dígitos.',
  scan_synced: 'Sincronizada. La auditoría está en tu cuenta — mírala en rootmyandroid.com/audit.',
  scan_sync_404: 'Cuenta no encontrada. Revisa el número e inténtalo de nuevo.',
  scan_sync_400: 'Eso no parece un número de cuenta válido de 16 dígitos.',
  scan_sync_generic: 'No se pudo sincronizar la auditoría. Inténtalo de nuevo.',
  scan_sync_network: 'Error de red. ¿El dispositivo está en línea?',

  // ── AccountScreens: PlanSheet + the plan rows ─────────────────────
  plan_price_term: '{price} / {period}',
  plan_a11y_details: 'Detalles de {label}',
  plan_sheet_no_renew: 'Sin renovación automática — acumula recargas cuando quieras.',
  plan_sheet_buy: 'Para comprar: visita https://rootmyandroid.com/account',
  plan_sheet_close: 'Cerrar',
  plan_sheet_a11y_dismiss: 'Descartar los detalles del plan',
  plan_sheet_a11y_close: 'Cerrar los detalles del plan',

  // ── AccountScreens: AccountPanels ─────────────────────────────────
  acc_intro: 'Un número de cuenta de 16 dígitos — sin correo, sin contraseña, sin datos personales.',
  acc_your_panel: 'Tu cuenta',
  acc_number: 'Número de cuenta',
  acc_entry_ph_saved: 'Escribe otro número de 16 dígitos',
  acc_entry_ph: '1234 5678 9012 3456',
  acc_switch_btn: 'Cambiar a esta cuenta',
  acc_use_btn: 'Usar esta cuenta',
  acc_switch_open: 'Cambiar de cuenta',
  acc_note_saved: 'Este número es la única credencial — no se puede recuperar. Permanece en este dispositivo.',
  acc_note_none: 'Todavía no hay cuenta conectada. Pega arriba un número de 16 dígitos existente o crea uno abajo.',
  acc_created: 'Cuenta creada. Anota el número — no se puede recuperar.',
  acc_create_failed: 'No se pudo crear la cuenta. Inténtalo de nuevo.',
  acc_network: 'Error de red. ¿El dispositivo está en línea?',
  acc_invalid_16: 'Eso no parece un número de cuenta válido de 16 dígitos.',
  acc_connected: 'Cuenta conectada.',
  acc_guru_panel: 'Energía GURU',
  acc_guru_balance: 'Mi GURU',
  acc_guru_units: '{balance} GURU',
  acc_guru_value: 'Valor en USD',
  acc_guru_spent_label: 'Gastado en',
  acc_guru_spent: 'Turnos de agentes de IA — Sage y The Elder\n1.00 GURU = $1.00 USD',
  acc_guru_note: 'Sin renovación automática ni cargos automáticos — recarga cuando quieras en https://rootmyandroid.com/guru',
  acc_plan_panel: 'Tiempo de plan',
  acc_current_plan: 'Plan actual',
  acc_time_remaining: 'Tiempo restante',
  acc_active_plans: 'Planes activos',
  acc_none_yet: 'Ninguno todavía',
  acc_plan_time_note: 'Tiempo prepagado — acumula recargas cuando quieras, nunca se renueva solo.',
  acc_plans_panel: 'Planes',
  acc_pricing_note: 'Compara planes y funciones:\nhttps://rootmyandroid.com/pricing',
  acc_create_new: 'Crear cuenta nueva',
  acc_creating: 'Creando…',
  acc_topup_note:
    'Recarga en la web: visita https://rootmyandroid.com/account — los planes son mejoras con plazo limitado, añade tiempo cuando quieras, sin renovación automática y sin tarjeta guardada. Tu número de cuenta es la única credencial. Guárdalo bien — no se puede recuperar.',

  // ── AccountScreens: Diagnostics ────────────────────────────────────
  diag_panel: 'Diagnóstico',
  diag_crash: 'Informes de errores',
  diag_usage: 'Estadísticas de uso',
  diag_on: 'Activado',
  diag_off: 'Desactivado',
  diag_a11y_crash: 'Alternar los informes de errores anónimos',
  diag_a11y_usage: 'Alternar las estadísticas de uso anónimas',
  diag_note_a:
    'Ambas son anónimas, están desactivadas por defecto y nunca incluyen números de cuenta ni identificadores del dispositivo. Consulta la ',
  diag_privacy_link: 'política de privacidad',
  diag_note_b: ' para saber qué se recopila y por cuánto tiempo se guarda.',

  // ── AccountScreens: account-switch / create-new ConfirmSheets ──────
  acc_switch_title: '¿Cambiar de cuenta?',
  acc_switch_msg:
    'Esto cambia este dispositivo de {from} al número nuevo. Tu cuenta actual NO se borra — sus planes, saldo GURU y dispositivos quedan en nuestros servidores, y puedes volver a ella cuando quieras escribiendo su número aquí de nuevo.',
  acc_switch_confirm: 'Cambiar de cuenta',
  acc_replace_title: '¿Reemplazar esta cuenta?',
  acc_replace_msg_saved:
    'Crear una cuenta nueva reemplaza el número guardado en este dispositivo. Tu cuenta actual {tail} — con sus planes, saldo GURU y dispositivos — NO se borra, pero este dispositivo ya no podrá alcanzarla a menos que anotes el número primero.',
  acc_replace_msg_fresh:
    'Se creará un número de cuenta nuevo de 16 dígitos y se guardará en este dispositivo. Anótalo — no se puede recuperar.',
  acc_replace_confirm: 'Crear cuenta nueva',

  // ── AccountScreens: BackupsPanels ──────────────────────────────────
  backups_intro:
    'Cifradas en este dispositivo con una clave que solo tú tienes. No podemos leerlas ni recuperarlas. Código abierto bajo la licencia MIT — cualquiera puede revisar el cifrado en github.com/nyusternie/rootmyandroid.',
  backups_storage_panel: 'Almacenamiento del dispositivo',
  backups_used: 'Usado',
  backups_free: 'Libre',
  backups_total: 'Total',
  backups_panel: 'Copias de seguridad ({n})',
  backups_account_storage: 'Almacenamiento de la cuenta',
  backups_used_of: '{used} de {limit}',
  backups_empty:
    'Todavía no hay copias. Toca “Nueva copia de seguridad” para cifrar la instantánea de auditoría de este dispositivo y guardarla en tu cuenta.',
  backups_this_device: 'Este dispositivo',
  backups_meta_size: '{size} · cifrada',
  backups_meta_date: ' · {date}',
  backups_meta_expiry: ' · caduca en {h} h — consérvala para siempre con Guardian PRO',
  backups_limit: 'Límite de almacenamiento alcanzado para esta cuenta.',
  backups_upload_failed: 'Falló la subida de la copia.',
  backups_failed: 'La copia falló en este dispositivo.',
  backups_stored: 'Copia guardada — cifrada en este dispositivo antes de subirla.',
  backups_need_account: 'Primero crea o escribe un número de cuenta (Cuenta → Crear cuenta nueva).',
  backups_new: 'Nueva copia de seguridad',
  backups_encrypting: 'Cifrando…',

  // ── AccountScreens: InvitePanel ───────────────────────────────────
  invite_panel: 'Invita a un amigo',
  invite_code: 'Tu código de invitación',
  invite_earned: 'Recompensas ganadas',
  invite_earned_units: '{earned} GURU',
  invite_note:
    'Cuando un amigo vincula tu código, las recompensas de referidos se acreditan a ambos a medida que se completen sus hitos (primer análisis, mejoras de plan).',
  invite_share: 'Compartir enlace de invitación',
  invite_share_msg: 'Mi código de invitación de Root My Android: {code} — {link}',

  // ── AccountScreens: DevicesPanels ──────────────────────────────────
  devices_intro:
    'Dispositivos vinculados en este teléfono. Un código de vinculación se escanea con la cámara y se guarda en el dispositivo — no se sube nada.',
  devices_panel: 'Dispositivos vinculados ({n})',
  devices_empty:
    'Todavía no hay dispositivos vinculados. Toca “Vincular un dispositivo nuevo” y escanea el código que muestra el dispositivo o el cliente web.',
  devices_paired_at: 'vinculado el {date}',
  devices_remove: 'Quitar',
  devices_pair_new: 'Vincular un dispositivo nuevo',
  devices_note: 'La vinculación guarda el código escaneado solo en esta app.\nQuita un dispositivo para olvidarlo.',

  // ── Shared generic (wave-2 screens) ────────────────────────────────
  common_working: 'Trabajando…',
  common_done: 'Listo',
  common_unknown: 'desconocido',

  // ── Device hub (DeviceHubScreen) ──────────────────────────────────
  hub_title: 'Dispositivo',
  hub_intro:
    'Todo sobre las apps, el almacenamiento y el control de este teléfono — datos de solo lectura y herramientas con root donde existen.',
  hub_badge_apps: '{n} apps',
  hub_badge_root: 'root vía rootzd',
  hub_badge_no_rootzd: 'sin rootzd',
  hub_badge_vpn: 'Firewall VPN activo',
  hub_badge_free: '{size} libres',
  hub_badge_battery: 'batería {n}%',
  hub_lanes_title: 'Carriles de relay',
  hub_lanes_app_account: 'Tu cuenta de la app',
  hub_lanes_not_set: 'sin configurar',
  hub_lanes_rootzd: 'identidad de rootzd',
  hub_lanes_married_to: 'casada con {acct}',
  hub_lanes_not_paired: 'sin vincular a ninguna cuenta',
  hub_lanes_device: 'dispositivo rootzd',
  hub_lanes_mismatch:
    'rootzd está casado con una cuenta distinta a la de tu app — su carril de relay queda caído hasta que la cambies.',
  hub_switch_invalid: 'el número de cuenta debe tener exactamente 16 dígitos',
  hub_switch_failed: 'falló el cambio',
  hub_switch_placeholder: 'Número de cuenta nuevo de 16 dígitos',
  hub_switch_button: 'Cambiar la cuenta de rootzd',
  hub_panel_apps: 'Apps',
  hub_panel_storage: 'Almacenamiento',
  hub_panel_device: 'Dispositivo',
  hub_apps_name: 'Gestor de apps',
  hub_apps_desc_ready:
    'Todos los paquetes instalados — {user} de usuario, {system} del sistema — con tamaños, permisos, control de red y control de paquetes.',
  hub_apps_desc:
    'Todos los paquetes instalados, de solo lectura, con tamaños, permisos, control de red y control de paquetes.',
  hub_comps_name: 'Componentes',
  hub_comps_desc:
    'Actividades, servicios, receptores y proveedores por app, con su estado de activación — activar o desactivar en el nivel root.',
  hub_fw_name: 'Firewall y control de paquetes',
  hub_fw_desc:
    'Mira qué está bloqueado de la red ahora mismo, en el nivel root o en el nivel VPN local.',
  hub_trackers_name: 'Análisis de rastreadores',
  hub_trackers_desc:
    'Encuentra los SDK de análisis y publicidad incrustados en tus apps instaladas (base de datos de Exodus Privacy).',
  hub_cleanup_name: 'Limpieza de disco',
  hub_cleanup_desc: 'Caché recuperable por app — se limpia solo la caché, nunca los datos de la app.',
  hub_corpses_name: 'CorpseFinder',
  hub_corpses_desc: 'Datos residuales de apps desinstaladas, con su tamaño. Solo lectura.',
  hub_privacy_name: 'Bloqueo de privacidad',
  hub_privacy_desc:
    'Radios y sensores apagados al bloquear la pantalla, de vuelta al desbloquear — más interruptores manuales de privacidad de cámara y micrófono.',
  hub_rootrom_name: 'Root y ROM',
  hub_rootrom_desc: 'Datos de root y ROM, guías, salud del dispositivo y el instalador de Rootz.',
  hub_scan_name: 'Auditor de integridad',
  hub_scan_desc: 'Estado del bootloader, presencia de root y la calificación de integridad derivada.',
  hub_switch_sheet_title: '¿Cambiar rootzd a otra cuenta?',
  hub_switch_sheet_married:
    'El daemon se vuelve a casar de {from} a {to}: primero se vincula (nada cambia a menos que la cuenta nueva lo acepte), archiva la identidad anterior y reinicia su carril de relay. El cambio queda en el registro de auditoría.',
  hub_switch_sheet_fresh:
    'El daemon crea una identidad NUEVA de dispositivo para el número de arriba: primero se vincula (nada cambia a menos que la cuenta nueva lo acepte), archiva la identidad anterior y reinicia su carril de relay. El cambio queda en el registro de auditoría.',
  hub_switch_to_fallback: 'el número de arriba',
  hub_switch_sheet_confirm: 'Cambiar',

  // ── Root & ROM (RootRomScreen) ────────────────────────────────────
  rootrom_title: 'Root y ROM',
  rootrom_intro: 'Funciones avanzadas. Las herramientas PRO requieren tiempo de crédito en tu cuenta.',
  rootrom_scan_name: 'Auditor de integridad',
  rootrom_scan_desc: 'Audita el estado del bootloader, la presencia de root y la calificación de integridad derivada.',
  rootrom_rooting_name: 'Guía de rooteo',
  rootrom_rooting_desc: 'Qué hace el root y qué te cuesta.',
  rootrom_boot_name: 'Guía del bootloader',
  rootrom_boot_desc: 'Cómo leer el estado del bootloader de tu dispositivo.',
  rootrom_logcat_name: 'Guía de logcat',
  rootrom_logcat_desc: 'Qué es logcat y cuándo leerlo.',
  rootrom_health_panel: 'Salud del dispositivo',
  rootrom_health_name: 'Monitor de salud',
  rootrom_health_ready: 'Batería {pct}% · {temp}°C · {state}',
  rootrom_health_no_temp: 'Batería {pct}% · {state}',
  rootrom_health_reading: 'Leyendo el estado de la batería…',
  rootrom_storage_name: 'Gestor de almacenamiento',
  rootrom_storage_ready: '{used} usados de {total} en este dispositivo.',
  rootrom_storage_reading: 'Leyendo el almacenamiento del dispositivo…',
  rootrom_rootz_panel: 'Rootz',
  rootrom_rootz_installed_name: 'Rootz instalado',
  rootrom_rootz_install_name: 'Instalar Rootz',
  rootrom_rootz_installed_desc: 'La versión {version} está instalada en este teléfono.',
  rootrom_rootz_unknown: 'desconocida',
  rootrom_rootz_install_desc: 'Descarga e instala la app de relay de Rootz (APK firmado aparte).',
  rootrom_rootz_downloading: 'Descargando el APK de Rootz…',
  rootrom_rootz_allow:
    'Permite “Instalar apps desconocidas” para Root My Android cuando el sistema lo pida, y toca de nuevo.',
  rootrom_rootz_open_name: 'Abrir Rootz',
  rootrom_rootz_open_desc: 'Abre la app del daemon de relay en este teléfono.',

  // ── CorpseFinder (CorpseFinderScreen) ─────────────────────────────
  corpses_title: 'CorpseFinder',
  corpses_intro: 'Directorios que dejaron apps que ya desinstalaste — con tamaño, de solo lectura.',
  corpses_retry: 'Reintentar el análisis de residuos con root (rootzd)',
  corpses_panel: 'CorpseFinder',
  corpses_row: 'Residuos, apps desinstaladas',
  corpses_scope_data: 'datos de la app',
  corpses_scope_de: 'datos cifrados a nivel de dispositivo',
  corpses_scope_app: 'staging de APKs',
  corpses_scope_extdata: 'datos externos',
  corpses_scope_obb: 'expansiones OBB',
  corpses_none: 'No hay residuos — este teléfono está limpio.',
  corpses_note:
    'Directorios que dejaron apps que ya no están instaladas (datos de la app, datos cifrados a nivel de dispositivo, staging de APKs, externos). Por ahora es un informe de solo lectura — aquí nunca se borra nada.',
  corpses_need_root:
    'Encontrar los datos residuales de apps desinstaladas necesita root con el módulo rootzd instalado. Sin root, una app no puede ver el almacenamiento privado de otras apps ni los directorios de staging.',

  // ── Disk cleanup (CleanupScreen) ───────────────────────────────────
  cleanup_title: 'Limpieza de disco',
  cleanup_intro:
    'Caché recuperable en este teléfono — limpieza por app con la operación de rootzd (root), solo la caché.',
  cleanup_retry: 'Reintentar la carga del estado de caché con root (rootzd)',
  cleanup_panel: 'Limpieza de disco',
  cleanup_row_all: 'Caché, todas las apps',
  cleanup_clearing: 'Limpiando…',
  cleanup_note:
    'Solo se borra el contenido de los directorios de caché y code-cache de una app — los datos, ajustes, cuentas y archivos de la app nunca se tocan (nunca `pm clear`). La app reconstruye su caché al ejecutarse. Toca cualquier fila para limpiar la caché de esa app.',
  cleanup_need_root:
    'La limpieza de caché por app necesita root con el módulo rootzd instalado. Sin root, una app no puede limpiar la caché de otra app; la ruta del propio Android es Información de la app → Almacenamiento → Borrar caché.',
  cleanup_confirm_title: '¿Limpiar la caché de {label}?',
  cleanup_confirm_msg:
    'Libera {size} borrando solo el contenido de los directorios de caché y code-cache de la app. Los datos, ajustes, cuentas y archivos nunca se tocan — la línea entre caché y datos la impone la propia operación de rootzd, y la app reconstruye su caché al ejecutarse.',
  cleanup_confirm_label: 'Limpiar caché',
  cleanup_freed: 'Liberados {size} de {label}.',
  cleanup_failed: 'Falló la limpieza de caché de {label} — ¿está concedido el root?',
  cleanup_a11y: 'Limpiar la caché de {label}',

  // ── Tracker scan (TrackersScreen) ─────────────────────────────────
  trackers_title: 'Análisis de rastreadores',
  trackers_intro:
    'Encuentra los SDK de análisis y publicidad incrustados en tus apps instaladas, cotejados con la base de datos pública de Exodus Privacy. El análisis se ejecuta en el dispositivo — no se sube nada.',
  trackers_db_panel: 'Base de datos de rastreadores',
  trackers_db_signatures: 'Firmas',
  trackers_db_source: 'Fuente',
  trackers_db_source_default: 'Exodus Privacy',
  trackers_db_license: 'Licencia',
  trackers_db_version: 'Versión',
  trackers_db_status: 'Estado',
  trackers_status_loading: 'Cargando…',
  trackers_status_failed: 'No se pudo cargar — revisa tu conexión',
  trackers_status_not_loaded: 'Sin cargar',
  trackers_retry: 'Reintentar',
  trackers_scan_panel: 'Análisis',
  trackers_scan_btn: 'Escanear apps de usuario',
  trackers_scanning: 'Analizando…',
  trackers_scan_note: 'Analiza el código de cada app de usuario instalada (no las del sistema).',
  trackers_scan_note_busy: 'Leyendo el código de todas las apps de usuario instaladas — puede tardar un minuto.',
  trackers_scanned: 'Apps analizadas',
  trackers_with: 'Con rastreadores',
  trackers_clean: 'Limpias',
  trackers_unreadable: 'No se pudieron leer',
  trackers_none_found: 'No se encontraron firmas de rastreadores conocidas en ninguna app analizada.',
  trackers_found_one: 'Rastreadores encontrados (1 app)',
  trackers_found_panel: 'Rastreadores encontrados ({n} apps)',
  trackers_this_app: ' (esta app)',
  trackers_count_one: '{n} rastreador',
  trackers_count: '{n} rastreadores',
  trackers_footer: 'Base de datos de rastreadores: Exodus Privacy (AGPL-3.0) · exodus-privacy.eu.org',

  // ── Firewall (FirewallScreen) ─────────────────────────────────────
  firewall_title: 'Firewall',
  firewall_intro:
    'Control de red por app — root (rootzd) o el nivel VPN local sin root, según lo que tenga este teléfono.',
  firewall_status_panel: 'Estado',
  firewall_tier: 'Nivel',
  firewall_tier_root: 'root — rootzd (sobrevive a reinicios)',
  firewall_tier_vpn: 'VPN local (sin root)',
  firewall_tier_vpn_off: 'VPN local (sin aplicar)',
  firewall_active_network: 'Red activa',
  firewall_net_wifi: 'Wi-Fi',
  firewall_net_cell: 'Datos móviles',
  firewall_net_other: 'Otra / ninguna',
  firewall_blocked_now: 'Bloqueado ahora mismo',
  firewall_blocked_one: '1 app',
  firewall_blocked_count: '{n} apps',
  firewall_root_note:
    'Un REJECT por uid en IPv4 e IPv6, escrito por la operación específica de rootzd — nunca una línea iptables en crudo. Los bloqueos aplican por ID de usuario de Linux: las apps que comparten UID comparten un mismo veredicto.',
  firewall_vpn_note:
    'Sin root con rootzd — el nivel sin root ejecuta una VPN local en este teléfono (el tráfico de las apps bloqueadas se enruta al túnel de esta app y ahí se descarta). Android muestra una llave de VPN mientras el bloqueo está activo.',
  firewall_vpn_active_one: 'Carril VPN activo: {blocked} bloqueadas, {packets} paquete descartado.',
  firewall_vpn_active: 'Carril VPN activo: {blocked} bloqueadas, {packets} paquetes descartados.',
  firewall_vpn_armed:
    'La lista de bloqueo está armada pero la VPN no está aplicando — concede el permiso de VPN en el diálogo del sistema y vuelve a bloquear una app desde su hoja en el Gestor de apps.',
  firewall_scoped_note:
    'Las reglas con ámbito siguen al teléfono entre redes — la VPN queda armada en reposo mientras la red activa no tenga ninguna regla con ámbito que aplicar.',
  firewall_lockdown_note:
    'Si en los ajustes de VPN de Android aparece “Bloquear conexiones sin VPN” (bloqueo total) para esta app, desactívalo: esta VPN enruta solo las apps bloqueadas por el túnel, y el bloqueo total cortaría todas las apps permitidas.',
  firewall_retry: 'Reintentar la carga del estado del firewall con root (rootzd)',
  firewall_blocked_panel: 'Apps bloqueadas ({n})',
  firewall_blocked_empty:
    'Nada está bloqueado. Abre la hoja de una app en el Gestor de apps y usa el panel de Red para bloquearla.',
  firewall_scope_any: 'todas las redes',
  firewall_scope_wifi: 'solo Wi-Fi',
  firewall_scope_cell: 'solo datos móviles',
  firewall_unblock: 'Desbloquear',
  firewall_a11y_remove: 'Quitar el bloqueo de red de {label}',

  // ── Components (ComponentsScreen) ────────────────────────────────
  comp_title: 'Componentes',
  comp_intro:
    'Cada actividad, servicio, receptor y provider de cualquier app instalada, con su estado de activación. Navegar es gratis; alternar requiere el nivel root.',
  comp_search: 'Buscar apps…',
  comp_refresh: 'Actualizar',
  comp_refresh_a11y: 'Actualizar la lista de apps',
  comp_reading_apps: 'Leyendo las apps instaladas…',
  comp_no_match: 'Ninguna app coincide.',
  comp_apps_a11y: 'Componentes de {label}',
  comp_back_hub: 'Panel del dispositivo',
  comp_back_all: 'Todas las apps',
  comp_kind_activities: 'Actividades',
  comp_kind_services: 'Servicios',
  comp_kind_receivers: 'Receptores',
  comp_kind_providers: 'Proveedores',
  comp_need_root:
    'Alternar componentes necesita root con el módulo rootzd instalado — navegar funciona sin él.',
  comp_reason_enable:
    'pm enable mediante la operación de rootzd — la ruta de recuperación, nunca rechazada. El componente vuelve a funcionar.',
  comp_reason_disable:
    'pm disable mediante la operación de rootzd — el componente deja de funcionar hasta que se reactive.',
  comp_failed: 'rootzd falló: {error}',
  comp_reading: 'Leyendo componentes…',
  comp_unreadable: 'No se pudieron leer los componentes de esta app.',
  comp_kind_a11y: 'Componente {name}, {state}',
  comp_sheet_disable: '¿Desactivar este componente?',
  comp_sheet_enable: '¿Reactivar este componente?',
  comp_sheet_disable_btn: 'Desactivar',
  comp_sheet_enable_btn: 'Reactivar',

  // ── Privacy Lockdown (PrivacyLockdownScreen) ──────────────────────
  privacy_title: 'Bloqueo de privacidad',
  privacy_intro:
    'Apaga radios y sensores al bloquear la pantalla y enciéndelos al desbloquear — y cambia cualquiera de ellos tú mismo, cuando quieras.',
  privacy_panel_now: 'Ahora mismo',
  privacy_reading: 'Leyendo estados…',
  privacy_saver_charging_note:
    'El ahorro de batería solo se activa con batería — mientras cargas, el interruptor no puede activarse (medido en esta versión de Android).',
  privacy_panel_manual: 'Interruptores manuales',
  privacy_manual_note:
    'Las escrituras locales necesitan rootzd (nivel root). Sin root, los mismos interruptores van por el carril de relay — cada uno aprobado por ti en este teléfono.',
  privacy_manual_standing: 'Interruptor manual permanente — nunca parte de la automatización de bloqueo.',
  privacy_toggle_a11y: 'Alternar {label}',
  privacy_panel_automation: 'Automatización de bloqueo',
  privacy_automation_note:
    'Al bloquear la pantalla, cada interruptor seleccionado se apaga (el ahorro de batería se enciende); al desbloquear vuelven a encenderse (el ahorro se apaga). La privacidad de cámara y micrófono queda excluida — no puede cambiar con la pantalla bloqueada en esta versión de Android (medido).',
  privacy_automation_a11y: 'Automatización {label}',
  privacy_at_lock: '✓ al bloquear',
  privacy_off: 'apagado',
  privacy_on: 'encendido',
  privacy_override_confirmed: 'Anulación directa confirmada.',
  privacy_save_a11y: 'Guardar el perfil de automatización',
  privacy_save: 'Guardar el perfil de automatización',
  privacy_saved: 'Perfil de automatización guardado',
  privacy_saved_override: 'Perfil de automatización guardado con la anulación de corte de relay',
  privacy_save_failed: 'No se pudo guardar: {error}',
  privacy_notice: '{label} {state}',
  privacy_write_failed: 'No se pudo escribir {label}: {error}',
  privacy_last_run: 'Última ejecución: {mode} — {applied}{failed}',
  privacy_mode_locked: 'bloqueo',
  privacy_mode_unlocked: 'desbloqueo',
  privacy_nothing: 'nada que aplicar',
  privacy_failed_suffix: ' (fallaron: {list})',
  privacy_confirm_title: '{label} {state}',
  privacy_confirm_msg: '{desc} ¿Continuar?',
  privacy_confirm_label: 'Dejar {state}',
  privacy_cut_title: 'Anulación del corte de relay',
  privacy_cut_msg: '{warning} ¿Guardar este perfil de todos modos?',
  privacy_cut_confirm: 'Anular y guardar',

  // ── Files (FilesScreen) ──────────────────────────────────────────
  files_title: 'Archivos',
  files_intro:
    'Explora este teléfono — nivel root con todos los datos de archivo, o el árbol de almacenamiento que concedas. Solo lectura: nunca se edita ni se borra nada.',
  files_lane_root_a11y: 'Explorar con root',
  files_lane_saf_a11y: 'Explorar tu almacenamiento',
  files_lane_root_label: 'Sistema (root)',
  files_lane_root_off: 'Sistema — necesita rootzd',
  files_lane_saf_label: 'Tu almacenamiento (sin root)',
  files_root_needed:
    'El nivel root necesita root con el módulo rootzd instalado. Sin root, una app no puede leer las rutas del sistema ni el almacenamiento privado de otras apps — usa el carril de almacenamiento.',
  files_saf_pick_intro:
    'Elige el almacenamiento que explorar — Android abre su propio selector y recuerda tu elección. Solo ese árbol queda visible; revócalo cuando quieras en los ajustes del sistema.',
  files_saf_choose: 'Elegir carpeta',
  files_saf_picking: 'Abriendo el selector…',
  files_saf_choose_a11y: 'Elegir carpeta en el selector del sistema',
  files_saf_browsing:
    'Explorando el árbol que concediste en el selector del sistema. Revócalo o cámbialo en Ajustes de Android → Apps → Root My Android.',
  files_go_to: 'Ir a {label}',
  files_up: '↑ Subir',
  files_up_a11y: 'Ir a la carpeta superior',
  files_list_error: '{error} Toca para reintentar.',
  files_retry_a11y: 'Reintentar el listado',
  files_list_failed: 'Falló el listado — no se pudo leer la ruta.',
  files_list_failed_short: 'Falló el listado.',
  files_reading_path: 'Leyendo {path}…',
  files_nothing: 'Nada cargado todavía.',
  files_empty: 'Esta carpeta está vacía.',
  files_open_folder_a11y: 'Abrir la carpeta {name}',
  files_details_a11y: 'Detalles de {name}',
  files_unknown_target: 'destino desconocido',
  files_footer:
    'Explorador de solo lectura: mirar e inspeccionar, nunca modificar. Las vistas previas leen los primeros 256 KiB de un archivo. Nada de aquí se retransmite a otro dispositivo ni se edita.',
  files_panel_file: 'Archivo',
  files_path: 'Ruta',
  files_type: 'Tipo',
  files_size: 'Tamaño',
  files_modified: 'Modificado',
  files_mode: 'Modo',
  files_owner: 'Propietario',
  files_type_folder: 'carpeta',
  files_type_file: 'archivo',
  files_type_symlink: 'enlace simbólico → {target}',
  files_preview_a11y: 'Previsualizar {name} como texto',
  files_preview_btn: 'Previsualizar texto (primeros 256 KiB)',
  files_reading: 'Leyendo…',
  files_large_note:
    'Este archivo pesa {size} — solo se leen los primeros 256 KiB, y las vistas previas grandes pueden tardar un momento.',
  files_preview_meta:
    'Decodificado como UTF-8 en este dispositivo; las secuencias inválidas se muestran como �. Los bytes nunca salen del teléfono.',
  files_binary: 'Archivo binario — sin vista previa de texto (se encontró un byte NUL en los primeros 512 bytes).',
  files_preview_failed: 'No se pudo leer la vista previa en este dispositivo.',
  files_symlink_note:
    'Los enlaces simbólicos se listan pero nunca se siguen ni se leen en v1 — el destino mostrado arriba es a donde apuntan.',

  // ── App Manager (AppManagerScreen) ───────────────────────────────
  am_title: 'Gestor de apps',
  am_intro: 'Cada app instalada en este teléfono, de solo lectura.',
  am_sizes_ok: 'Los tamaños de datos de las apps se leen una vez vía rootzd (root).',
  am_sizes_need_root: 'Los tamaños de datos por app necesitan root con el módulo rootzd instalado.',
  am_badge_installed: '{n} instaladas',
  am_badge_user: '{n} de usuario',
  am_badge_system: '{n} del sistema',
  am_badge_updated: '{n} del sistema actualizadas',
  am_retry: 'Reintentar la carga de tamaños y estado del firewall con root (rootzd)',
  am_search: 'Buscar apps…',
  am_list_failed: 'No se pudieron leer las apps instaladas en este dispositivo.',
  am_reading: 'Leyendo las apps instaladas…',
  am_details_a11y: 'Detalles de {label}',
  am_blocked: 'bloqueada',
  am_no_match: 'Ninguna app coincide con “{query}”.',
  am_reading_details: 'Leyendo los detalles de la app…',
  am_panel_package: 'Paquete',
  am_row_package: 'Paquete',
  am_row_version: 'Versión',
  am_row_installed: 'Instalada',
  am_row_updated: 'Actualizada',
  am_row_installer: 'Instalador',
  am_installer_unknown: 'instalación manual / desconocido',
  am_row_target_sdk: 'SDK objetivo',
  am_row_flags: 'Marcas',
  am_flag_updated_system: 'del sistema actualizada',
  am_flag_system: 'del sistema',
  am_flag_user: 'de usuario',
  am_flag_disabled: 'desactivada',
  am_flag_this_app: 'esta app',
  am_panel_sizes: 'Tamaños',
  am_row_apk: 'APK',
  am_row_data: 'Datos de la app',
  am_row_cache: 'Caché',
  am_row_code_cache: 'Caché de código',
  am_unknown_no_root: 'desconocido (sin root)',
  am_none: 'ninguno',
  am_clear_cache_frees: 'Limpiar caché (libera {size})',
  am_cache_note:
    'Borra solo el contenido de los directorios de caché y code-cache de esta app (operación de rootzd) — los datos, ajustes, cuentas y archivos nunca se tocan. La app reconstruye su caché al ejecutarse.',
  am_sizes_need_root_note:
    'Los tamaños de datos, caché y code-cache se leen mediante el módulo rootzd (root). Sin root, una app no puede ver el almacenamiento privado de otra — el sistema no ofrece ninguna API para ello, así que estos campos quedan como desconocidos en lugar de estimarse. La ruta propia de Android para limpiar caché sin root: Información de la app → Almacenamiento → Borrar caché.',
  am_panel_network: 'Red',
  am_row_blocked: 'Bloqueada ({scope})',
  am_yes_blocked: 'sí (IPv4 + IPv6)',
  am_no: 'no',
  am_family_note:
    'La familia de apps de Root My Android nunca se puede bloquear — bloquearla cortaría las rutas de API, copias y relay de la propia app (invariante de autobloqueo; impuesta en todos los niveles, no solo oculta aquí).',
  am_scope_all_word: 'todas las redes',
  am_all_access: 'todo el acceso a la red',
  am_scope_a11y: 'Ámbito de red {scope}',
  am_scope_all_short: 'Todo',
  am_remove_block_a11y: 'Quitar el bloqueo de red {scope} de {label}',
  am_block_a11y: 'Bloquear {scope} para {label}',
  am_remove_block: 'Quitar el bloqueo de red',
  am_remove_block_scoped: 'Quitar el bloqueo de solo {net}',
  am_block_all: 'Bloquear todo el acceso a la red',
  am_block_scoped: 'Bloquear solo en {net}',
  am_fw_root_note:
    'Ejecuta la operación de firewall de rootzd (root): un REJECT por uid en IPv4 e IPv6. El bloqueo sobrevive a reinicios.',
  am_fw_vpn_note:
    'Ejecuta una VPN local en este teléfono (sin root): el tráfico de las apps bloqueadas se enruta al túnel de esta app y ahí se descarta. Android muestra una llave de VPN mientras el bloqueo está activo; el primer bloqueo pide el permiso de VPN en un diálogo del sistema.',
  am_uid_note: 'Los bloqueos aplican por ID de usuario de Linux — las apps que comparten UID comparten un mismo veredicto.',
  am_vpn_armed:
    'La lista de bloqueo está armada pero la VPN no está aplicando — concede el permiso de VPN en el diálogo del sistema y vuelve a tocar Bloquear.',
  am_scoped_follow:
    'Las reglas con ámbito de Wi-Fi o datos móviles siguen al teléfono entre redes (activa ahora: {net}); la VPN queda armada en reposo cuando la red activa no tiene ninguna regla con ámbito que aplicar.',
  am_net_other: 'otra',
  am_panel_perms: 'Permisos declarados ({n})',
  am_no_perms: 'Sin permisos declarados.',
  am_perms_note:
    'Solo los declarados en el manifest — si una app recibió realmente un permiso no lo puede leer otra app.',
  am_open_app_info: 'Abrir Información de la app del sistema',
  am_reenable: 'Reactivar esta app',
  am_reenable_a11y: 'Reactivar {label}',
  am_reenable_note: 'pm enable mediante la operación de rootzd — la ruta de recuperación nunca se rechaza.',
  am_disable: 'Desactivar esta app…',
  am_disable_a11y: 'Desactivar {label}',
  am_disable_note:
    'pm disable-user mediante la operación de rootzd, con tu toque aquí como confirmación. La familia de Root My Android, el launcher actual y los componentes núcleo del sistema nunca se pueden desactivar.',
  am_never_family: 'La familia de apps de Root My Android nunca se puede desactivar.',
  am_never_core: 'Los componentes núcleo del sistema (framework, System UI, telefonía) nunca se pueden desactivar.',
  am_never_launcher: 'El launcher predeterminado actual nunca se puede desactivar.',
  am_pkg_control_need_root: 'El control de paquetes (desactivar/reactivar) necesita root con el módulo rootzd instalado.',
  am_force_stop: 'Forzar detención',
  am_force_stop_a11y: 'Forzar la detención de {label}',
  am_force_stop_note:
    'am force-stop mediante la operación de rootzd — mata la app ahora (su estado sin guardar se pierde); arranca de nuevo la próxima vez que la abras. La familia de Root My Android, el launcher actual y los componentes núcleo del sistema nunca se pueden forzar a detenerse.',
  am_confirm_disable_title: '¿Desactivar {label}?',
  am_confirm_disable_msg:
    'La app desaparece del launcher y deja de funcionar. Sus funciones, notificaciones y cuentas dejan de funcionar. Puedes reactivarla desde esta pantalla en cualquier momento.',
  am_confirm_disable_label: 'Desactivar',
  am_confirm_stop_title: '¿Forzar la detención de {label}?',
  am_confirm_stop_msg:
    'La app se cierra de inmediato — cualquier estado sin guardar dentro de ella se pierde. Arranca con normalidad la próxima vez que la abras; no se toca nada en el disco.',
  am_confirm_stop_label: 'Forzar detención',
  am_uninstall: 'Desinstalar…',
  am_uninstall_a11y: 'Desinstalar {label}',
  am_uninstall_note:
    'Abre el diálogo de desinstalación del sistema — tú confirmas (o cancelas) ahí. Esta app nunca elimina un paquete por sí sola.',
  am_own_app: 'Esta es la propia app de Root My Android.',
  am_system_no_uninstall:
    'Las apps del sistema no se pueden desinstalar desde aquí; “Abrir Información de la app” muestra todas las opciones que ofrece el sistema.',
  hub_clients_name: 'Clientes de sincronización',
  hub_clients_desc:
    'Aprueba o rechaza cada cliente que quiera sincronizarse con este dispositivo — la decisión se toma aquí, en el teléfono.',
  clients_title: 'Clientes de sincronización',
  clients_intro:
    'Cada cliente que quiera sincronizarse con este dispositivo pide aquí primero. Nada se conecta sin tu aprobación en este teléfono.',
  clients_unavailable_title: 'rootzd inaccesible',
  clients_state: 'Estado',
  clients_loading: 'Leyendo la lista de clientes de rootzd…',
  clients_unavailable:
    'rootzd no respondió. ¿Está el demonio en marcha y el root activado?',
  clients_pending_title: 'Esperando tu aprobación',
  clients_pending_empty: 'Ningún cliente está esperando ahora mismo.',
  clients_known_title: 'Clientes aprobados',
  clients_known_empty: 'Todavía no hay clientes aprobados.',
  clients_name: 'Cliente',
  clients_type: 'Tipo',
  clients_id: 'Id de clave',
  clients_left: 'Tienes',
  clients_left_val: '{n}s para decidir (luego se cierra sin conectar)',
  clients_approve: 'Aprobar',
  clients_deny: 'Rechazar',
  clients_working: 'Trabajando…',
  clients_prompt_every: 'Preguntar en cada conexión',
  clients_prompt_every_desc:
    'Por defecto: solo los clientes NUEVOS preguntan — los aprobados se reconectan en silencio. Activado: cada conexión te pregunta de nuevo, incluso los aprobados.',
  clients_on: 'SÍ',
  clients_off: 'NO',
  clients_prompt_arm: 'Exigir aprobación en cada conexión',
  clients_prompt_restore: 'Restaurar por defecto (solo clientes nuevos)',
  clients_forget: 'Olvidar todos los clientes',
  clients_approve_sheet_title: '¿Aprobar este cliente?',
  clients_approve_sheet_msg:
    'Aprobar permite a este cliente sincronizar sin volver a preguntar — hasta que olvides todos los clientes. Rechazar solo cierra esta petición; puede volver a pedir tras una breve pausa.',
  clients_forget_sheet_title: '¿Olvidar todos los clientes aprobados?',
  clients_forget_sheet_msg:
    'Se borra cada cliente aprobado y se rechaza cada petición pendiente. Cada cliente tendrá que ser aprobado de nuevo en su próxima conexión.',

  // ── ConciergeScreen: la 4.ª pestaña del dock (orden del propietario
  //    2026-12-28 — el cliente de chat del panel lateral web, portado 1:1) ─
  tab_concierge: 'Conserjería',
  concierge_status_anonymous: 'No hace falta iniciar sesión',
  concierge_status_signed_in: 'Sesión iniciada — los Gurus cobran a tu cuenta',
  concierge_status_balance: 'Energía GURU ⚡ {balance}',
  concierge_status_closed_suffix: ' · cerrado',
  concierge_threads: 'Conversaciones',
  concierge_thread_new: 'Nueva conversación',
  concierge_ago_now: 'ahora mismo',
  concierge_ago_min: 'hace {n} min',
  concierge_ago_hour: 'hace {n} h',
  concierge_ago_day: 'hace {n} d',
  concierge_thread_title_fresh: 'Nueva conversación',
  concierge_thread_title_resumed: 'Conversación reanudada',
  concierge_a11y_threads: 'Cambiar de conversación',
  concierge_greeting:
    '¡Hola! Pregúntanos lo que quieras sobre rooting, tu cuenta o pagos — sin registro, sin correo. Hazel, nuestra agente gratuita, responde aquí al instante.',
  concierge_resume: 'Retomar un chat anterior',
  concierge_recovery_text: 'Pega el código que guardaste de ese chat — o el del correo de respuesta:',
  concierge_recovery_ph: 'Pega tu código',
  concierge_recovery_resume: 'Retomar chat',
  concierge_recovery_cancel: 'Cancelar',
  concierge_recovery_bad: 'Ese código no parece correcto — cópialo otra vez como un solo bloque.',
  concierge_recovery_notfound: 'No encontramos ese chat — revisa el código o empieza uno nuevo.',
  concierge_recovery_offline: 'No se pudo conectar con el servidor — inténtalo de nuevo.',
  concierge_a11y_recovery_input: 'Código para retomar',
  concierge_save_code: 'Chat guardado — reábrela en cualquier dispositivo con el código de abajo.',
  concierge_code_row: 'Reabre este chat donde sea:',
  concierge_copy_code: 'Copiar código',
  concierge_a11y_share_code: 'Copiar el código para retomar este chat',
  concierge_input_ph: 'Elige un Guru y escribe tu pregunta…',
  concierge_input_ph_free: 'Pregunta sobre el rooting de tu teléfono…',
  concierge_a11y_input: 'Tu pregunta',
  concierge_a11y_send: 'Enviar mensaje',
  concierge_ask_sage: 'Preguntar a Sage',
  concierge_ask_elder: 'Preguntar a The Elder',
  concierge_ask_hazel: 'Preguntar a Hazel',
  concierge_guru_free: 'gratis',
  concierge_guru_standard: 'estándar',
  concierge_guru_premium: 'premium',
  concierge_pick_sage_a11y: 'Elegir a Sage',
  concierge_pick_elder_a11y: 'Elegir a The Elder',
  concierge_pick_hazel_a11y: 'Elegir a Hazel',
  concierge_signin_note:
    'Los Gurus de IA responden aquí — cada turno consume tu energía GURU. Inicia sesión con tu número de cuenta y elige un Guru.',
  concierge_signin_btn: 'Iniciar sesión con tu número de cuenta',
  concierge_pick_hint: 'Elige a Sage o a The Elder para recibir tu respuesta — tu pregunta queda guardada en este chat.',
  concierge_unavailable: 'Los agentes de IA no están disponibles ahora mismo.',
  concierge_zero_note:
    'Tu energía GURU está vacía — recárgala en la web y pregunta a los Gurus aquí. Tus preguntas se guardan en este chat mientras tanto.',
  concierge_automated_note:
    'Tu plan cubre los turnos de agente — Sage los ejecuta por ti y no se cobra energía GURU.',
  concierge_went_to_team:
    'Tu pregunta quedó guardada en este chat — sin cargo. Pregunta a nuestros Resident Gurus cuando quieras respuestas al instante.',
  concierge_topup_line: 'Recarga en la web: https://rootmyandroid.com/guru',
  concierge_scan_chip: 'Ejecutar el análisis gratuito',
  concierge_root_chip: 'Ayúdame con el root',
  concierge_root_question: 'Quiero hacer root a mi teléfono — ¿por dónde empiezo?',
  concierge_harness_chip: 'Configurar mi AI Harness',
  concierge_harness_question: '¿Cómo configuro mi AI Harness con Rootz?',
  concierge_closed_note: 'Esta conversación está cerrada.',
  concierge_new_chat: 'Empezar un chat nuevo',
  concierge_rate_note: 'Ve más despacio — el mensaje no se envió. Inténtalo de nuevo en un minuto.',
  concierge_down_note:
    'El chat de soporte no está disponible ahora mismo — escríbenos a hello@rootmyandroid.com en su lugar.',
  concierge_stale_note: 'Esta sesión de chat ha caducado.',
  concierge_send_failed: 'No se pudo enviar — inténtalo de nuevo.',
  concierge_nudge_text:
    'El equipo no está mirando ahora mismo — tu mensaje está entregado y las respuestas llegan aquí. ¿Quieres recibirlas también por correo? Deja tu dirección y te enviaremos un código para confirmarla.',
  concierge_nudge_ph: 'tu@ejemplo.com',
  concierge_nudge_save: 'Guardar',
  concierge_nudge_skip: 'Ahora no',
  concierge_email_invalid: 'Introduce una dirección de correo válida.',
  concierge_nudge_rate: 'Ya se envió un código hace poco — revisa tu bandeja o inténtalo de nuevo dentro de una hora.',
  concierge_nudge_save_failed: 'No se pudo guardar — inténtalo de nuevo.',
  concierge_verify_text: 'Enviamos un código a {email} — pégalo abajo para que la respuesta del equipo también llegue a tu bandeja.',
  concierge_verify_ph: 'Código de verificación',
  concierge_verify_confirm: 'Confirmar',
  concierge_verify_invalid: 'Ese código no coincide — revisa el correo que te enviamos.',
  concierge_verify_expired: 'Esta sesión de chat ha caducado — empieza un chat nuevo para contactar al equipo.',
  concierge_verify_failed: 'No se pudo confirmar — inténtalo de nuevo.',
  concierge_email_confirmed: '{email} confirmado — la respuesta del equipo llegará a tu bandeja.',
  concierge_a11y_nudge_input: 'Dirección de correo (opcional)',
  concierge_a11y_verify_input: 'Código de verificación',
  concierge_consent_text:
    'Este mensaje tiene {chars} caracteres. Se publicará en tu hilo de soporte. No se adjunta ninguna cuenta ni correo.',
  concierge_consent_send: 'Enviar al equipo',
  concierge_err_account: 'Cuenta no encontrada — revisa el número de 16 dígitos e inténtalo de nuevo. No se hizo ningún cargo.',
  concierge_err_insufficient:
    'Energía GURU insuficiente — este turno se estima en {required} USD; tu energía es {balance} USD.',
  concierge_err_pending: 'Ya hay un turno de Guru en curso en esta conversación.',
  concierge_err_closed: 'Esta conversación está cerrada.',
  concierge_err_generic: 'No se pudo contactar al Guru — inténtalo de nuevo.',
  concierge_failed_sage: 'Sage no pudo responder ese turno.',
  concierge_failed_elder: 'The Elder no pudo responder ese turno — no se te cobró.',
  concierge_failed_hazel: 'Hazel no pudo responder esa pregunta — inténtalo de nuevo.',
  concierge_retry_sage: 'Reintentar con Sage',
  concierge_retry_elder: 'Reintentar con The Elder',
  concierge_retry_hazel: 'Reintentar con Hazel',
  concierge_receipt: 'Se cobraron {amount} USD de tu energía GURU',
  concierge_transparency: 'Sage es un Guru de IA — explica y guía; nunca ejecuta comandos en tu dispositivo.',
  concierge_thinking: '{name} está pensando…',
  concierge_thinking_slow: ' — los registros grandes pueden tardar un par de minutos',
  concierge_web_title: 'Abrir en el sitio web',
  concierge_web_body: 'Esta parte vive en nuestro sitio web — ábrela en cualquier navegador:',
  concierge_web_close: 'Cerrar',
  concierge_a11y_web_close: 'Cerrar la guía del sitio web',

  // ── GuruStatementScreen: el estado de GURU del chip del encabezado ───
  statement_title: 'Historial de GURU',
  statement_recent: 'Actividad reciente',
  statement_row_topup: 'Recarga de GURU',
  statement_row_sage: 'Turno de Sage',
  statement_row_elder: 'Turno de The Elder',
  statement_row_referral: 'Recompensa por referido',
  statement_row_voucher: 'Vale canjeado',
  statement_row_other: 'Actividad de GURU',
  statement_balance_after: 'Saldo {balance}',
  statement_cap_note: 'Se muestran tus 20 movimientos más recientes.',
  statement_empty: 'Todavía no hay actividad de GURU.',
  statement_load_failed: 'No se pudo cargar el historial. Revisa tu conexión e inténtalo de nuevo.',
  statement_retry: 'Reintentar',
  statement_a11y_close: 'Cerrar el historial de GURU',

  // ── RootDeviceScreen: el flujo de dos teléfonos, Fase A (solo
  //    lectura: conectar, identidad, estado del bootloader) ───────────
  rootdevice_title: 'Rootear otro teléfono',
  rootdevice_intro:
    'Usa este teléfono como anfitrión USB para guiar un segundo teléfono. Conéctalo con un cable USB-C DE DATOS, activa la depuración USB en él y sigue los pasos. Esta fase solo lee datos del teléfono — no se modifica nada en ninguno de los dos.',
  rootdevice_unavailable_title: 'No disponible en esta versión',
  rootdevice_unavailable_body:
    'El motor de anfitrión USB no está disponible en esta versión. Actualiza la app e inténtalo de nuevo.',
  rootdevice_connect_title: 'Conecta el segundo teléfono',
  rootdevice_connect_body:
    'Conecta el otro teléfono a este con un cable USB-C de datos y toca Conectar. Si no aparece nada, verifica que el cable transfiera datos — los cables de solo carga no sirven.',
  rootdevice_connect_button: 'Conectar',
  rootdevice_connecting_title: 'Conectando',
  rootdevice_connecting_body:
    'Mira el OTRO teléfono: muestra un aviso “Permitir depuración USB” mientras nos conectamos. Toca Permitir en ese teléfono.',
  rootdevice_working: 'Trabajando…',
  rootdevice_error_notarget:
    'No se encontró ningún teléfono Android en el cable USB. Verifica que el cable sea de datos y que la depuración USB esté activada en el otro teléfono.',
  rootdevice_error_permission:
    'No se concedió el permiso USB. Hay que aceptar el diálogo del sistema para comunicarse con el otro teléfono.',
  rootdevice_error_detached:
    'El otro teléfono se desconectó. Vuelve a conectarlo e inténtalo de nuevo.',
  rootdevice_error_auth: 'No se pudo conectar: {detail}',
  rootdevice_error_unknown: 'error desconocido',
  rootdevice_error_fastboot_notfound:
    'No se encontró ningún teléfono en modo bootloader. Asegúrate de que el otro teléfono muestre su pantalla de bootloader e inténtalo de nuevo.',
  rootdevice_error_fastboot: 'Falló la conexión con el bootloader: {detail}',
  rootdevice_identity_title: 'Identidad del teléfono',
  rootdevice_id_model: 'Modelo',
  rootdevice_id_codename: 'Nombre en clave',
  rootdevice_id_manufacturer: 'Fabricante',
  rootdevice_id_android: 'Android',
  rootdevice_id_build: 'Compilación',
  rootdevice_bootloader_button: 'Verificar estado del bootloader',
  rootdevice_reboot_sheet_title: 'Reiniciar al bootloader',
  rootdevice_reboot_sheet_body:
    'El otro teléfono se reiniciará ahora en su bootloader. Esto no cambia nada en él — el bootloader se cierra con su botón de encendido. ¿Continuar?',
  rootdevice_reboot_sheet_confirm: 'Reiniciarlo',
  rootdevice_bootwait_title: 'Esperando el bootloader',
  rootdevice_bootwait_body:
    'El otro teléfono se está reiniciando. Cuando aparezca su pantalla de bootloader, toca el botón de abajo — el teléfono aparecerá como un dispositivo USB nuevo y pedirá permiso una vez más.',
  rootdevice_bootwait_button: 'Ya muestra el bootloader',
  rootdevice_start_over: 'Empezar de nuevo',
  rootdevice_preflight_title: 'Datos del bootloader',
  rootdevice_fb_product: 'Producto',
  rootdevice_fb_unlocked: 'Desbloqueado',
  rootdevice_fb_secure: 'Estado de seguridad',
  rootdevice_fb_bootloader: 'Bootloader',
  rootdevice_fb_serial: 'Número de serie',
  rootdevice_preflight_note:
    'Estos datos son verificaciones de solo lectura del bootloader. No se envió nada al teléfono.',
  hub_rootdevice_name: 'Rootear otro teléfono',
  hub_rootdevice_desc: 'Guía un segundo teléfono desde este',
};
