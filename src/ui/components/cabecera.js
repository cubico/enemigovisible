import { h } from '../dom.js';

export function cabecera(titulo, detalle) {
  return h(
    'header',
    { class: 'cabecera' },
    h('h2', { class: 'titulo-pantalla' }, titulo),
    detalle && h('span', { class: 'chapa' }, detalle),
  );
}
