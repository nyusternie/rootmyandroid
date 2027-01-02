// apps/smarthub/vite.config.js — the SmartHub build (Vue 3 + Tailwind v4).
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
})
