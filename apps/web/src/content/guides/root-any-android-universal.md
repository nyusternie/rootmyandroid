---
title: How to root any Android phone — the universal procedure
description: The complete decision tree for every Android device — the three unlock routes, which partition to patch, where the image comes from, flashing, verification, and living with root. Honest about every dead end.
published: 2026-12-22
updated: 2026-12-22
---

Rooting is one procedure wearing three different coats. The steps are
always the same — **unlock the bootloader, patch the image your root
manager names, flash it back, verify** — but each manufacturer wraps
those steps in its own unlock route, partition layout, and firmware
source. This guide is the map of what is always true, what varies, and
how to check your own phone instead of guessing. For your specific
model, pair this with our [device pages](/devices/) — every device has
one, with its unlock route and partition facts on record.

## What is always true — the three invariants

1. **The bootloader unlocks first, and the unlock wipes the phone.**
   There is no legitimate route to root past a locked bootloader. The
   wipe is anti-theft by design: an unlocked bootloader lets anyone
   flash anything, so the device refuses to carry your data through it.
2. **You patch the image your root manager names.** Magisk and
   KernelSU both patch **on the phone** — you feed the manager the
   stock image file and it writes a patched copy. What the manager
   patches is the ramdisk, and which partition holds the ramdisk
   depends on your device's generation (Step 3 below).
3. **The patched image matches the installed build exactly.** The
   image you patch must come from the firmware of the **exact build
   number** your phone runs right now (Settings → About phone → Build
   number). A mismatch boots nowhere — and after the unlock wipes the
   phone, that is a bad place to discover it.

**A second path for some phones:** we also build and maintain prebuilt
rooted kernels ourselves — the Pixel 5 kernel is live today, free,
with KernelSU root already integrated, so on that phone you skip the
patching step entirely and boot or flash ours. See [our kernels
page](/kernels), or ask [the Resident Gurus](/resident-gurus) whether
we ship a kernel for your phone — every device that reaches us gets
built.

## Step 1 — Know exactly what you are holding

Three facts decide every branch that follows:

- **The model and codename** — Settings → About phone → Model number.
  Variants matter: the same phone sold through a carrier can have a
  different unlock policy than the unlocked retail unit. Write down the
  exact model string (for example `XT2503` or `Pixel 5`).
- **The build number** — the exact firmware build, from the same
  screen. Every image you download or patch must match it.
- **The Android version** — not for the procedure itself, but because
  it tells you the partition generation (Step 3).

Then check our [device page](/devices/) for your phone — if it lists an
unlock route and a partition map, you have your answers up front.

## Step 2 — Unlock the bootloader (the three routes)

There are exactly three routes, and no device gets a fourth:

### Route A — Direct fastboot unlock (Pixels, OnePlus, most Xiaomi, most Sony, most others)

Reboot to the bootloader (`adb reboot bootloader`, or hold
Power + Volume-Down while the phone restarts). The screen shows the
fastboot menu. Run:

```
fastboot flashing unlock
```

The command returns OKAY immediately — but the **phone** now shows a
physical prompt and waits for you to confirm with the volume keys and
the power button. That on-device prompt is the real gate: the wipe
happens only when you confirm it, on the phone, with your hands.

### Route B — Manufacturer portal unlock (Motorola, Xiaomi account-bound)

Some manufacturers require a key or a wait before the same fastboot
command works:

- **Motorola** — request an unlock key from Motorola's official unlock
  portal with the device ID from `fastboot oem get_unlock_data`. The
  key arrives by email; `fastboot oem unlock <key>` then unlocks.
- **Xiaomi** — the Mi Unlock tool, bound to your Xiaomi account, with
  a waiting period (days to weeks, account-dependent).

The portal step exists so the manufacturer can say yes; the fastboot
step is still the unlock, and the wipe is still the same.

### Route C — Samsung (no fastboot at all)

Samsung devices do not speak fastboot. The flow is: toggle **OEM
unlocking** in Developer options (required, and only possible on a
non-carrier-locked unit), power off, hold **Volume Up + Volume Down**
while plugging in the cable to enter Download mode, then flash with
**Odin** (the de-facto Windows tool) or Heimdall. The patched image is
the **AP** file.

Know the cost up front: unlocking a Samsung **permanently trips the
Knox eFuse** — irreversible, on record inside the phone forever. Some
Samsung features (Samsung Pay, secure folder) refuse to run on a
tripped Knox for good.

### The honest dead ends

- **Huawei** stopped issuing unlock codes in 2018 — post-2018 Huawei
  cannot be legitimately rooted.
- **Carrier-locked units** (many carrier-branded Samsung and Pixel
  variants in the US) ship with the bootloader unlock disabled at the
  carrier's demand. No portal, no key, no route.
- If your phone is in a dead end, it is in a dead end. Any "one-click
  root" app claiming otherwise is a scam, an exploit, or malware — see
  the warning below.

## Step 3 — Get the image to patch (and which partition it is)

This is the fork that bricks careless phones, so check it rather than
guess it. On your computer with the phone connected and USB debugging
on:

```
adb shell ls /dev/block/by-name/
```

Read your own phone's partition map:

- **init_boot is listed** — your device keeps its ramdisk there
  (devices launching with Android 13+: Pixel 7 and newer, most 2023+
  flagships). You will patch **init_boot**.
- **No init_boot** — your device keeps its ramdisk inside
  **boot** (older devices: Pixel 5 and older, most pre-2023 phones).
  You will patch **boot**.

Now the image itself — the stock, unmodified image for your exact
build, from a source that matches your manufacturer:

- **Pixel** — Google's official factory image page, your model and
  exact build.
- **Xiaomi** — the fastboot ROM package for your exact build.
- **Samsung** — the firmware package for your exact model and build
  (the AP file inside is the image Odin flashes).
- **Motorola** — the official firmware package, or the guide for your
  exact model describes the extraction route.

Never take a boot image from a forum post of unknown build, and never
patch a different build's image "because it was close." If a guide for
your phone names a partition your partition map doesn't have, that
guide is for a different device generation — stop and re-check.

## Step 4 — Patch the image on the phone

Push the stock image to the phone and let the manager patch it:

```
adb push boot.img /sdcard/Download/
```

(or `init_boot.img` — whatever your Step 3 map said.) Open the root
manager (Magisk or KernelSU — if it isn't installed yet, get the
official APK from its official source), choose **Patch a file**, select
the image you pushed, and wait. The manager writes a patched copy —
`magisk_patched_<version>_<random>.img` — to the phone's Download
folder. Pull it back to the computer:

```
adb pull /sdcard/Download/magisk_patched_XXXXX_XXXXX.img
```

Patching happens **on the phone** so the manager's keys and the
image's ramdisk stay in one place — never accept a "pre-patched" image
from anyone else.

## Step 5 — Flash it back

Reboot to the bootloader again. Run the pre-flash checklist — every
line, every time:

1. `fastboot getvar product` and `fastboot getvar serialno` — this is
   really your phone.
2. The patched image came from your exact installed build (Step 1's
   build number).
3. Image type and partition name match: `boot`-image →
   `fastboot flash boot`, init_boot-image →
   `fastboot flash init_boot`. On A/B devices (nearly everything
   modern), fastboot targets the current slot by itself — never append
   slot suffixes by hand.
4. The **stock** image from the same firmware package is sitting on
   your computer, ready to reflash — that is your rescue image.
5. No update is pending (Settings → System → System update) and won't
   be installed mid-journey.
6. Battery is above 30%.

Then flash:

```
fastboot flash boot magisk_patched_XXXXX_XXXXX.img
```

(or `fastboot flash init_boot …`). The flash itself takes seconds.
Reboot:

```
fastboot reboot
```

Samsung: this step is Odin flashing the patched AP file in Download
mode — same checklist, same rules.

## Step 6 — First boot and verification

The first boot after flashing a patched image is **slow** — the root
manager completes its installation on that boot, and a further reboot
or two is normal. Do not panic, do not pull the cable, do not reflash
anything while it thinks.

When it's up, verify in this order:

- The root manager's status screen reports **installed** with a
  version — not "N/A", not an error.
- Open a root-asking app (or the manager's own shell test) and confirm
  you get a **superuser request** and can grant it.

That's root. If the manager reports nothing or the phone bootloops:
the rescue image from your firmware package reflashes over the patched
one in seconds (`fastboot flash boot stock.img`, or Odin for Samsung)
— an unlocked bootloader means a bootloop is an annoyance, never a
brick.

## Step 7 — Living with root (the OTA discipline)

- **Updates remove root.** When Android installs an OTA, it replaces
  the patched image with the new build's stock one. After any update,
  re-run this guide from Step 3 with the new build number — the same
  patch-flash cycle, on the new build's image.
- **Pause updates mid-journey.** Never let an update land between
  patching and flashing — that mismatch is the bootloop recipe.
- **Banking apps and Play Integrity.** Some bank apps detect root.
  Managers ship hiding tools (Magisk's DenyList), but detection is a
  cat-and-mouse game — decide what matters more per app, per phone.
- **Root is a responsibility.** When an app asks for superuser, that
  app runs as the phone. Grant it only if you know why. Our
  [free scan](/scan) stays useful after root — it verifies what your
  phone exposes.

## The scam warning — read this part twice

Every "root without a PC", "one-click root any phone", and
"universal root APK" claim falls into one of three buckets: an **exploit**
(root that dies at the next update and opens a permanent security hole),
a **lie** (an app that does nothing but show ads), or **malware**
(your phone, theirs now). Rooting a mainstream phone legitimately
requires the unlock-and-patch procedure in this guide — if a tool
claims to skip it, the tool is the product. This is also why the two
steps that matter most (the unlock and the flash) are physically
gated: the unlock asks for your volume keys on the phone, and the
flash needs your hands on the cable.

## Rolling back

Un-rooting is the same flow in reverse: reflash the **stock** image
from your firmware package over the patched one, reboot, and the
manager's status goes to "not installed." Uninstall the manager APK
afterward and you are stock again. The bootloader stays unlocked —
re-locking it with anything other than a fully stock, matching build
can hard-brick the phone, so if you re-lock, re-lock on stock.
