// Ollie the pup. Drawn in code, so there are no image files to load.
// Ollie only appears in the garden and after a word is finished, never
// while the child is reading, building or tracing.
window.TRICKS = [
  { id: 'hop', text: 'Ollie did a big jump!' },
  { id: 'paw', text: 'Ollie gave you a high five!' },
  { id: 'spin', text: 'Ollie did a spin!' },
  { id: 'wag', text: 'Ollie wagged his tail!' },
  { id: 'tilt', text: 'Ollie is listening to you!' }
];
window.pupSvg = function (trick) {
  const fur = '#d9995a', dark = '#b9743a', cream = '#f8e8cc', ink = '#33291c';
  const c = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const el = (x, y, a, b, f) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}"/>`;
  const box = document.createElement('div');
  box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 124" class="pup ${trick ? 'trick-' + trick : ''}" aria-hidden="true">
    ${el(60, 116, 36, 5, 'rgba(60,45,25,.22)')}
    <g class="p-all">
      <g class="p-tail">${c(86, 98, 7, fur)}${c(93, 91, 7.500, fur)}${c(97, 82, 8.500, fur)}</g>
      ${el(60, 93, 25, 22, fur)}${c(38, 104, 10, fur)}${c(82, 104, 10, fur)}
      ${el(60, 92, 13, 16, cream)}${c(52, 82, 6, cream)}${c(60, 80, 6, cream)}${c(68, 82, 6, cream)}
      <rect x="65" y="90" width="13" height="24" rx="6.500" fill="${fur}"/>${el(72, 112, 8.500, 5, cream)}
      <g class="p-head">
        <path d="M42 70q18 11 36 0" fill="none" stroke="#23614a" stroke-width="6" stroke-linecap="round"/>${c(60, 79, 4.500, '#f0bd3a')}
        ${el(60, 47, 27, 25, fur)}
        ${c(46, 27, 8, fur)}${c(55, 22, 9, fur)}${c(65, 22, 9, fur)}${c(74, 27, 8, fur)}
        ${c(34, 38, 9, dark)}${c(28, 48, 10, dark)}${c(29, 60, 10, dark)}${c(35, 68, 7, dark)}
        ${c(86, 38, 9, dark)}${c(92, 48, 10, dark)}${c(91, 60, 10, dark)}${c(85, 68, 7, dark)}
        ${c(53, 60, 9, cream)}${c(67, 60, 9, cream)}${el(60, 63, 9, 7, cream)}
        <path d="M56 65q4 10 8 0z" fill="#e2788a"/>
        <path d="M52 63q4 5 8 0q4 5 8 0" fill="none" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>
        ${el(60, 55, 5, 3.800, ink)}
        ${c(49, 45, 4, ink)}${c(71, 45, 4, ink)}${c(50.500, 43.500, 1.300, '#fff')}${c(72.500, 43.500, 1.300, '#fff')}
      </g>
      <g class="p-paw"><rect x="42" y="90" width="13" height="24" rx="6.500" fill="${fur}"/>${el(48, 112, 8.500, 5, cream)}</g>
    </g></svg>`;
  return box.firstChild;
};
