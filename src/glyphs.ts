const paths:Record<string,string>={
  breeze:'M1.5 8.2h12c4.4 0 4.4-6.2.1-6.2-1.8 0-3 1.1-3 2.5M1.5 12H20c3.7 0 3.7-5.5.4-5.5M1.5 15.8H12c4.5 0 4.5 6.2.2 6.2-1.8 0-3.2-1.1-3.2-2.5',
  play:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M10 8l6 4-6 4Z',
  pause:'M8 5v14m8 0V5',
  left:'M15 5l-7 7 7 7',
  right:'M9 5l7 7-7 7',
  compare:'M2 4h20v16H2zM8.66 4v16M15.33 4v16',
  info:'M12 2.3a9.7 9.7 0 1 0 0 19.4 9.7 9.7 0 1 0 0-19.4M12 10.6V17m0-10v.6',
  sliders:'M2 7h5m4 0h11M9 4.6a2.4 2.4 0 1 0 .01 0M2 17h11m4 0h5m-7-2.4a2.4 2.4 0 1 0 .01 0',
  expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  collapse:'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
  plus:'M3 12h18M12 3v18',
  close:'M5 5l14 14M19 5 5 19',
  orbit:'M5.3 7.8C3.2 8.7 2 10 2 11.6c0 2.7 4.6 4.7 10.2 4.7 5.3 0 9.8-2.1 9.8-4.7 0-2.3-3.7-4.2-8.5-4.5m2.6-2.4L13.2 7l2.9 2.7M8.2 19.1l2.8-2.8-2.8-2.8',
  wheel:'M5.7 8.4a6.3 6.3 0 1 1 12.6 0v7.2a6.3 6.3 0 1 1-12.6 0ZM12 6v4',
  hand:'M8 12V3.6a1.6 1.6 0 0 1 3.2 0v7-2.9a1.55 1.55 0 0 1 3.1 0v3.1-2a1.55 1.55 0 0 1 3.1 0v3.1-1.3a1.55 1.55 0 0 1 3.1 0V15c0 4.4-2.6 6.8-6.4 6.8h-1.5a7 7 0 0 1-5-2.1l-4.4-5.9c-1.4-2 .4-3.7 2-2.6L8 13.4Z',
  camera:'M3 6.8h4.2l1.5-2.7h6.6l1.5 2.7H21a1.1 1.1 0 0 1 1.1 1.1v10.7a1.1 1.1 0 0 1-1.1 1.1H3a1.1 1.1 0 0 1-1.1-1.1V7.9A1.1 1.1 0 0 1 3 6.8ZM12 9.1a4 4 0 1 0 .01 0',
  arrow:'M2 12h19m-6-6 6 6-6 6',
  pinch:'M5 11V5h6m8 8v6h-6M5 5l14 14',
}
export function icon(id:string){
  return '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>'
}
export function icons(){
  document.querySelectorAll<HTMLElement>('[data-glyph]').forEach(el=>el.innerHTML=icon(el.dataset.glyph!))
}
