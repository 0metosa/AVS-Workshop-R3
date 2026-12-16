const shapes={
    create:'<path d="m4 17 1-4L15.8 2.5q1-1 2.2 0l2.1 2.2q1 1 0 2L9 17l-5 1Zm9-12 4.8 4.6M3 21h16"/><path fill="currentColor" stroke="none" transform="translate(5.1 5.2) scale(0.925)" d="M0-4Q.65-.65 4 0Q.65.65 0 4Q-.65.65-4 0Q-.65-.65 0-4Z"/><path fill="currentColor" stroke="none" transform="translate(18.4 15.6) scale(0.925)" d="M0-4Q.65-.65 4 0Q.65.65 0 4Q-.65.65-4 0Q-.65-.65 0-4Z"/>',
    styles:'<path d="M12 3a9.2 9.2 0 1 0 0 18h1a2 2 0 0 0 1.5-3.4c-2.2-2.1-.1-4.3 2.3-4.3H19c4.6 0 3.5-10.3-7-10.3Z"/><circle stroke="none" fill="currentColor" cx="6.9" cy="12.9" r="1.45"/><circle stroke="none" fill="currentColor" cx="9.1" cy="8.4" r="1.45"/><circle stroke="none" fill="currentColor" cx="13.6" cy="7" r="1.34"/><path fill="currentColor" stroke="none" transform="translate(19 18.8) scale(0.975)" d="M0-4Q.65-.65 4 0Q.65.65 0 4Q-.65.65-4 0Q-.65-.65 0-4Z"/>',
    gallery:'<path d="M5.5 6.5h-1A2.5 2.5 0 0 0 2 9v9.5A2.5 2.5 0 0 0 4.5 21h13a2.5 2.5 0 0 0 2.5-2.5v-8M3 17l4.1-4.5 5.8 6.1M11 16l3.2-3.1 5.3 4.9"/><circle stroke="none" fill="currentColor" cx="10.9" cy="9.75" r="1.5"/><path fill="currentColor" stroke="none" transform="translate(17.9 5.8) scale(1.325)" d="M0-4Q.65-.65 4 0Q.65.65 0 4Q-.65.65-4 0Q-.65-.65 0-4Z"/><path fill="currentColor" stroke="none" transform="translate(11.3 4) scale(0.6)" d="M0-4Q.65-.65 4 0Q.65.65 0 4Q-.65.65-4 0Q-.65-.65 0-4Z"/>',
    settings:'<path d="M10.2 3Q12 1 13.8 3l1.7 2 2.6-.2q2.7-.1 2.3 2.6L20 10l1.6 1.6q1.8 1.9-.4 3.5l-2.1 1.4-.2 2.3q-.2 2.7-2.9 2l-2.4-.8-2.1 1.5q-2 1.6-3.3-.7L7 18.4l-2.5-.5q-2.5-.5-1.5-2.9l1-2.5-1.4-2q-1.7-2.5 1-3.4l2.6-.9.6-2.4q.7-2.5 3.4-.8Z"/><circle cx="12" cy="12" r="3.3"/>',
    draw:'<path d="M5 6H3v15h16v-3M8 16v-4L18 2l4 4-10 10Zm7-11 4 4"/><path fill="currentColor" stroke="none" transform="translate(8 5) scale(0.75)" d="M0-4Q.65-.65 4 0Q.65.65 0 4Q-.65.65-4 0Q-.65-.65 0-4Z"/>',
    comic:'<path d="M3 4h18v16H3zM3 11h18M13 11v9M7 7.5h6"/><path fill="currentColor" stroke="none" transform="translate(17.1 15.7) scale(0.775)" d="M0-4Q.65-.65 4 0Q.65.65 0 4Q-.65.65-4 0Q-.65-.65 0-4Z"/>',
    poster:'<path d="M5 3h14q1 0 1 1v16q0 1-1 1H5q-1 0-1-1V4q0-1 1-1ZM8 10v1c0 4.8 8 4.8 8 0v-1q-4-5.8-8 0Zm0 7c1.2-2 6.8-2 8 0"/><g transform="translate(16.2 7.6) scale(0.61)"><path fill="currentColor" stroke="none" d="M-.8-.65C-4.4-4.4-5.6-2.65-4.9.4C-5.65 3.8-3.6 3.9-.8.7Q0 1.55.8.7C3.6 3.9 5.65 3.8 4.9.4C5.6-2.65 4.4-4.4.8-.65Q0-1.55-.8-.65Z"/></g>',
    prompts:'<path d="M4 5h13M4 9h9m-9 4h5m-5 4h4m4 3v-3l7-7 3 3-7 7Z"/><path fill="currentColor" stroke="none" transform="translate(20 5) scale(0.85)" d="M0-4Q.65-.65 4 0Q.65.65 0 4Q-.65.65-4 0Q-.65-.65 0-4Z"/>',
    tasks:'<path d="M6 5.5H5C3.8 5.5 3 6.6 3 8v10.5C3 20 4.3 21 6 21h12c1.7 0 3-1 3-2.5V8a2.3 2.3 0 0 0-2.2-2.5H18M3.5 10l6.9 4.8q1.6 1.3 3.2 0l6.9-4.8"/><g transform="translate(12 5.6) scale(1)"><path fill="currentColor" stroke="none" d="M-.8-.65C-4.4-4.4-5.6-2.65-4.9.4C-5.65 3.8-3.6 3.9-.8.7Q0 1.55.8.7C3.6 3.9 5.65 3.8 4.9.4C5.6-2.65 4.4-4.4.8-.65Q0-1.55-.8-.65Z"/></g><path d="M10.5 7 9 9m4.5-2L15 9"/>',
    close:'<path d="m6 6 12 12M6 18 18 6"/>',
    play:'<path d="m9 5 11 7-11 7Z"/><path d="M4 5v14"/>',
    check:'<path d="m5 12 4 4L19 6"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    back:'<path d="m15.5 5-7 7 7 7"/>',
    save:'<path d="M5 3h12l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8"/>',
    analyze:'<circle cx="10" cy="10" r="6"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
    refresh:'<path d="M20 8V3l-3 3a8 8 0 1 0 3 11M20 8h-5"/>',
    expression:'<circle cx="12" cy="12" r="9"/><path d="M8 10h.1m7.9 0h.1M8 15c2 2 6 2 8 0"/>',
    pose:'<circle cx="13" cy="5" r="2"/><path d="m11 9 4 2 4-3m-8 1-4 4-3-1m8-3 1 7 4 5m-4-5-5 5"/>',
    camera:'<path d="M3 7h4l1.5-3h7L17 7h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 1-2Z"/><circle cx="12" cy="13" r="4"/><circle stroke="none" fill="currentColor" cx="18.8" cy="10" r="0.96"/>',
    environment:'<path d="m3 20 6-10 4 6 3-4 5 8ZM3 20h18"/><circle cx="17" cy="6" r="2"/>',
    lighting:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
    outfit:'<path d="M8 3C7.5 7 6 8.8 4.5 9.5L8 12l-5 7.5q9 3 18 0L16 12l3.5-2.5Q16.5 7 16 3M8 3q4 4 8 0M8 12h8M9.6 14.4l-1.2 3.4m6-3.4 1.2 3.4"/><g transform="translate(12 10) scale(0.7)"><path fill="currentColor" stroke="none" d="M-.8-.65C-4.4-4.4-5.6-2.65-4.9.4C-5.65 3.8-3.6 3.9-.8.7Q0 1.55.8.7C3.6 3.9 5.65 3.8 4.9.4C5.6-2.65 4.4-4.4.8-.65Q0-1.55-.8-.65Z"/></g>',
    accessories:'<path d="m7 3-4 6 9 12 9-12-4-6ZM3 9h18M7 3l5 18 5-18"/>',
    hair:'<path d="M5 19V9a7 7 0 0 1 14 0v10M5 12c2-1 4-4 5-7 1 4 4 6 9 7M8 15c0 6 8 6 8 0"/>',
    materials:'<path d="m4 8 8-5 8 5-8 5ZM4 12l8 5 8-5M4 16l8 5 8-5"/>',
    props:'<path d="m3 7 9-4 9 4v12l-9 3-9-3ZM3 7l9 4 9-4M12 11v11M8 5l9 4"/>',
    style:'<path d="m16 3 5 5-10 10H6v-5Z"/><path d="M3 21h18M14 5l5 5"/>',
    composite:'<rect x="3" y="3" width="12" height="12" rx="2"/><path d="M18 8h3v13H8v-3M8 8h10v10H8Z"/>'
};
export function studioIcon(name){
    if(!Object.hasOwn(shapes,name))throw Error('Unknown studio icon: '+name);
    return '<svg xmlns="http://www.w3.org/2000/svg" class="studio-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+shapes[name]+'</svg>';
}
export function studioIconUrl(name){return 'url("data:image/svg+xml,'+encodeURIComponent(studioIcon(name))+'")';}
