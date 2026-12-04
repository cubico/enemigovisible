import { h, movimientoReducido } from '../dom.js';

const COLORES = ['var(--magenta)', 'var(--amarillo)', 'var(--verde)', 'var(--cian)', 'var(--naranja)'];
const PIEZAS = 90;
const VIDA_MS = 5000;

export function lanzarConfeti() {
  if (movimientoReducido()) return;
  const capa = h('div', { class: 'confeti', 'aria-hidden': 'true' });
  for (let i = 0; i < PIEZAS; i++) {
    const estilo = [
      `left:${Math.random() * 100}%`,
      `background:${COLORES[i % COLORES.length]}`,
      `animation-delay:${(Math.random() * 0.8).toFixed(2)}s`,
      `animation-duration:${(2 + Math.random() * 1.5).toFixed(2)}s`,
      `--giro:${Math.round(Math.random() * 720 - 360)}deg`,
    ].join(';');
    capa.append(h('i', { style: estilo }));
  }
  document.body.append(capa);
  setTimeout(() => capa.remove(), VIDA_MS);
}
