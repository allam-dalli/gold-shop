// frontend/vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // برای دسترسی از شبکه محلی
    allowedHosts: true // به ngrok اجازه اتصال به سرور Vite را می‌دهد[reference:3]
  }
})