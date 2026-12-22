// apps/rootz/app/src/main/java/com/rootmyandroid/rootz/MainActivity.kt
package com.rootmyandroid.rootz

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.view.View
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.app.AppCompatDelegate
import com.google.android.material.button.MaterialButton
import com.google.android.material.card.MaterialCardView
import com.google.android.material.dialog.MaterialAlertDialogBuilder
import com.google.android.material.textfield.TextInputEditText
import com.google.android.material.textfield.TextInputLayout
import com.google.zxing.BarcodeFormat
import com.google.zxing.qrcode.QRCodeWriter
import java.io.File
import java.net.Socket
import kotlin.concurrent.thread

/**
 * Rootz MVP: the relay DAEMON on the phone, plus the pairing surfaces.
 * Built from scratch — no fork, no third-party code.
 *
 * Date-based versioning YY.M.D (monorepo rulings 2026-11-09/10 — no v0.x
 * codes). 26.11.8 added in-app wireless-debugging pairing; self-start and
 * the binder API for third-party apps (our own namespace, HANDOFF §13
 * addendum) are later milestones.
 *
 * rootzd is still started OUTSIDE the app (adb push for shell tier,
 * Magisk module for root tier — see apps/rootzd/README.md); the
 * SHELL-tier RELAY daemon runs IN the app (RelayDaemon.kt — owner
 * ruling 2026-11-11: the APK is the daemon on non-rooted phones).
 *
 * No command surface (owner order 2026-11-24): the screen is a UNIFIED
 * fixed header (owner order 2026-12-01, fourth round: the brand row and
 * the status dashboard merged into ONE surface — state lines only, NO
 * instructions, on/off status dots, no buttons) over the scrolling setup
 * cards — Account pairing (QR + 16-digit account), Wireless debugging
 * (6-digit ADB pairing).
 * Every shell session runs through a CLIENT (web /terminal, the Root My
 * Android apps, Desktop) over the relay; runCommand below is used only
 * for the silent startup status probe.
 *
 * Protocol (status probe + relay sessions): one fresh TCP connection per
 * command — write the command plus "exit", then read until EOF (each
 * connection gets its own piped sh in the daemon, so "exit" cleanly
 * closes it).
 *
 * UI: Material 3 (owner order 2026-12-01 — matches the Root My Android
 * main app's M3 makeover; fixed DARK, terminal identity preserved: the
 * M3 dark primary #96D5A6 IS the fresh terminal green). The
 * forest-green window backdrop stays; the M3 tokens land on the
 * components above it.
 */
class MainActivity : AppCompatActivity() {

    private lateinit var status: TextView
    private lateinit var wifiStatus: TextView
    private lateinit var output: TextView
    private lateinit var pairStatus: TextView
    private lateinit var pairInput: TextInputEditText
    private lateinit var relayStatus: TextView
    private lateinit var relayDevice: TextView
    private lateinit var relayQr: ImageView
    private lateinit var relayQrWrap: LinearLayout
    private lateinit var relayQrHint: TextView
    private lateinit var relayDisconnect: MaterialButton
    // Switch account (owner order 2026-12-20): archives the device
    // identity for a fresh marriage — replaces the "delete app data"
    // instruction the 409 park used to give.
    private lateinit var relaySwitch: MaterialButton
    private lateinit var relayClients: MaterialButton
    private lateinit var relayPromptMode: MaterialButton
    private lateinit var relayAccount: TextInputEditText
    private lateinit var relayAccountLayout: TextInputLayout
    private lateinit var relayButton: MaterialButton
    private lateinit var accountDisplay: TextView
    private lateinit var accountSetupDisplay: TextView
    /** Header dashboard (owner order 2026-12-01, fourth round): on/off
     *  dots, the account cell, and the RAW relay message — the header
     *  shows a short label derived from it; refreshSetupState parses the
     *  raw (the bus messages stay full-length for the step logic). */
    private lateinit var relayDot: View
    private lateinit var accountDot: View
    private lateinit var wifiDot: View
    private lateinit var daemonDot: View
    private lateinit var accountCell: View
    private var relayRaw: String = ""
    private lateinit var pairLayout: TextInputLayout
    private lateinit var pairButton: MaterialButton
    private lateinit var armButton: MaterialButton
    private lateinit var stepDevOptionsButton: MaterialButton
    private lateinit var step1State: TextView
    private lateinit var step2State: TextView
    private lateinit var step3State: TextView
    private lateinit var step4State: TextView
    private lateinit var outputScroll: ScrollView
    private val adbWifi by lazy { AdbWifi.get(this) }
    private var relayIdentity: RelayIdentity? = null
    /** Daemon status → the card, fed by RelayBus (the daemon now lives in
     *  RelayService and outlives this activity). */
    private var relayStatusListener: ((String) -> Unit)? = null
    /** STEP #1–#4 cards; each completed step switches to display mode. */

    // Relay roles (owner ruling 2026-11-11): the Rootz APK is the relay
    // DAEMON on non-rooted phones (the device lane — RelayDaemon.kt,
    // wired below). The relay CLIENTS are the web /terminal page, the
    // Root My Android android/ios apps, and the Desktop app — never this
    // APK.

    private fun dp(v: Int) = (v * resources.displayMetrics.density).toInt()

    /** QR payload: the web terminal opens with the device field prefilled
     *  (apps/web/src/scripts/terminal.ts reads ?device=). */
    private fun pairingPayload(deviceId: String) =
        "https://rootmyandroid.com/terminal?device=$deviceId"

    /** Black-on-white QR only — inverted codes do not decode on Android's
     *  ZXing port (measured 2026-11-16, AGENTS.md test-QR discipline). */
    private fun qrBitmap(text: String, sizePx: Int): Bitmap? = try {
        val matrix = QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, sizePx, sizePx)
        Bitmap.createBitmap(sizePx, sizePx, Bitmap.Config.ARGB_8888).apply {
            for (y in 0 until sizePx) for (x in 0 until sizePx) {
                setPixel(x, y, if (matrix[x, y]) 0xFF000000.toInt() else 0xFFFFFFFF.toInt())
            }
        }
    } catch (e: Exception) {
        android.util.Log.e("Rootz", "QR render failed", e)
        null
    }

    private fun setPairingQrVisible(visible: Boolean) {
        relayQrWrap.visibility = if (visible) View.VISIBLE else View.GONE
        relayQrHint.visibility = if (visible) View.VISIBLE else View.GONE
    }

    private fun cardMargins(height: Int = LinearLayout.LayoutParams.WRAP_CONTENT) =
        LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, height).apply {
            // 16dp between sections (was 8dp): the three cards read as
            // separate blocks (owner order 2026-11-24).
            setMargins(dp(12), dp(16), dp(12), 0)
        }

    /**
     * The primary action button. M3 makeover (owner order 2026-12-01): a
     * plain filled MaterialButton — the Material3 theme styles it as the
     * pill-shaped filled button (primary container, onPrimary label),
     * replacing the old hand-rolled green gradient + RippleDrawable (the
     * theme's own ripple rides the rounded corners now). The function name
     * stays (minimal diff); it is the app's filled primary button.
     */
    private fun gradientButton(text: String): MaterialButton {
        return MaterialButton(this).apply {
            this.text = text
            textSize = 14f // M3 labelLarge button label
        }
    }

    /** Section heading inside a card (owner order 2026-11-24: the three
     *  sections must read as separate blocks, not one blended column). */
    private fun sectionTitle(text: String) = TextView(this).apply {
        this.text = text
        // M3 titleLarge sizing (22sp — keeps the 2026-11-24 readability
        // order's gain over the old 16sp).
        textSize = 22f
        setTypeface(typeface, Typeface.BOLD)
        setTextColor(0xFFDFE4DC.toInt())
    }

    /** Numbered setup card heading (owner order 2026-11-27: STEP #N style
     *  cards while the device is being set up). */
    private fun stepTitle(step: Int, title: String) = TextView(this).apply {
        text = "STEP #$step · $title"
        textSize = 16f // M3 titleMedium sizing
        setTypeface(typeface, Typeface.BOLD)
        setTextColor(0xFF96D5A6.toInt())
    }

    private fun stepDesc(text: String) = TextView(this).apply {
        this.text = text
        textSize = 14f // M3 bodyMedium sizing
        setTextColor(0xFFC1C9BF.toInt())
    }

    /** One-line completed / waiting / failed state under a STEP title. */
    private fun stepState() = TextView(this).apply {
        textSize = 14f // M3 bodyMedium sizing
        setTypeface(typeface, Typeface.BOLD)
        setTextColor(0xFFC1C9BF.toInt())
    }

    private fun setStepState(view: TextView, text: String, done: Boolean, failed: Boolean = false) {
        view.text = text
        view.setTextColor(
            when {
                done -> 0xFF96D5A6.toInt()
                failed -> 0xFFFFB4AB.toInt()
                else -> 0xFFC1C9BF.toInt()
            },
        )
    }

    /** A 10dp status dot for the header dashboard (owner order
     *  2026-12-01, fourth round: on/off indicators). Gray until state
     *  arrives; setDot re-colors (green = on, red = fault). */
    private fun statusDot(): View = View(this).apply {
        background = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(0xFF8B938A.toInt())
        }
    }

    private fun setDot(dot: View, on: Boolean, failed: Boolean = false) {
        dot.background = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(
                when {
                    on -> 0xFF96D5A6.toInt()
                    failed -> 0xFFFFB4AB.toInt()
                    else -> 0xFF8B938A.toInt()
                },
            )
        }
    }

    /** One header cell: 10dp dot + single-line label, horizontally
     *  weighted for the 2-column dashboard grid. */
    private fun statusCell(dot: View, label: TextView): LinearLayout = LinearLayout(this).apply {
        orientation = LinearLayout.HORIZONTAL
        gravity = android.view.Gravity.CENTER_VERTICAL
        addView(dot, LinearLayout.LayoutParams(dp(10), dp(10)).apply { setMargins(0, 0, dp(8), 0) })
        addView(label, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
    }

    /** Store the RAW relay message (refreshSetupState parses it) and
     *  render the SHORT header label — state only, no instructions (owner
     *  order 2026-12-01, fourth round). */
    private fun setRelayStatus(raw: String) {
        relayRaw = raw
        relayStatus.text = when {
            raw.startsWith("relay: up") -> "Relay: Up"
            raw.contains("starting") -> "Relay: Starting…"
            raw.contains("idle") -> "Relay: Idle"
            raw.contains("disconnected") -> "Relay: Off"
            raw.contains("enter the 16-digit") -> "Relay: No Account"
            listOf("failed", "error", "dropped", "revoked", "fatal").any { raw.contains(it, ignoreCase = true) } ->
                "Relay: Error"
            else -> raw.substringBefore(" —")
        }
    }

    private fun setPairStatus(text: String) {
        pairStatus.text = text
        refreshSetupState()
    }

    private fun formatAccount(account: String): String =
        account.chunked(4).joinToString(" ")

    private fun openDeveloperOptions() {
        runCatching {
            startActivity(Intent(android.provider.Settings.ACTION_APPLICATION_DEVELOPMENT_SETTINGS))
        }
    }

    /**
     * Switch account (owner order 2026-12-20): confirm, then archive the
     * device identity + forget the saved account. The EXISTING flow then
     * finishes the job — the QR/input reappears, the user scans or types
     * the NEW number, taps Pair & Start, and the daemon mints a fresh
     * keypair (RelayIdentity.archiveForSwitch left no device.key) and
     * pairs it: no 409 is possible for a fresh key. The confirm shows the
     * identity's TRUE marriage (the paired marker) — it can differ from
     * the saved account, which was exactly the 2026-12-20 incident
     * (HANDOFF-2026-12-20-api-relay-account-switch.md §1).
     */
    /**
     * Secure-sync "forget clients" (owner orders 2026-12-22): mass revoke
     * with the consequence named — every approved sync client is
     * forgotten and must be re-approved on its next connect.
     */
    /** The strict-policy button label — always the LIVE pref state,
     * never a cached guess (the daemon is the source; unpaired shows the
     * app-default OFF). */
    private fun refreshPromptModeButton() {
        val on = RelayDaemon.activeInstance?.promptEveryConnect() ?: false
        relayPromptMode.text =
            if (on) "Prompt on every connect: ON" else "Prompt on every connect: OFF"
    }

    private fun confirmForgetClients() {
        val daemon = RelayDaemon.activeInstance
        val known = daemon?.knownClientCount() ?: 0
        MaterialAlertDialogBuilder(this)
            .setTitle("Forget sync clients?")
            .setMessage(
                "All $known approved client(s) are forgotten and every pending ask is denied. " +
                    "Each client must be approved again on its next connect — approvals live on " +
                    "this device, so nothing changes anywhere else.",
            )
            .setPositiveButton("Forget") { _, _ ->
                val (known, denied) = RelayDaemon.activeInstance?.forgetSyncClients() ?: (0 to 0)
                RelayBus.set("relay: $known sync client(s) forgotten, $denied pending denied — every client re-asks")
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun confirmSwitchAccount() {
        val marriage = RelayIdentity.pairedAccount(this)
        val marriedLine = marriage?.let { "married to ${formatAccount(it)}" } ?: "not paired to any account"
        MaterialAlertDialogBuilder(this)
            .setTitle("Create a fresh device identity?")
            .setMessage(
                "The current identity ($marriedLine) is permanently abandoned — a switched key can never re-pair. " +
                    "It is archived on the device, not deleted. Terminal bookmarks are kept. " +
                    "Next: scan the QR or enter the NEW account number to pair the fresh identity.",
            )
            .setPositiveButton("Switch") { _, _ ->
                RelayService.stop(this)
                val archived = RelayIdentity.archiveForSwitch(this)
                getSharedPreferences(PREFS_RELAY, MODE_PRIVATE).edit().remove(KEY_ACCOUNT).apply()
                relayDisconnect.isEnabled = false
                RelayBus.set(
                    "relay: identity archived${archived?.let { " ($it)" } ?: ""} — " +
                        "scan the QR or enter your NEW 16-digit account number",
                )
                setPairingQrVisible(true)
                refreshSetupState()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun disconnectRelay() {
        RelayService.stop(this)
        getSharedPreferences(PREFS_RELAY, MODE_PRIVATE).edit().remove(KEY_ACCOUNT).apply()
        relayDisconnect.isEnabled = false
        RelayBus.set("relay: disconnected — scan the QR or enter your 16-digit account number")
        setPairingQrVisible(true)
        refreshSetupState()
    }

    /**
     * Completed steps switch from interactive controls to a display line
     * (owner order 2026-11-27): the account input becomes the formatted
     * account number, the pairing controls disappear once the ADB pair is
     * live, and every card states success / waiting / failure.
     */
    private fun refreshSetupState() {
        val wifi = wifiStatus.text.toString()
        val relay = relayRaw
        val pair = pairStatus.text.toString()
        val adb = status.text.toString()
        val saved = getSharedPreferences(PREFS_RELAY, MODE_PRIVATE)
            .getString(KEY_ACCOUNT, null)
            ?.trim()
            ?.takeIf { it.length == 16 }

        val wirelessOn = wifi.startsWith("Wireless ADB: Ready")
        val wirelessOff = wifi.startsWith("Wireless ADB: Off")
        val wirelessNotAdvertised = wifi.startsWith("Wireless ADB: On — Not Advertised")
        val paired = pair.startsWith("pairing: SUCCESS") || adb.startsWith("ADB: Wireless (")
        val pairFailed = pair.startsWith("pairing: FAILED")
        val relayUp = relay.startsWith("relay: up")
        // Parked = a PERMANENT refusal: the daemon stopped and its status
        // line names the cause and the fix. The card must NOT tell a
        // parked user to "disconnect and retry" — following that
        // instruction reproduces the same park forever (the visitor loop
        // of 2026-12-21, HANDOFF-2026-12-21-app-relay-pairing-loop.md).
        val relayParked = listOf(
            "permanently retired", // 403 revoked-identity park
            "married to another account", // 409 key-conflict park
            "dropped by a newer pairing", // 5-device cap drop park
            "no Rootz plan", // 402 plan_required park
            "account not found", // 404 pair park
        ).any { relay.contains(it, ignoreCase = true) }
        val relayFailed = relayParked ||
            listOf("failed", "error", "dropped", "disconnected", "revoked", "fatal")
                .any { relay.contains(it, ignoreCase = true) }
        val accountSaved = saved != null

        // STEP #1 — Wireless debugging.
        stepDevOptionsButton.visibility = if (wirelessOn) View.GONE else View.VISIBLE
        when {
            wirelessOn -> setStepState(step1State, "✓ Wireless debugging is on.", done = true)
            wirelessOff -> setStepState(
                step1State,
                "Wireless debugging is off — turn it on to continue.",
                done = false,
                failed = true,
            )
            wirelessNotAdvertised -> setStepState(
                step1State,
                "Wireless debugging is on, but adbd is not advertising — toggle it off/on.",
                done = false,
                failed = true,
            )
            else -> setStepState(step1State, "Waiting for Wireless debugging…", done = false)
        }

        // STEP #2 — ADB pairing.
        val pairControls = if (paired) View.GONE else View.VISIBLE
        pairLayout.visibility = pairControls
        pairButton.visibility = pairControls
        armButton.visibility = pairControls
        when {
            paired -> setStepState(step2State, "✓ Paired with wireless ADB.", done = true)
            pairFailed -> setStepState(
                step2State,
                "✗ Pairing failed — check the code and retry.",
                done = false,
                failed = true,
            )
            pair.startsWith("pairing:") -> setStepState(step2State, "Pairing…", done = false)
            else -> setStepState(step2State, "Not paired yet.", done = false)
        }

        // STEP #3 — Account + relay. The input, QR and Start button become
        // a display of the saved account number.
        relayQrWrap.visibility = if (accountSaved) View.GONE else View.VISIBLE
        relayQrHint.visibility = if (accountSaved) View.GONE else View.VISIBLE
        relayAccountLayout.visibility = if (accountSaved) View.GONE else View.VISIBLE
        relayButton.visibility = if (accountSaved) View.GONE else View.VISIBLE
        // Disconnect lives in the account card (owner order 2026-12-01,
        // second round: the fixed strip carries NO buttons) — visible
        // once an account is saved.
        relayDisconnect.visibility = if (accountSaved) View.VISIBLE else View.GONE
        // Switch rides the same visibility rule as Disconnect (owner order
        // 2026-12-20): only meaningful once an account is saved.
        relaySwitch.visibility = if (accountSaved) View.VISIBLE else View.GONE
        // Sync-clients rides the same rule: the ceremony only runs once
        // the relay daemon is on an account.
        relayClients.visibility = if (accountSaved) View.VISIBLE else View.GONE
        relayPromptMode.visibility = if (accountSaved) View.VISIBLE else View.GONE
        refreshPromptModeButton()
        accountCell.visibility = if (accountSaved) View.VISIBLE else View.GONE
        accountDisplay.text = saved?.let { "Account: " + formatAccount(it) }.orEmpty()
        accountSetupDisplay.visibility = if (accountSaved) View.VISIBLE else View.GONE
        accountSetupDisplay.text = saved?.let { formatAccount(it) }.orEmpty()
        when {
            accountSaved && relayUp -> setStepState(
                step3State,
                "✓ Account saved — relay is up.",
                done = true,
            )
            accountSaved && relayFailed -> setStepState(
                step3State,
                if (relayParked)
                    "✗ Account saved — relay stopped. The relay status line above names the cause and the fix."
                else
                    "✗ Account saved — relay is not up. Disconnect in this card, then re-enter the account.",
                done = false,
                failed = true,
            )
            accountSaved -> setStepState(
                step3State,
                "Account saved — relay starting…",
                done = false,
            )
            else -> setStepState(step3State, "No account saved yet.", done = false)
        }

        // STEP #4 — All three live states.
        val ready = wirelessOn && paired && relayUp
        val missing = buildList {
            if (!wirelessOn) add("wireless ADB")
            if (!paired) add("the ADB pair")
            if (!relayUp) add("the relay")
        }
        if (ready) {
            setStepState(step4State, "✓ Ready — relay up and wireless ADB paired.", done = true)
        } else {
            setStepState(step4State, "Waiting for ${missing.joinToString(" and ")}.", done = false)
        }

        // Header dots (owner order 2026-12-01, fourth round): green = on,
        // red = fault, gray = off.
        setDot(relayDot, on = relayUp, failed = relayFailed)
        setDot(accountDot, on = accountSaved)
        setDot(wifiDot, on = wirelessOn, failed = wirelessNotAdvertised)
        val daemonLine = status.text.toString()
        setDot(
            daemonDot,
            on = daemonLine.startsWith("Daemon: Connected") || daemonLine.startsWith("ADB: Wireless ("),
            failed = daemonLine.contains("Failed") || daemonLine.contains("Not Running"),
        )
    }

    /** Plain status line: M3 bodyLarge sizing (16sp — keeps the
     *  2026-11-24 readability order's gain over the old 14sp). */
    private fun statusText() = TextView(this).apply {
        textSize = 16f
        // Pure white on the green gradient band (owner order 2026-12-04,
        // ninth round: the cream/greys were hard to read — all three
        // statusText users live in the header).
        setTextColor(0xFFFFFFFF.toInt())
    }

    /** A MaterialCardView wrapping a vertical, padded column of children
     *  (default 16dp padding, 12dp gaps — Material 8dp grid, min touch
     *  spacing; the compact fixed strip overrides both via gap/pad). */
    private fun sectionCard(vararg children: View, gap: Int = 12, pad: Int = 16): MaterialCardView {
        val inner = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(pad), dp(pad), dp(pad), dp(pad))
            children.forEachIndexed { i, c ->
                addView(
                    c,
                    LinearLayout.LayoutParams(
                        LinearLayout.LayoutParams.MATCH_PARENT,
                        LinearLayout.LayoutParams.WRAP_CONTENT,
                    ).apply {
                        if (i > 0) topMargin = dp(gap)
                    },
                )
            }
        }
        return MaterialCardView(this).apply {
            radius = dp(12).toFloat()
            // M3 elevated card (owner order 2026-12-01): surfaceContainerLow
            // container, elevation 1, no stroke — tone separation, matching
            // the main app's Panel.
            setCardBackgroundColor(0xFF181D18.toInt())
            strokeWidth = 0
            cardElevation = dp(1).toFloat()
            useCompatPadding = true
            addView(inner)
        }
    }

    private fun outlinedField(hintText: String, configure: TextInputEditText.() -> Unit = {}): Pair<TextInputLayout, TextInputEditText> {
        val layout = TextInputLayout(this).apply {
            hint = hintText
            boxBackgroundMode = TextInputLayout.BOX_BACKGROUND_OUTLINE
            // 16sp + 30% for the floating label (owner order 2026-11-24).
            setHintTextAppearance(R.style.TextAppearance_Rootz_FieldHint)
        }
        // TextInputEditText must be created with the TextInputLayout's
        // (theme-wrapped) context — documented Material requirement.
        val edit = TextInputEditText(layout.context).apply {
            textSize = 16f // M3 bodyLarge
            configure()
        }
        layout.addView(edit)
        return layout to edit
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        AppCompatDelegate.setDefaultNightMode(AppCompatDelegate.MODE_NIGHT_YES)

        // Brand row: app icon left of the wordmark, wordmark at 2x the
        // Material title size (owner order 2026-11-24).
        val brandIcon = ImageView(this).apply {
            setImageResource(R.drawable.rootz_icon)
            contentDescription = null
        }
        val brandTitle = TextView(this).apply {
            text = "Rootz"
            textSize = 40f // 20sp title doubled
            setTypeface(typeface, Typeface.BOLD)
            setTextColor(0xFFFFFFFF.toInt()) // pure white on the green band (2026-12-04)
            setPadding(dp(12), 0, 0, 0)
        }
        val brandRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = android.view.Gravity.CENTER_VERTICAL
            addView(brandIcon, LinearLayout.LayoutParams(dp(44), dp(44)))
            addView(
                brandTitle,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ),
            )
        }
        // UNIFIED header dashboard (owner order 2026-12-01, fourth round:
        // the dashboard merged into the title & icon space as ONE surface,
        // STATE ONLY — no instructions, they live in the STEP cards — with
        // on/off status dots). Status text views first (single-line, cell
        // sized), then the 2-column grid: relay | account, wireless adb |
        // daemon, device id full-width. The account cell hides until a
        // pair is saved, at which point its row-mate expands.
        // Status only: NO command surface (owner order 2026-11-24: "we DO
        // NOT give any control on this app — EVERYTHING RUNS THRU THE
        // CLIENT"). The shell lives in the web /terminal page and the Root
        // My Android apps; this app is the relay daemon.
        wifiStatus = statusText().apply {
            textSize = 14f
            isSingleLine = true
            ellipsize = android.text.TextUtils.TruncateAt.END
        }
        status = statusText().apply {
            textSize = 14f
            isSingleLine = true
            ellipsize = android.text.TextUtils.TruncateAt.END
        }
        relayStatus = statusText().apply {
            textSize = 14f
            isSingleLine = true
            ellipsize = android.text.TextUtils.TruncateAt.END
        }
        relayDevice = TextView(this).apply {
            setTextIsSelectable(true)
            typeface = Typeface.MONOSPACE
            textSize = 12f // the 64-char hash fits one 12sp mono line
            isSingleLine = true
            ellipsize = android.text.TextUtils.TruncateAt.END
            setTextColor(0xFFFFFFFF.toInt()) // pure white on the green band (2026-12-04)
        }
        accountDisplay = TextView(this).apply {
            textSize = 14f // SMALL in the header (owner ruling 2026-12-01, third round)
            typeface = Typeface.MONOSPACE
            setTextIsSelectable(true)
            isSingleLine = true
            ellipsize = android.text.TextUtils.TruncateAt.END
            setTextColor(0xFFFFFFFF.toInt()) // pure white on the green band (2026-12-04)
        }
        relayDot = statusDot()
        accountDot = statusDot()
        wifiDot = statusDot()
        daemonDot = statusDot()
        val relayCell = statusCell(relayDot, relayStatus)
        accountCell = statusCell(accountDot, accountDisplay).apply { visibility = View.GONE }
        val wifiCell = statusCell(wifiDot, wifiStatus)
        val daemonCell = statusCell(daemonDot, status)
        // Grid (owner order 2026-12-01, fifth round): relay | wireless adb
        // on one row; daemon full-width; account on its OWN line directly
        // above the device id. Labels are Title Case.
        fun statusRow(left: View, right: View?) = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            addView(left, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
            right?.let { r ->
                addView(
                    r,
                    LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
                        .apply { setMargins(dp(12), 0, 0, 0) },
                )
            }
        }
        // Custom background (owner order 2026-12-01, sixth round): a
        // deep-green diagonal gradient — starting at the window
        // backdrop's own forest tone (#16301D) and landing in the M3
        // primaryContainer green (#12592E) — so the header band reads
        // clearly against the near-black step cards. Content stays
        // onSurface cream (7:1 on both stops); plain LinearLayout with
        // the gradient + elevation (the GradientDrawable supplies the
        // rounded outline for the shadow).
        val headerGradient = GradientDrawable(
            GradientDrawable.Orientation.TL_BR,
            intArrayOf(0xFF16301D.toInt(), 0xFF12592E.toInt()),
        ).apply { cornerRadius = dp(12).toFloat() }
        // Thin grass layer at the band's bottom edge (owner order
        // 2026-12-01, seventh round — a conscious extension of the brand
        // canon's "no plant motifs" default, which governs the
        // robot-character art): two blade tones, full-bleed beneath the
        // padded content column so it reads against the scrolling area.
        val grass = ImageView(this).apply {
            setImageResource(R.drawable.rootz_grass)
            scaleType = ImageView.ScaleType.FIT_XY
            contentDescription = null // decorative
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = headerGradient
            elevation = dp(1).toFloat()
            addView(
                // Labeled receiver: inside the header's apply block, `this`
                // is the header — the content column needs the Activity.
                LinearLayout(this@MainActivity).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(dp(16), dp(12), dp(16), dp(12))
                    addView(brandRow)
                    addView(
                        statusRow(relayCell, wifiCell),
                        LinearLayout.LayoutParams(
                            LinearLayout.LayoutParams.MATCH_PARENT,
                            LinearLayout.LayoutParams.WRAP_CONTENT,
                        ).apply { topMargin = dp(8) },
                    )
                    addView(
                        statusRow(daemonCell, null),
                        LinearLayout.LayoutParams(
                            LinearLayout.LayoutParams.MATCH_PARENT,
                            LinearLayout.LayoutParams.WRAP_CONTENT,
                        ).apply { topMargin = dp(6) },
                    )
                    // Account on its OWN line, directly above the device id
                    // (owner order 2026-12-01, fifth round).
                    addView(
                        statusRow(accountCell, null),
                        LinearLayout.LayoutParams(
                            LinearLayout.LayoutParams.MATCH_PARENT,
                            LinearLayout.LayoutParams.WRAP_CONTENT,
                        ).apply { topMargin = dp(6) },
                    )
                    addView(
                        relayDevice,
                        LinearLayout.LayoutParams(
                            LinearLayout.LayoutParams.MATCH_PARENT,
                            LinearLayout.LayoutParams.WRAP_CONTENT,
                        ).apply { topMargin = dp(6) },
                    )
                },
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ),
            )
            addView(
                grass,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    dp(18),
                ),
            )
        }

        // Section 2 — ACCOUNT PAIRING: the QR (until paired) and the
        // 16-digit account number that starts the relay lane.
        relayQr = ImageView(this).apply {
            contentDescription = "pairing QR — scan with the Root My Android app"
            scaleType = ImageView.ScaleType.FIT_CENTER
            setBackgroundColor(0xFFFFFFFF.toInt())
        }
        relayQrWrap = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = android.view.Gravity.CENTER_HORIZONTAL
            addView(relayQr, LinearLayout.LayoutParams(dp(220), dp(220)))
        }
        relayQrHint = TextView(this).apply {
            text = "Scan with Root My Android → Devices → Pair a new device, or open rootmyandroid.com/terminal on a computer."
            setTextColor(0xFFC1C9BF.toInt())
            textSize = 14f // M3 bodyMedium sizing
        }
        val (relayAccountLayoutView, relayAccountEdit) = outlinedField("16-Digit Account Number") {
            inputType = InputType.TYPE_CLASS_NUMBER
        }
        relayAccountLayout = relayAccountLayoutView
        relayAccount = relayAccountEdit
        relayButton = gradientButton("Pair & Start Relay Daemon")
        // Secondary action: outlined (not the green filled style) so the
        // primary "pair & start" action keeps visual weight.
        relayDisconnect = MaterialButton(
            this,
            null,
            com.google.android.material.R.attr.materialButtonOutlinedStyle,
        ).apply {
            text = "Disconnect"
            textSize = 14f // M3 labelLarge button label
            isEnabled = false
        }
        // Switch account (owner order 2026-12-20): outlined like Disconnect
        // — the primary pair action keeps the visual weight. One tap opens
        // a confirm; the reset itself archives the identity (never deletes).
        relaySwitch = MaterialButton(
            this,
            null,
            com.google.android.material.R.attr.materialButtonOutlinedStyle,
        ).apply {
            text = "Switch Account"
            textSize = 14f
        }
        // Secure-sync clients (owner orders 2026-12-22): one-tap mass
        // revoke — every approved sync client is forgotten and re-asks.
        relayClients = MaterialButton(
            this,
            null,
            com.google.android.material.R.attr.materialButtonOutlinedStyle,
        ).apply {
            text = "Forget Sync Clients"
            textSize = 14f
        }
        // The strict prompt policy (owner ruling 2026-12-22): armed = even
        // APPROVED clients re-ask on every connect; default = only new
        // clients prompt. One tap toggles; the label shows the live state.
        relayPromptMode = MaterialButton(
            this,
            null,
            com.google.android.material.R.attr.materialButtonOutlinedStyle,
        ).apply {
            text = "Prompt on every connect: …"
            textSize = 14f
        }
        step3State = stepState()
        // LARGE account display in the SETUP card (owner ruling 2026-12-01,
        // third round: the header carries the small account line; the
        // setup card keeps the large hero number for the paired state).
        accountSetupDisplay = TextView(this).apply {
            textSize = 22f // M3 titleLarge sizing — the account number is the card's hero data
            typeface = Typeface.MONOSPACE
            setTextIsSelectable(true)
            setTextColor(0xFFDFE4DC.toInt())
            visibility = View.GONE
        }
        val accountCard = sectionCard(
            stepTitle(3, "Pair Your Account and Start the Relay"),
            step3State,
            accountSetupDisplay,
            relayQrWrap,
            relayQrHint,
            relayAccountLayout,
            relayButton,
            relayDisconnect,
            relaySwitch,
            relayClients,
            relayPromptMode,
        )

        // Section 3 — WIRELESS ADB PAIRING (device setup, not control):
        // title + description on owner order 2026-11-24.
        pairStatus = statusText().apply { setPadding(0, dp(4), 0, dp(8)) }
        val pairDesc = TextView(this).apply {
            text = "Pair this app with your phone's own ADB pairing server. Open " +
                "Developer options → Wireless debugging → \"Pair device with pairing " +
                "code\", then type the 6-digit code it shows here. The code expires in " +
                "under a minute. On the same phone, arm the notification first and type " +
                "the code there."
            textSize = 14f // M3 bodyMedium sizing
            setTextColor(0xFFC1C9BF.toInt())
        }
        val (pairLayoutView, pairEdit) = outlinedField("6-Digit Pairing Code") {
            inputType = InputType.TYPE_CLASS_NUMBER
        }
        pairLayout = pairLayoutView
        pairInput = pairEdit
        pairButton = gradientButton("Pair (Wireless Debugging)")
        armButton = gradientButton("Arm Pairing Notification (Same-Device)")
        step2State = stepState()
        val pairCard = sectionCard(
            stepTitle(2, "Pair This App with Wireless ADB"),
            step2State,
            pairDesc,
            pairStatus,
            pairLayout,
            pairButton,
            armButton,
        )

        output = TextView(this).apply {
            setTextIsSelectable(true)
            typeface = Typeface.MONOSPACE
            textSize = 14f // M3 bodyMedium sizing
            setPadding(0, dp(8), 0, dp(8))
        }
        val scroll = ScrollView(this).apply { addView(output) }
        outputScroll = scroll
        // The scrollback card was REMOVED from this screen (owner order
        // 2026-11-24): Rootz is the relay daemon, not a terminal — the
        // terminal lives in the web /terminal page and the Root My Android
        // apps. The buffer is kept (detached) because the relay receipts
        // (onReceipt) still write it.

        // Setup cards (owner order 2026-11-27): STEP #1–#4 while the device
        // is being set up. Each completed step switches to display mode; the
        // unified header above stays as the live status surface.
        // The strip's developer-options copy is GONE (owner order
        // 2026-12-01, second round: no buttons in the fixed header) — this
        // is the one button. Android turns Wireless debugging off on some
        // boots (measured on redfin 2026-11-25: AdbDebuggingManager sees
        // no network at boot, clears the setting, and never re-enables
        // it). One tap to the system screen beats hunting through Settings.
        stepDevOptionsButton = MaterialButton(this).apply {
            text = "Open Developer Options"
            textSize = 14f // M3 labelLarge button label
            setOnClickListener { openDeveloperOptions() }
        }
        step1State = stepState()
        val step1Card = sectionCard(
            stepTitle(1, "Turn on Wireless Debugging"),
            step1State,
            stepDesc(
                "Wireless debugging is the phone's own ADB server. Turn it on in " +
                    "Developer options and accept “Always allow on this network”. " +
                    "The header above shows the live wireless adb state.",
            ),
            stepDevOptionsButton,
        )
        step4State = stepState()
        val step4Card = sectionCard(
            stepTitle(4, "Wait for Ready"),
            step4State,
            stepDesc(
                "The header above shows the live wireless adb and relay " +
                    "state. When wireless adb reads ready and the relay reads up, " +
                    "the step lines switch to completed.",
            ),
        )
        val setup = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(step1Card, cardMargins())
            addView(pairCard, cardMargins())
            addView(accountCard, cardMargins())
            addView(step4Card, cardMargins())
            // Bottom clearance so the last card can scroll clear of the
            // gesture bar (the Device card no longer rides below it).
            setPadding(0, 0, 0, dp(16))
        }

        // Page layout: the UNIFIED header (brand + dashboard, owner order
        // 2026-12-01, fourth round), then the SCROLLING STEP cards.
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(
                header,
                LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.MATCH_PARENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                ).apply { setMargins(0, dp(8), 0, 0) }, // full screen width (owner order 2026-12-01, fifth round)
            )
            addView(
                ScrollView(this@MainActivity).apply { addView(setup) },
                LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f),
            )
        }
        setContentView(root)

        // No launcher icon (option B): keep an entry notification alive so
        // the app can be reopened from the shade — but only when the relay
        // service is not already showing its own (one Rootz in the shade,
        // owner order 2026-11-26).
        if (!RelayService.running) RootzNotifier.post(this)

        wifiStatus.text = wifiHint()
        status.text = "Daemon: Not Queried Yet"
        refreshSetupState()
        adbWifi.onEndpointsChanged = {
            val ep = adbWifi.connectEndpoint
            if (ep != null) {
                wifiStatus.text = "Wireless ADB: Ready — ${ep.first}:${ep.second}"
                // The notification pairing path finishes headless; probe the
                // freshly-paired endpoint so STEP #2 can leave "Pairing…".
                if (!status.text.startsWith("ADB: Wireless (")) runCommand("id", silent = true)
            } else {
                wifiStatus.text = wifiHint()
            }
            refreshSetupState()
        }

        pairButton.setOnClickListener { startPairing() }
        // Same-device pairing must NOT foreground this activity — that
        // kills the Settings pairing server (measured on blueline). The
        // notification's inline reply collects the code instead.
        armButton.setOnClickListener {
            // Android 13+ drops notifications without the runtime grant and
            // the same-device flow lives in the notification's inline reply.
            if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), REQ_POST_NOTIFICATIONS)
                setPairStatus("pairing: allow notifications, then tap ARM PAIRING NOTIFICATION again")
                return@setOnClickListener
            }
            armPairingNotification()
        }
        relayButton.setOnClickListener {
            val account = relayAccount.text.toString().trim()
            if (account.length != 16 || account.any { !it.isDigit() }) {
                setRelayStatus("relay: enter the 16-digit account number from your Root My Android account")
                return@setOnClickListener
            }
            getSharedPreferences(PREFS_RELAY, MODE_PRIVATE).edit().putString(KEY_ACCOUNT, account).apply()
            // A dropped device re-pairs only on an explicit Start relay tap;
            // clearing the marker is what lets the daemon pair again.
            File(File(filesDir, "relay"), "dropped").delete()
            setRelayStatus("relay: starting…")
            setPairingQrVisible(false)
            startRelayDaemon(account)
        }
        // Disconnect (owner order 2026-11-24): stop the lane and FORGET the
        // account so the daemon does not auto-start on the next launch; the
        // pairing QR returns. The relay pairing marker is kept — re-pairing
        // the same key is idempotent (API: POST /v1/relay/devices).
        relayDisconnect.setOnClickListener { disconnectRelay() }
        // Switch account (owner order 2026-12-20): confirm, then archive the
        // identity + forget the saved account — the EXISTING QR/input →
        // Pair & Start flow then mints a fresh key and pairs it to the NEW
        // number. Replaces the old "delete app data" path (bookmarks die
        // there; here they survive — only filesDir/relay moves).
        relaySwitch.setOnClickListener { confirmSwitchAccount() }
        relayClients.setOnClickListener { confirmForgetClients() }
        relayPromptMode.setOnClickListener {
            // The toggle is reversible + non-destructive — direct action,
            // the daemon reads the pref at ceremony time (no restart).
            val daemon = RelayDaemon.activeInstance
            val next = !(daemon?.promptEveryConnect() ?: false)
            daemon?.setPromptEveryConnect(next)
            refreshPromptModeButton()
            RelayBus.set(
                if (next) {
                    "sync policy: EVERY connect asks for approval — even approved clients"
                } else {
                    "sync policy: only new clients ask (default)"
                },
            )
        }
        // The daemon lives in RelayService (reboot survival); its status
        // reaches this card through RelayBus. Adding the listener delivers
        // the current line immediately, so a running lane paints as "up".
        val busListener: (String) -> Unit = { text ->
            runOnUiThread {
                setRelayStatus(text)
                refreshSetupState()
            }
        }
        relayStatusListener = busListener
        RelayBus.addListener(busListener)
        runCommand("id", silent = true)
        handlePairIntent(intent)

        // Wireless-debugging discovery spike: logcat-only (tag "AdbWifi").
        adbWifi.start()

        // Relay-DAEMON lane startup: the identity load is one BigInteger
        // scalar multiplication — off the UI thread. Auto-starts when an
        // account number is already stored (paired earlier).
        thread {
            val id = RelayIdentity.loadOrGenerate(this)
            val bmp = qrBitmap(pairingPayload(id.deviceId), dp(220))
            val saved = getSharedPreferences(PREFS_RELAY, MODE_PRIVATE).getString(KEY_ACCOUNT, null)
            runOnUiThread {
                relayIdentity = id
                if (bmp != null) relayQr.setImageBitmap(bmp)
                relayDevice.text = "Device ID: ${id.deviceId}"
                // A running lane paints itself through RelayBus; only the
                // idle line is ours to set (2026-11-25).
                if (saved == null) {
                    setRelayStatus("relay: idle — scan the QR or enter your 16-digit account number")
                }
                relayDisconnect.isEnabled = saved != null
                setPairingQrVisible(saved == null)
                if (saved != null) startRelayDaemon(saved)
                refreshSetupState()
            }
        }
    }

    /**
     * Wireless debugging can be switched on AFTER this app started; the
     * discovery watchdog gives up after MAX_AUTO_RESTARTS, so the card
     * would sit on "searching…" forever (measured on redfin 2026-11-25).
     * Every return to the app with no endpoint restarts discovery with a
     * fresh budget.
     */
    override fun onResume() {
        super.onResume()
        if (adbWifi.connectEndpoint == null) adbWifi.restartWithFreshBudget()
        consumePairingResult()
    }

    /**
     * PairingReplyReceiver runs the same-device pairing headless (the
     * Settings server dies if this activity is foregrounded). It records
     * the outcome in prefs; applying it here is what flips STEP #2 from
     * "Pairing…" to ✓ Paired or ✗ failed.
     */
    private fun consumePairingResult() {
        val prefs = getSharedPreferences(PREFS_RELAY, MODE_PRIVATE)
        val guid = prefs.getString("pair_guid", null)
        val error = prefs.getString("pair_error", null)
        if (guid == null && error == null) return
        prefs.edit().remove("pair_guid").remove("pair_error").apply()
        if (guid != null) {
            setPairStatus("pairing: SUCCESS — device guid $guid")
        } else {
            setPairStatus("pairing: FAILED — $error")
        }
    }

    override fun onDestroy() {
        // The relay daemon keeps running in RelayService — closing the app
        // must not drop the device offline (owner order 2026-11-25). Only
        // the UI listener goes away; discovery stays up for the service.
        relayStatusListener?.let { RelayBus.removeListener(it) }
        relayStatusListener = null
        super.onDestroy()
    }

    /**
     * Why the endpoint is missing, read from the system switch itself
     * (Settings.Global is readable without a permission). Two different
     * failures, two different fixes: the toggle is off (Android clears it
     * on some boots), or it is on but adbd's mDNS registration failed
     * (measured on redfin 2026-11-25: "Could not register mDNS service
     * _adb-tls-connect._tcp, error (-65563)") — only an off/on retries it.
     */
    private fun wifiHint(): String =
        if (android.provider.Settings.Global.getInt(contentResolver, "adb_wifi_enabled", 0) == 0) {
            "Wireless ADB: Off"
        } else {
            "Wireless ADB: On — Not Advertised"
        }

    private fun armPairingNotification() {
        PairingNotifier.postPairingPrompt(this)
        setPairStatus("pairing notification armed — open the Settings pairing dialog, then type the code into the notification")
    }

    override fun onRequestPermissionsResult(
        requestCode: Int,
        permissions: Array<out String>,
        grantResults: IntArray,
    ) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults)
        if (requestCode == REQ_POST_NOTIFICATIONS) {
            if (grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED) {
                armPairingNotification()
            } else {
                setPairStatus("pairing: notifications denied — the inline code field cannot be shown")
            }
        }
    }

    /**
     * Pairing slice (26.11.8): SPAKE2 handshake against the device's on-board
     * Pairing Server (see docs/wireless-debugging-setup.md). Requires the
     * user to open Developer options → Wireless debugging → "Pair device
     * with pairing code" and type the shown 6-digit code here.
     */
    private fun startPairing() {
        val code = pairInput.text.toString().trim()
        if (code.length != 6 || code.any { !it.isDigit() }) {
            setPairStatus("pairing: enter the 6-digit code shown on the device")
            return
        }
        // The pairing server lives only ~37s after the dialog opens
        // (observed on blueline 2026-11-09) — every second matters. Fast
        // path: use the already-resolved endpoint; a dead server fails the
        // TLS connect within ms. Fallback: refresh discovery and retry once
        // (long-running discovery silently stops surfacing new services —
        // also observed on blueline).
        setPairStatus("pairing: starting…")
        thread {
            // Capture into an immutable: posting a lambda that reads the
            // var races with the refresh path nulling it (observed on
            // blueline: NPE in the posted lambda killed the process).
            val ep0 = adbWifi.pairingEndpoint
            var result: PairingSession.Result? = null
            if (ep0 != null) {
                runOnUiThread { setPairStatus("pairing: contacting ${ep0.first}:${ep0.second}…") }
                result = attemptPair(ep0, code)
            }
            if (result == null) {
                runOnUiThread { setPairStatus("pairing: refreshing discovery…") }
                adbWifi.restart()
                var ep: Pair<String, Int>? = null
                var tries = 0
                while (ep == null && tries < 50) {
                    Thread.sleep(100)
                    ep = adbWifi.pairingEndpoint
                    tries += 1
                }
                val ep2 = ep
                if (ep2 == null) {
                    runOnUiThread {
                        setPairStatus(
                            "pairing: no _adb-tls-pairing service found — close & re-open the pairing dialog, then retry",
                        )
                    }
                    return@thread
                }
                runOnUiThread { setPairStatus("pairing: contacting ${ep2.first}:${ep2.second}…") }
                result = attemptPair(ep2, code)
            }
            val res = result
            runOnUiThread {
                setPairStatus(
                    if (res == null) {
                        "pairing: FAILED — wrong code or timeout (see logcat tag RootzPair)"
                    } else {
                        "pairing: SUCCESS — device guid ${res.deviceGuid}"
                    },
                )
            }
        }
    }

    // Retry a few times: adbd advertises the pairing service over mDNS
    // before its listener is accepting (observed on blueline: immediate
    // ECONNREFUSED on a freshly-published, correct port).
    private fun attemptPair(ep: Pair<String, Int>, code: String): PairingSession.Result? {
        repeat(3) { i ->
            if (i > 0) Thread.sleep(400)
            try {
                val key = AdbKeyStore.get(this)
                return PairingSession(ep.first, ep.second, code, key).run()
            } catch (e: Exception) {
                android.util.Log.e("RootzPair", "pairing attempt ${i + 1} failed", e)
            }
        }
        return null
    }

    override fun onNewIntent(intent: Intent?) {
        super.onNewIntent(intent)
        handlePairIntent(intent)
    }

    /**
     * Automation hook (and future QR/deep-link path):
     *   am start -n com.rootmyandroid.rootz/.MainActivity --es pair_code NNNNNN
     * fills the code and starts pairing immediately, skipping all UI
     * automation latency (the pairing server window is ~37s).
     */
    private fun handlePairIntent(intent: Intent?) {
        val code = intent?.getStringExtra("pair_code") ?: return
        pairInput.setText(code)
        startPairing()
    }

    /** Append a command + its output to the scrollback (terminal style)
     *  and scroll to the bottom. An explicit marker for empty output keeps
     *  silent failures visible (an `ls` that returns nothing MUST still
     *  leave a trace). */
    private fun appendOutput(cmd: String, text: String) {
        output.append("\$ $cmd\n${text.ifEmpty { "(no output)" }}\n\n")
        outputScroll.post { outputScroll.fullScroll(View.FOCUS_DOWN) }
    }

    /**
     * Start (or restart) the relay-DAEMON lane for [account]. The lane
     * runs in RelayService (foreground, survives backgrounding + reboots);
     * status lines come back through RelayBus, receipts go to logcat.
     */
    private fun startRelayDaemon(account: String) {
        // The lane itself runs in RelayService (foreground, START_STICKY,
        // restarted by BootReceiver). The activity only asks for it.
        getSharedPreferences(PREFS_RELAY, MODE_PRIVATE).edit().putString(KEY_ACCOUNT, account).apply()
        relayDisconnect.isEnabled = true
        setPairingQrVisible(false)
        RelayService.start(this)
        refreshSetupState()
    }

    private fun runCommand(cmd: String, silent: Boolean = false) {
        if (cmd.isEmpty()) return
        thread {
            // Prefer wireless ADB (key enrolled via pairing) when the
            // _adb-tls-connect endpoint is up; fall back to the rootd
            // socket (needed for `su` tiers).
            val ep = adbWifi.connectEndpoint
            if (ep != null) {
                try {
                    val r = AdbConnection(ep.first, ep.second, AdbKeyStore.get(this)).runShell(cmd)
                    val model = r.deviceBanner.split(";")
                        .firstOrNull { it.startsWith("ro.product.model=") }
                        ?.substringAfter("=") ?: "device"
                    runOnUiThread {
                        status.text = "ADB: Wireless ($model @ ${ep.first}:${ep.second})"
                        refreshSetupState()
                        if (!silent) appendOutput(cmd, r.output.trim())
                    }
                    return@thread
                } catch (e: Exception) {
                    android.util.Log.e("Rootz", "wireless runCommand failed for '$cmd'", e)
                    runOnUiThread {
                        status.text = "ADB: Wireless Failed"
                        refreshSetupState()
                    }
                }
            }
            val result = try {
                Socket("127.0.0.1", 7357).use { s ->
                    s.soTimeout = 10_000
                    s.getOutputStream().write("$cmd\nexit\n".toByteArray(Charsets.UTF_8))
                    s.getOutputStream().flush()
                    s.getInputStream().readBytes().toString(Charsets.UTF_8)
                }
            } catch (e: Exception) {
                android.util.Log.e("Rootz", "runCommand failed for '$cmd'", e)
                null
            }
            runOnUiThread {
                if (result == null) {
                    status.text = "Daemon: Not Running"
                    if (!silent) appendOutput(cmd, "(daemon not running)")
                } else {
                    val tier = when {
                        result.contains("uid=0(") -> "root"
                        result.contains("uid=2000(") -> "shell"
                        else -> "unknown"
                    }
                    status.text = "Daemon: Connected (Tier: ${tier.replaceFirstChar { it.uppercase() }})"
                    refreshSetupState()
                    if (!silent) appendOutput(cmd, result.trim())
                }
            }
        }
    }


    companion object {
        private const val PREFS_RELAY = "relay"
        private const val KEY_ACCOUNT = "account"
        private const val REQ_POST_NOTIFICATIONS = 1001
    }
}
