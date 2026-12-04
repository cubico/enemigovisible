import { h, movimientoReducido } from '../dom.js';

const VUELTAS_MIN = 3;
const ELEMENTOS_MIN_RECORRIDO = 24;
const DURACION_MS = 3600;
const DURACION_REDUCIDA_MS = 250;
const FRENADA = 'cubic-bezier(0.15, 0.85, 0.25, 1)';

/**
 * Rodillo vertical que gira rápido y frena hasta pararse en `destino`.
 * `girar()` necesita que `el` ya esté en el documento (mide la altura de los elementos).
 */
export function crearTragaperras() {
  const tira = h('div', { class: 'tragaperras-tira' }, h('div', { class: 'tragaperras-item' }, h('span', { class: 'interrogante' }, '?')));
  const ventana = h('div', { class: 'tragaperras', role: 'img', 'aria-label': 'Tragaperras' }, tira, h('div', { class: 'tragaperras-brillo', 'aria-hidden': 'true' }));

  async function girar(cantidad, crearElemento, destino) {
    const vueltas = Math.max(VUELTAS_MIN, Math.ceil(ELEMENTOS_MIN_RECORRIDO / cantidad));
    const total = vueltas * cantidad + destino + 1;
    tira.replaceChildren(
      ...Array.from({ length: total }, (_, i) => h('div', { class: 'tragaperras-item' }, crearElemento(i % cantidad))),
    );
    const alto = tira.firstElementChild.getBoundingClientRect().height;
    ventana.classList.remove('parada');
    const animacion = tira.animate(
      [{ transform: 'translateY(0)' }, { transform: `translateY(${-(total - 1) * alto}px)` }],
      { duration: movimientoReducido() ? DURACION_REDUCIDA_MS : DURACION_MS, easing: FRENADA, fill: 'forwards' },
    );
    await animacion.finished;
    ventana.classList.add('parada');
  }

  return { el: ventana, girar };
}
