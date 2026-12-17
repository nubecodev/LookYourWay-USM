import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [react(), tailwindcss(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['icons/icon.svg'],
    manifest: {
      name: 'LookYourWay · USM Sede Viña del Mar', short_name: 'LookYourWay',
      description: 'Mapa 3D y orientación accesible de la USM Sede Viña del Mar',
      start_url: '/', scope: '/', display: 'standalone', lang: 'es-CL',
      background_color: '#f4f7fb', theme_color: '#073b74',
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
      ]
    },
    workbox: { globPatterns: ['**/*.{js,css,html,json,svg,png,webmanifest}'], navigateFallback: '/index.html' }
  })],
  build: {
    chunkSizeWarningLimit: 650,
    rollupOptions: { output: { manualChunks(id) {
      if (id.includes('node_modules/three/')) return 'three'
      if (id.includes('node_modules/react-dom/') || id.includes('node_modules/react/')) return 'react'
      if (id.includes('node_modules/lucide-react/')) return 'icons'
    } } }
  }
})
