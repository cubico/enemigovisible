import { h } from '../dom.js';

/** Marco de foto; mientras carga, o si no hay foto, muestra `alternativa` (número o inicial). */
export function foto(galeria, fotoId, alternativa) {
  const marco = h('div', { class: 'foto' }, h('span', { class: 'foto-vacia', 'aria-hidden': 'true' }, alternativa));
  if (fotoId) {
    galeria.url(fotoId).then((url) => {
      if (url) marco.replaceChildren(h('img', { src: url, alt: '', width: 600, height: 600, decoding: 'async' }));
    });
  }
  return marco;
}
