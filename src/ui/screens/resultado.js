import { h } from '../dom.js';
import * as J from '../../game/partida.js';
import { tarjetaPersona, tarjetaRegalo } from '../components/tarjetas.js';

const RETRASO_REVOCAR_MS = 1000;

function descargarJSON(p) {
  const blob = new Blob([JSON.stringify(J.exportable(p), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const enlace = h('a', { href: url, download: `enemigo-visible-${(p.terminada ?? p.creada).slice(0, 10)}.json` });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), RETRASO_REVOCAR_MS);
}

export function pantallaResultado(ctx) {
  const p = ctx.partidaVista;
  if (!p) {
    return h('main', { class: 'pantalla' }, h('p', { class: 'ayuda' }, 'No hay resultado que mostrar.'),
      h('button', { class: 'boton boton-primario', onClick: () => ctx.ir('inicio') }, 'Inicio'));
  }
  const { reparto, sobrantes } = J.resultado(p);
  return h(
    'main',
    { class: 'pantalla pantalla-resultado' },
    h('h2', { class: 'titulo-pantalla titulo-gigante entra' }, '¡Botín repartido!'),
    h(
      'ol',
      { class: 'lista-resultado' },
      reparto.map(({ persona, regalo }) =>
        h(
          'li',
          { class: 'fila-resultado entra' },
          tarjetaPersona(ctx.galeria, persona, 'mini'),
          h('span', { class: 'flecha', 'aria-label': 'se lleva' }, '→'),
          regalo ? tarjetaRegalo(ctx.galeria, regalo, 'mini') : h('span', {}, '—'),
        ),
      ),
    ),
    sobrantes.length > 0 &&
      h(
        'section',
        { 'aria-labelledby': 'titulo-sobrantes' },
        h('h3', { class: 'subtitulo', id: 'titulo-sobrantes' }, 'Sobrantes'),
        h(
          'ul',
          { class: 'rejilla' },
          sobrantes.map(({ regalo, abierto }) =>
            h('li', { class: 'zona-final' }, tarjetaRegalo(ctx.galeria, regalo, 'mini'), h('span', { class: 'chip' }, abierto ? 'abierto' : 'sin abrir')),
          ),
        ),
      ),
    h(
      'nav',
      { class: 'pie' },
      h('button', { class: 'boton boton-secundario', onClick: () => descargarJSON(p) }, 'Exportar JSON'),
      h('button', { class: 'boton boton-primario', onClick: () => (ctx.partida ? ctx.ir('inicio') : ctx.nuevaPartida()) }, 'Nueva partida'),
    ),
  );
}
