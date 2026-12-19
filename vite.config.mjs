import {defineConfig} from 'vite'
export default defineConfig({
  optimizeDeps:{include:['@lezer/highlight','@bjorn3/browser_wasi_shim']},
  build:{target:'es2022',outDir:'dist'},
  server:{host:'0.0.0.0',allowedHosts:true},
  preview:{host:'0.0.0.0',allowedHosts:true}
})
