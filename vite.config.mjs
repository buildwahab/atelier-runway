import {defineConfig} from 'vite'
import {thermalPlugin} from './tools/thermal.mjs'

export default defineConfig({
  base:'./',
  plugins:[thermalPlugin()],
  server:{port:4827,strictPort:true,watch:{ignored:['**/.work/**','**/docs/checks/**','**/media/**','**/release/**']}},
  build:{
    target:'es2022',
    // Keep the shared WebGL renderer in its own cached chunk (~550 kB).
    chunkSizeWarningLimit:600,
    rolldownOptions:{output:{codeSplitting:{groups:[{name:'three',test:/node_modules[\\/]three[\\/]/}]}}}
  }
})
