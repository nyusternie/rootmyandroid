// apps/rootz/app/src/main/java/com/rootmyandroid/rootz/RelayIdentity.kt
package com.rootmyandroid.rootz

import android.content.Context
import java.io.File
import java.security.SecureRandom
import java.time.Instant

/**
 * The APK-daemon's persistent Ed25519 identity (relay-DAEMON role, owner
 * ruling 2026-11-11). Mirrors rootzd's identity.rs: the raw 32-byte seed
 * lives in an app-private file (rootzd uses <state>/device.key; the APK
 * uses filesDir/relay/device.key). Android Keystore Ed25519 requires API
 * 33+ and blueline ships Android 12, so app-private storage is the
 * portable tier — the same trade rootzd itself makes.
 *
 * device_id = lowercase hex SHA-256(raw pubkey) — the API's pairing
 * derivation (e2e-protocol.md §1). This is the value the device holder
 * shows/pastes to pair the phone into a Root My Android account.
 *
 * Load cost: one Ed25519 scalar multiplication (BigInteger arithmetic) —
 * run [loadOrGenerate] off the UI thread.
 */
internal class RelayIdentity private constructor(
    val seed: ByteArray,
    val pubkey: ByteArray,
    val deviceId: String,
) {

    fun sign(message: ByteArray): ByteArray = Ed25519.sign(seed, message)

    companion object {
        private const val DIR = "relay"
        private const val KEY_FILE = "device.key"

        private val lock = Any()

        /**
         * Synchronized: MainActivity (QR) and RelayService (daemon) can
         * call this concurrently on a cold start; two racing generations
         * would write different seeds and the QR would advertise a
         * device_id the daemon never uses (2026-11-25).
         */
        fun loadOrGenerate(context: Context): RelayIdentity = synchronized(lock) {
            val dir = File(context.filesDir, DIR).apply { mkdirs() }
            val keyPath = File(dir, KEY_FILE)
            val seed = if (keyPath.isFile) {
                val bytes = keyPath.readBytes()
                require(bytes.size == 32) { "device.key is not 32 bytes" }
                bytes
            } else {
                ByteArray(32).also { SecureRandom().nextBytes(it) }.also { keyPath.writeBytes(it) }
            }
            val pubkey = Ed25519.publicKey(seed)
            RelayIdentity(seed, pubkey, E2eSession.deviceIdFromPubkey(pubkey))
        }

        /**
         * Switch-account archive name (owner order 2026-12-20):
         * `relay.pre-<compact-iso-stamp>` — the SAME convention as
         * rootzd's account op (account.rs archive_name). Pure — the
         * unit test pins it without touching the clock.
         */
        fun archiveName(isoNow: String): String =
            "relay.pre-" + isoNow.filter { it.isLetterOrDigit() }

        /**
         * The identity's TRUE marriage — the 16 digits in the paired
         * marker, which may DIFFER from the account saved in prefs (the
         * 2026-12-20 incident class: the marker is the marriage; the
         * saved account is only what the user last typed). Read-only,
         * for the switch confirm and support.
         */
        fun pairedAccount(context: Context): String? {
            val marker = File(File(context.filesDir, DIR), "paired")
            if (!marker.isFile) return null
            val digits = marker.readText().trim()
            return digits.takeIf { it.length == 16 && it.all { c -> c.isDigit() } }
        }

        /**
         * Switch-account reset (owner order 2026-12-20: the clear-app-data
         * path was "not too bad, but still BAD — correct it NOW"): archive
         * the ENTIRE identity dir (device.key, paired/dropped markers — the
         * marriage and its state), never delete — same posture as rootzd's
         * account op. The next loadOrGenerate mints a fresh keypair = a
         * fresh device_id; the daemon then pairs it to the newly saved
         * account. Terminal bookmarks live elsewhere and survive.
         * Returns the archive dir name, or null when nothing existed.
         */
        fun archiveForSwitch(context: Context): String? {
            return synchronized(lock) {
                val dir = File(context.filesDir, DIR)
                if (!dir.isDirectory) return null
                val name = archiveName(java.time.Instant.now().toString())
                if (dir.renameTo(File(context.filesDir, name))) name else null
            }
        }
    }
}
