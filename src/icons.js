// Small, hand-drawn controls. The GitHub mark is used only on the repository link.
const paths = {
  infinite: '<path stroke-width="2.7" d="M12 12 C8 4 2 5.4 2 12 S8 20 12 12 22 4 22 12 16 20 12 12Z"/>',
  skip: '<path d="M4 5 15 12 4 19Z" fill="currentColor"/><path d="M19 5V19"/>',
  search: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M6 10q1-4 4-4"/>',
  code: '<path d="m7 6-5 6 5 6M17 6l5 6-5 6M14 3l-4 18"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.5 2.5Q12 12.4 12 14m0 3h.01"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 7h.01M11 11h1v6h1"/>',
  sound: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM17 9l5 6m0-6-5 6"/>',
  globe:
    '<circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/>',
  star: '<path d="m12 2 3.1 6.5 7.1 1-5.1 5.1 1.2 7-6.3-3.4-6.3 3.4 1.2-7L1.8 9.5l7.1-1z" fill="#ffda54" stroke="#ffda54"/>',
  git: '<path fill="currentColor" stroke="none" d="M12 .3a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.24c-3.34.73-4.04-1.42-4.04-1.42-.55-1.39-1.34-1.76-1.34-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.49 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.12-.3-.54-1.53.12-3.18 0 0 1.01-.32 3.3 1.23a11.4 11.4 0 0 1 6 0c2.28-1.55 3.29-1.23 3.29-1.23.66 1.65.25 2.88.12 3.18a4.6 4.6 0 0 1 1.23 3.22c0 4.61-2.81 5.62-5.49 5.92.43.37.82 1.1.82 2.23v3.3c0 .32.22.7.83.58A12 12 0 0 0 12 .3Z"/>',
  day: '<rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4m8-4v4m-7 8 2.5 2.5L16 13"/>',
  send: '<path d="m2 10 19-8-5.5 20-4.5-8zm9 4L21 2M4 15l-2 2m6 1-3 4"/>',
  reset: '<path d="M3 4v6h6M3 10a9 9 0 1 1 1.7 7"/>',
  undo: '<path d="m8 5-6 6 6 6M2 11h12q6 0 7 7"/>',
  lamp: '<path fill="#ffdc62" d="M9 17h6c.4-3.2 4-4.3 4-8A7 7 0 1 0 5 9c0 3.7 3.6 4.8 4 8Z"/><path d="M10 21h4M10 10l2 2 2-2"/>',
  brain:
    '<path d="M12 6a4 4 0 0 0-7.8 0A5 5 0 0 0 3 14a4 4 0 0 0 2 5 4 4 0 0 0 7-2 4 4 0 0 0 7 2 4 4 0 0 0 2-5 5 5 0 0 0-1.2-8A4 4 0 0 0 12 6v11M4.2 6Q4 9 7 9m12.8-3Q20 9 17 9M3 14h3l1 2m14-2h-3l-1 2"/>',
  link: '<path d="M11 7l2-2a5 5 0 0 1 7 7l-3 3m-4 2-2 2a5 5 0 0 1-7-7l3-3m2 6 6-6"/>',
  play: '<path fill="currentColor" d="M6 4.5q0-2 1.8-.9l13 7.5q1.5.9 0 1.8l-13 7.5Q6 21.5 6 19.5Z"/>',
  next: '<path d="M3 12h18m-7-7 7 7-7 7"/>',
  arrow: '<path d="M5 19 19 5M6 5h13v13"/>',
  bolt: '<path d="M14 2 4 14h7l-1 8 10-12h-7Z" fill="#ffca38"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  ok: '<path d="m4 12 6 6L21 6"/>',
  swap: '<path d="M3 7h17l-4-4m5 14H4l4 4"/>',
  colors:
    '<path d="M21 11a9 9 0 1 0-10 10c5 .5 1-4 4-5 3-1 6 0 6-5Z"/><path d="M6 12h.1M9 7h.1m5 0h.1m2.9 4h.1" stroke-width="3"/>',
  pattern: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="m3 11 8-8M4 20 20 4m-7 17 8-8"/>',
  shapes: '<circle cx="7" cy="7" r="4"/><path d="m17 3 5 9H12zM4 15h7v7H4zm11 3h6m-3-3v6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M15 4V3H3v12h1"/>',
};
export const icon = (name) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="currentColor">${paths[name]}</svg>`;
export const toolIcon = ['shapes', 'colors', 'pattern', 'swap'];
