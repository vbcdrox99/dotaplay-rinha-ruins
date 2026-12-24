import { defineConfig } from 'vite'

export default defineConfig({
  // A página estática da Vercel deve permanecer separada do menu local.
  publicDir: false,
  plugins: [{
    name: 'mapas-em-desenvolvimento',
    apply: 'serve',
    transformIndexHtml(html, ctx) {
      if (ctx.path !== '/' && ctx.path !== '/index.html') return html
      return html
        .replace('./jogar/Gruta.html', './cliente/mapas/gruta-do-colosso/')
        .replace('./jogar/Mare-Cinza.html', './cliente/mapas/mare-cinza/')
    },
  }],
})
