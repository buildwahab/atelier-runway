import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {homedir} from 'node:os'
// Geometry and timing probes start with the outfit settled. The production
// smoke test and the live screen recording exercise the actual entrance.
export function settledURL(look){
  const url=new URL(process.env.ATELIER_URL||'http://127.0.0.1:4827/')
  if(look)url.searchParams.set(look,'')
  url.searchParams.set('still','')
  return url.href
}
export async function launch(extra=[]) {
  const installed = join(homedir(),'AppData/Local/ms-playwright/chromium-1255/chrome-win64/chrome.exe')
  const executablePath=process.env.ATELIER_CHROME || (existsSync(installed)?installed:undefined)
  return chromium.launch({executablePath,channel:'chromium',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist','--disable-background-timer-throttling','--disable-renderer-backgrounding',...extra]})
}
export const renderer = ()=> {
  const gl=document.createElement('canvas').getContext('webgl2')
  return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
}
