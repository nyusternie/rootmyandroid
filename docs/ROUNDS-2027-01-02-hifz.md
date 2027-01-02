# Round 2027-01-02 — Hifz (!62757)

## Pool

- The 1–6 note tier was exhausted first: TAKwave !64902 reviewed and
  dropped at the owner's word ("we really couldn't complete proper
  testing" — no radio hardware, no second station for the acoustic test;
  the report draft was never posted, the app was left installed on
  redfin per the stays-installed rule). TVSRide !65289 needs a TVS
  scooter; TensorIMS !58821 excludes Pixel 5 (Qualcomm); BlueHop !57986
  needs Android 17+ and a second host; withoutings !64011 needs a
  Withings watch; mobileKKM !53724 needs an eKP Kraków account; Get
  NowHere !59760 needs a second peer for its P2P chat. Everything else
  in the top 25 already carried an outside review.
- Eligible finds in the 7–25 note tier with no outside review: AClouDroid
  !65095 (offline demo mode, 16 notes) and Hifz !62757 (23 notes). The
  owner picked Hifz.

## Artifact

- Reference binary: `tmp/binaries/io.github.sigmasd.hifz_701.binary.apk`,
  sha256 `4ff2f82a8e868e5f28b56928da03f6b026256f777c24eb58f8457e92d0ec69c8`
  — equal to the published release APK's hash stated in the MR
  (reproducible build), certificate
  `3eed7d31c088b3af0b25a2c342fff269f89fba13c06a1449923c31ebcbcb1f06` =
  `AllowedAPKSigningKeys`.
- Version 0.7.1 (701), minSdk 28, targetSdk 35, 74,478,487 bytes,
  arm64-v8a only, label حفظ. Permissions: INTERNET, ACCESS_NETWORK_STATE,
  RECORD_AUDIO, MODIFY_AUDIO_SETTINGS, FOREGROUND_SERVICE,
  FOREGROUND_SERVICE_DATA_SYNC, POST_NOTIFICATIONS. Pipeline all green
  (the full fdroid build ran ~2h50m); codequality only info-level.
- Recipe: AntiFeatures NonFreeAssets (King Fahd Complex text/font) +
  NonFreeNet (mp3quran.net); GPL-3.0-or-later.

## Tested on redfin (app left installed)

- First launch on the mushaf (Al-Faatiha, Page 1 · Juz 1), Arabic UI;
  the Language button switched the whole interface to English and back.
- Settings: Riwaya Qalun 'an Nafi' ✓ / Hafs 'an Asim — switching to Hafs
  re-rendered the page in the Hafs text; Whole page in the window ✓ /
  Full size, scrolled; dotted line under words ✓; knock at each mistake
  ✓.
- Page swipe (right, RTL) → Al-Baqara Page 2 · Juz 1.
- Picker/search: `baqara` → 2 Al-Baqara; `100` → 100 Al-Aadiyaat +
  Page 100; tapping Page 100 opened An-Nisaa Page 100 · Juz 5.
- First word and Hidden test modes enabled; Read restores.
- Study: Today (Memorized advanced the new item from Page 1 to Page 2);
  This page (Page 2 · Al-Baqara, "I've memorized this page", Similar
  verses); Mistakes ("None yet…").
- Listen: player (Al-Baqara verse 1, Mahmoud Khalil al-Husary, No
  repeat); Play → Pause, advanced to verse 2; notifications prompt; the
  stream came from cdn.mp3quran.net (PCAPdroid: DNS 53 172 B, HTTPS 443
  12.1 MB).
- Recite: mic prompt; the on-device model followed an al-Husary
  Al-Faatiha recording played through the phone speaker (pushed
  /sdcard/Download/husary-001.mp3, played via Files by Google) — the
  verse indicator reached Al-Faatiha verse 7 ("Catching up with your
  voice…"), then "4 to check".
- Companion panel: "The companion, from your computer" — Tailscale name
  field, Connect, Ask box, Auto/Send (not exercised beyond opening).
- 0 FATAL / 0 ANR for the app (the only FATAL in the buffer belonged to
  app.evonext.debug before install).

## Network

PCAPdroid (unfiltered, VPN, started before installation) showed the
app's external connections only to cdn.mp3quran.net: DNS 53 (172 B) and
HTTPS 443 (12.1 MB) during playback. The app's UI is served from its own
local Node server (loopback); netstats attributes large loopback traffic
to the uid.

## VirusTotal

Hash unknown; the 74 MB APK is over the public API's 32 MB upload limit
(`Request Entity Too Large`). The APK was staged at
`~/Downloads/hifz-0.7.1.apk` for a web-UI upload; the note was posted
with the pending line.

## Note

Note `4620235801` (2027-01-02T15:33:28Z), read-back identical, 5,318
bytes. Every limiting line (companion, recitation check, test modes, network, VT) was approved by the owner ("post it").
