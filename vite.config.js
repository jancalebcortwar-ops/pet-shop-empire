import { defineConfig } from 'vite'

export default defineConfig({
  base: '/pet-shop-empire/',
  build: {
    rolldownOptions: {
      output: {
        // Cache the engine separately when the shop or game logic changes.
        codeSplitting: {
          groups: [
            { name: 'three-core', test: /three\.core\.js$/ },
            { name: 'three-renderer', test: /three\.module\.js$/ },
          ],
        },
      },
    },
  },
})
