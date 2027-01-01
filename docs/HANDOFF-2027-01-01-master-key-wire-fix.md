<!-- docs/HANDOFF-2027-01-01-master-key-wire-fix.md -->
# HANDOFF — 2027-01-01 — the Master Key wire-layer fix (F1–F6) — BOTH twins (web + Android), grounded in the reference protocol facts

**Web:** master `67d805be` (apps/web/src/lib/master-key.ts + scripts/master-key.ts + their tests) — Web CI `53199852719` green + deployed (the earlier `53197563488` was the pre-scrub run; the reference-name scrub rewrote the recent history).
**Android:** branch `concierge-guru-lock` @ `49efc0a7` — build_only `53197972889` green, APK sha256 `33bfb67d…` installed on the Pixel 3.
**Reference:** a public third-party implementation — read-only protocol reference (not vendored; the name is not recorded here per the inspiration-source hygiene law); our code stays ours.

## The review findings (all six verified in our code before the fix)

| # | Was | Now (reference facts) |
|---|---|---|
| F1 | commit `ctl(OP_XFER, [0x03, 0x00, sliceNo, 0,0,0,0,0])` — no partition info | `commitPacket()` → Transmit End (subcmd 3) + SliceCommit: Unified (magic 0) `slice_size, binary_type, device_type, partition_id, is_end_of_file`; LegacyModem (magic 1, proto < 3 && CP) `slice_size, binary_type, device_type, is_end_of_file, reserved 0, partition_id` |
| F2 | slice announce subcmd 1 | Transmit Flash (subcmd 0) then Transmit Slice (subcmd 2, `slice_byte_count` 128 KiB aligned) |
| F3 | session subcmd 2 with the 1 MB value misplaced | Begin `[0x64, 0, 5]` (protocol_version 5); PacketSize `[0x64, 5, 0x100000]` on v2+; Session TotalBytes `[0x64, 2, u64 lo, hi]` announced before flashing |
| F4 | PIT count@8, entries@12 | magic 0x12349876@0, entry_count@4, project_name[8]@8, cpu_bl_id[8]@16, lu_count u16@24, entries@28 (132-byte stride): binary_type@0, device_type@4, partition_id@8, attributes@12, update_attributes@16, start_block@20, block_count@24, file_offset@28, file_size@32, partition_name[32]@36, flash_filename[32]@68, fota_filename[32]@100 |
| F5 | PIT subcmd 0 + monolithic blob | PIT Dump (subcmd 1) → response value = size; per-slice `[0x65, 2, index]` reads 500-byte chunks; trailing empty-packet read; PIT End `[0x65, 3, 0]` |
| F6 | Close only (`[0x67, 0]`) on Reboot | Close (subcmd 0), then RebootDevice (subcmd 1) / RebootDownload (subcmd 2) — best-effort read after |

Plus (grounded in the same reference):
- **ODIN/LOKE handshake** added before the session (send "ODIN", expect "LOKE"; a stale "FAILunknown command" before it is tolerated).
- **PIT size-vs-image check** (MMC 512B / UFS 4096B sectors): an image larger than the boot partition is refused before flashing (web: the acceptFile guard; Android: pickImage guard with `mk_image_too_big_part`).
- Android: flash requires the boot PIT entry (`mk_flash_no_pit`); the commit carries the real partition id/type.
- Session settle delay raised 250 ms → 3000 ms (reference `SESSION_SETUP_DELAY`).
- Chunk frames: `ceil(sliceLen / packet_size)` frames, each packet_size (last zero-padded) — the old extra pad-frame loop removed (matches the reference).

## Tests re-pinned (the old suite pinned the bug)

- Android `__tests__/master-key.test.ts`: the reference PIT fixture (count@4, entries@28, COM_TAR2@8, name@+36, flashFilename@+68), parsePit, pitPartitionSize, sliceAligned, commitPacket (Unified + LegacyModem), openSession (ODIN handshake + Begin proto 5 + PacketSize subcmd 5), readPit (Dump/Slice/End), flashImage (TotalBytes + Flash + Slice + chunks + Unified commit + is_end_of_file), endSession (Close + RebootDevice).
- Web `lib/master-key.test.ts` + `scripts/master-key.test.ts`: the same facts at the page boundary (ODIN handshake, the 1024-byte packets, the commit fields, the PIT size check, the Close+RebootDevice pair).
- Android gates: tsc only the pre-existing `usb-host.ts(264,47)`; jest 23 suites / **421 tests**; eslint 0 errors; gate-10 252/0 dead.
- Web gates (apecsdev VM): astro check 0 errors / 0 warnings; vitest 43 files / **543 tests**; build 1072 pages.

## Device receipts

- Pixel 3 (`8CHX1PEQ1`): the new build (`33bfb67d…`) installed; Master Key screen opens (BETA, 4 steps, Knox truth, Lost & found); CONNECT THE PHONE with no Samsung attached → "No Samsung phone in download mode found — power it off, hold Volume Up + Volume …". No crash.
- **Not verified:** a real Samsung device in download mode (the first S901B still flips the BETA label).

## Still BETA

The BETA banner stays — nothing flips before on-device verification on a real Samsung.
