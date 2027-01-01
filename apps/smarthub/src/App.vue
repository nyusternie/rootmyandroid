<script setup>
// apps/smarthub/src/App.vue — the Smarthub coming-soon splash.
// One centered statement: the brand eyebrow, the big Orbitron headline,
// the short promise, and the way back to rootmyandroid.com.
</script>

<template>
  <main
    class="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-void px-6 py-16 text-center text-white"
  >
    <!-- ambient backdrop: two neon glows + a faint cyan grid -->
    <div aria-hidden="true" class="pointer-events-none absolute inset-0">
      <div
        class="absolute -top-48 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-cyber-cyan/20 blur-[130px] motion-safe:animate-pulse"
      ></div>
      <div
        class="absolute -bottom-56 left-1/4 h-[30rem] w-[30rem] rounded-full bg-cyber-magenta/20 blur-[130px] motion-safe:animate-pulse [animation-delay:2s]"
      ></div>
      <div
        class="absolute inset-0 bg-[linear-gradient(rgba(0,240,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,240,255,0.05)_1px,transparent_1px)] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
      ></div>
    </div>

    <div class="relative flex max-w-5xl flex-col items-center gap-8">
      <p
        class="font-display text-[0.65rem] font-bold tracking-[0.55em] text-cyber-cyan uppercase sm:text-xs"
      >
        Root My Android
      </p>

      <h1
        class="bg-linear-to-r from-cyber-cyan via-white to-cyber-magenta bg-clip-text font-display text-[clamp(3.25rem,14vw,11rem)] leading-[0.95] font-black tracking-tight text-transparent uppercase drop-shadow-[0_0_35px_rgba(0,240,255,0.35)]"
      >
        Coming Soon
      </h1>

      <p class="max-w-md text-pretty text-base text-white/70 sm:text-lg">
        Smarthub is being built. Check back soon.
      </p>

      <a
        href="https://rootmyandroid.com"
        class="font-display text-xs font-bold tracking-[0.3em] text-cyber-yellow uppercase underline decoration-cyber-yellow/40 underline-offset-8 transition-colors hover:text-white hover:decoration-white"
      >
        rootmyandroid.com
      </a>
    </div>
  </main>
</template>
