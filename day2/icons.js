const icons={
 share:'<path d="M9 8 4 12l5 4M6 12h12M14 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" transform="rotate(90 12 12)"/>',
 book:'<path d="M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1v14"/>',
 clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
 more:'<path stroke-width="3" d="M5 12h.01M12 12h.01M19 12h.01"/>',
 flag:'<path d="M5 22V3m0 1c6-5 9 5 16 0v11c-7 5-10-5-16 0"/>',
 list:'<path d="M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11"/>',
 check:'<path d="m4 12 5 5L20 6"/>',
 x:'<path d="M6 6l12 12M6 18 18 6"/>',
 tip:'<path d="M9 17c0-3-4-4-4-9a7 7 0 0 1 14 0c0 5-4 6-4 9zm1 4h4"/>',
 expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
 help:'<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4 2.8c-1 .4-1 1.2-1 2M12 17h.01"/>',
 saved:'<path d="M12 2 4 5v7q0 6 8 10 8-4 8-10V5zM8 12l3 3 5-6"/>',
 pin:'<path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/>',
 photo:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m2 17 6-6 4 4 3-3 7 6"/><circle cx="16" cy="8" r="1"/>'
};
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[k]+'</svg>'}
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
