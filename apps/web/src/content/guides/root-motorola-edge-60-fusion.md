---
title: How to root the Motorola Edge 60 Fusion
description: The complete procedure for the Edge 60 Fusion (XT2503) — unlock the bootloader through Motorola's official portal, then root by patching the init_boot image with KernelSU or Magisk. Tested on Android 17.
published: 2026-12-22
updated: 2026-12-22
---

The Motorola Edge 60 Fusion (codename **scout**, XT2503) is fully rootable.
The bootloader unlocks through Motorola's own official portal, and rooting
goes through the standard modern route: patch the phone's **init_boot**
image with a root manager and flash it back. No custom recovery is
required — and none is listed for this device, so nothing is lost by
skipping it.

This exact configuration — Android 17, kernel 6.1.157 — is the one this
procedure is proven on: the community-tested Edge 60 Fusion guide ran on
this phone with this kernel, and active LineageOS and crDroid ports for
the platform confirm the bootloader unlocks freely.

## What you need

- A Windows, macOS, or Linux computer with the **fastboot** tool
  (the `platform-tools` package) and a USB cable.
- Battery above 50%.
- The **exact firmware build** your phone runs (Settings → About phone →
  Build number). The image you patch must match it.
- Twenty minutes and the unlock key from Motorola — the request is free
  and the key arrives by email.

## Step 1 — Back up everything

The bootloader unlock in Step 4 **factory-resets the phone**. That is
expected behavior on every Motorola, not a failure. Copy off photos,
documents, and messages, and export your two-factor authentication seeds
before you start — a wiped phone with unexported 2FA can lock you out of
your accounts.

## Step 2 — Enable OEM unlocking

1. Settings → About phone → tap **Build number** seven times.
2. Settings → System → Developer options → toggle **OEM unlocking** on.
3. Connect the phone to your PC and authorize USB debugging.

## Step 3 — Get your unlock data

Boot into the bootloader (Power + Volume Down, or `adb reboot bootloader`),
then:

```
fastboot oem get_unlock_data
```

The phone prints a multi-line string. Copy it — you'll paste it into
Motorola's site in the next step.

## Step 4 — Request the key and unlock

1. Go to Motorola's official bootloader unlock site and sign in with your
   Motorola account (creating one is free).
2. Paste the unlock data string from Step 3.
3. Motorola emails you the unlock key — usually within minutes.
4. With the phone still in the bootloader:

```
fastboot oem unlock YOUR_UNLOCK_KEY
```

The phone wipes and reboots unlocked. Confirm with `fastboot oem
device-info` — **unlocked: true**.

## Step 5 — Get your init_boot image

On the Edge 60 Fusion, the root ramdisk lives in the **init_boot**
partition (the modern Android layout — not the old boot-image method).
Get the init_boot image that matches your exact firmware build: either
extract it from Motorola's firmware package for your build, or dump it
from the phone's active slot directly. The wrong build's image will not
boot — match the build number exactly.

## Step 6 — Patch it

Push the image to the phone and patch it with your root manager —
**KernelSU** or **Magisk**; both patch boot images on-device:

```
adb push init_boot.img /sdcard/
```

- **KernelSU** (the route proven on this exact configuration): the
  manager app installs as an LKM — select the image, patch it, done.
- **Magisk**: Install → Patch a file → select the init_boot image.

We also build prebuilt rooted kernels ourselves — ask [the Resident
Gurus](/resident-gurus) whether we ship one for your phone; every
device that reaches us gets built ([our kernels page](/kernels)).

Either way the manager writes an **init_boot_patched.img** to your
phone's Download folder.

## Step 7 — Flash it

Pull the patched image and flash it back:

```
adb pull /sdcard/Download/init_boot_patched.img
adb reboot bootloader
fastboot flash init_boot init_boot_patched.img
fastboot reboot
```

## Step 8 — Verify

Open the manager app (install the full version from KernelSU or Magisk's
official GitHub releases if the stub didn't survive the wipe). It reports
**installed** with its version — that's root, working.

## After you root

- Never relock the bootloader while a patched image is flashed — that
  combination bricks the device.
- OTA updates stop applying automatically on a patched init_boot; after
  a system update, re-patch the new build's image and flash it again.
- Some banking apps detect root and refuse to run — that is normal, and
  there are standard ways to handle it (see the Magisk and KernelSU
  profiles on this site).
- Your phone's fact page on this site — recovery status, firmware
  notes, related tools — lives at [the Edge 60 Fusion device page](/device/scout/).

## Start from your phone's own facts

The free [browser-based scan](/scan) reads your exact device model,
firmware build, and bootloader state over USB — the facts that decide
which image you need and what your unlock involves.
