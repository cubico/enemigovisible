import { h } from '../dom.js';
import { foto } from './foto.js';

/** Inclinación pseudoaleatoria y estable (de -3 a 3 grados) para el aspecto de pegatina. */
export const inclinacion = (n) => ((n * 37) % 7) - 3;

export function tarjetaPersona(galeria, persona, clase = '') {
  return h(
    'div',
    { class: `tarjeta tarjeta-persona ${clase}` },
    foto(galeria, persona.fotoId, persona.nombre.charAt(0).toUpperCase()),
    h('span', { class: 'tarjeta-nombre' }, persona.nombre),
  );
}

export function tarjetaRegalo(galeria, regalo, clase = '') {
  return h(
    'div',
    { class: `tarjeta tarjeta-regalo ${clase}` },
    foto(galeria, regalo.fotoId, `#${regalo.numero}`),
    h('span', { class: 'tarjeta-numero' }, `Regalo #${regalo.numero}`),
  );
}
