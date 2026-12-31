---
title: Check Your Bootloader Status
description: Find out whether your device's bootloader is locked or unlockable before you attempt to root.
published: 2026-10-16
updated: 2026-12-31
order: 1
---

Before rooting or flashing anything, you need to know whether your bootloader
can be unlocked at all. This takes two minutes and is completely safe.

## Enable Developer Options

1. Open **Settings → About phone**.
2. Tap **Build number** seven times.
3. Enter your PIN when prompted. Developer Options is now enabled.

## Enable OEM Unlocking

1. Go to **Settings → System → Developer options**.
2. Toggle **OEM unlocking** on.

> If the toggle is greyed out or missing, your carrier or manufacturer has
> blocked unlocking. This is common on US carrier models (especially Verizon)
> and on some Huawei/Honor devices. No software trick bypasses a
> carrier-locked bootloader.

## Check via Fastboot

With the device booted into the bootloader (usually **Power + Volume Down**):

```
fastboot oem device-info
```

or on newer devices:

```
fastboot getvar unlocked
```

A `yes`/`unlocked: true` response means the bootloader is already unlocked.
`no` means it's locked — which is normal for a device that hasn't been rooted
yet.

## What This Means for You

- **Unlockable** → proceed with confidence: **[the universal
  guide](/guide/root-any-android-universal)** walks your exact path, and
  **[how-to](/how-to)** indexes everything by device.
- **Locked but unlockable** → unlocking **wipes the device**.
  **[Back up first](/why/complete-backups)** — this is the one step people
  regret skipping.
- **Not unlockable** → your options are limited to exploits (rare, temporary)
  or staying stock.

> **[Run the free scan](/scan)** — it answers this page's question with your
> device's actual state: bootloader status, unlock eligibility, root status,
> and the exact path for your model. On a phone? **[Get the
> app](/downloads)** — it scans on-device.
