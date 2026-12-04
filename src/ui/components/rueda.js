import { h, movimientoReducido } from '../dom.js';

const GRADOS_POR_ELEMENTO = 22;
const DISTANCIA_MAX = 3;
/** Tiempo sin eventos de scroll para dar la rueda por parada (sirve también donde no hay `scrollend`). */
const QUIETUD_MS = 160;

/** Selector de rueda con scroll y snap; el elemento centrado es el elegido. */
export function crearRueda(opciones, crearElemento) {
  const elementos = opciones.map((opcion, i) =>
    h('button', { type: 'button', class: 'rueda-item', role: 'option', 'aria-selected': i === 0 ? 'true' : 'false' }, crearElemento(opcion)),
  );
  const lista = h(
    'div',
    { class: 'rueda-lista', role: 'listbox', tabindex: 0, 'aria-label': 'Regalos disponibles' },
    h('div', { class: 'rueda-relleno' }),
    elementos,
    h('div', { class: 'rueda-relleno' }),
  );
  let actual = 0;
  /** Elemento elegido con un toque o una tecla: manda mientras la rueda se desplaza hacia él. */
  let fijado = null;
  let temporizador = null;
  let esperando = [];

  const refrescar = () => {
    const centro = lista.scrollTop + lista.clientHeight / 2;
    let mejor = 0;
    let mejorDistancia = Infinity;
    elementos.forEach((el, i) => {
      const distancia = (el.offsetTop + el.offsetHeight / 2 - centro) / el.offsetHeight;
      const lejania = Math.min(Math.abs(distancia), DISTANCIA_MAX);
      el.style.transform = `perspective(600px) rotateX(${-distancia * GRADOS_POR_ELEMENTO}deg) scale(${1 - lejania * 0.08})`;
      el.style.opacity = String(1 - lejania * 0.25);
      if (Math.abs(distancia) < mejorDistancia) {
        mejorDistancia = Math.abs(distancia);
        mejor = i;
      }
    });
    actual = fijado ?? mejor;
    elementos.forEach((el, i) => el.setAttribute('aria-selected', i === actual ? 'true' : 'false'));
  };

  const alParar = () => {
    temporizador = null;
    fijado = null;
    refrescar();
    esperando.forEach((resolver) => resolver(opciones[actual]));
    esperando = [];
  };

  const centrar = (i) => {
    if (!elementos[i]) return;
    fijado = i;
    refrescar();
    elementos[i].scrollIntoView({ block: 'center', behavior: movimientoReducido() ? 'auto' : 'smooth' });
  };

  let pendiente = false;
  lista.addEventListener('scroll', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(alParar, QUIETUD_MS);
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      refrescar();
    });
  }, { passive: true });
  // Si el dedo vuelve a mover la rueda, deja de mandar el elemento tocado antes.
  lista.addEventListener('pointerdown', () => { fijado = null; });
  lista.addEventListener('wheel', () => { fijado = null; }, { passive: true });
  lista.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowDown') { evento.preventDefault(); centrar(Math.min(actual + 1, elementos.length - 1)); }
    if (evento.key === 'ArrowUp') { evento.preventDefault(); centrar(Math.max(actual - 1, 0)); }
  });
  elementos.forEach((el, i) => el.addEventListener('click', () => centrar(i)));
  requestAnimationFrame(refrescar);

  return {
    el: h('div', { class: 'rueda' }, lista, h('div', { class: 'rueda-marco', 'aria-hidden': 'true' })),
    /** Opción elegida cuando la rueda se para (al instante si ya está quieta). */
    valorFinal: () =>
      temporizador === null
        ? Promise.resolve(opciones[actual])
        : new Promise((resolver) => esperando.push(resolver)),
  };
}
