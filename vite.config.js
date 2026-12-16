import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Só em desenvolvimento: a página de avaliação salva o resultado em src/avaliacao/resultados.json
const salvarAvaliacao = {
  name: 'salvar-avaliacao',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__salvar-avaliacao', (req, res) => {
      let corpo = ''
      req.on('data', (p) => (corpo += p))
      req.on('end', () => {
        JSON.parse(corpo) // garante que é JSON válido
        writeFileSync(fileURLToPath(new URL('./src/avaliacao/resultados.json', import.meta.url)), corpo + '\n')
        res.end('ok')
      })
    })
  },
}

// Em desenvolvimento, /api vai para o servidor PHP local (php -S localhost:8000 -t .)
export default defineConfig({
  plugins: [react(), salvarAvaliacao],
  base: './',
  server: {
    proxy: { '/api': 'http://localhost:8000' },
  },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        avaliacao: fileURLToPath(new URL('./avaliacao.html', import.meta.url)),
      },
    },
  },
})
