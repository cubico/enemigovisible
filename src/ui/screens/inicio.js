import { h } from '../dom.js';
import { FASES } from '../../game/partida.js';

export function pantallaInicio(ctx) {
  const enCurso = Boolean(ctx.partida);
  const continuar = () => ctx.ir(ctx.partida.fase === FASES.CONFIG ? 'regalos' : 'juego');
  const nueva = () => {
    if (enCurso && !confirm('Hay una partida a medias. ¿La abandonamos y empezamos otra?')) return;
    ctx.nuevaPartida();
  };
  return h(
    'main',
    { class: 'pantalla pantalla-inicio' },
    h(
      'h1',
      { class: 'logo' },
      h('span', { class: 'logo-el' }, 'El'),
      h('span', { class: 'logo-enemigo' }, 'enemigo'),
      h('span', { class: 'logo-visible' }, 'visible'),
    ),
    h('p', { class: 'lema' }, 'Regalos horrorosos. Cero piedad.'),
    h(
      'nav',
      { class: 'acciones', 'aria-label': 'Menú principal' },
      enCurso && h('button', { class: 'boton boton-primario boton-gigante', onClick: continuar }, 'Continuar partida'),
      h('button', { class: `boton boton-gigante ${enCurso ? 'boton-verde' : 'boton-primario'}`, onClick: nueva }, 'Nueva partida'),
      h('button', { class: 'boton boton-secundario boton-ancho', onClick: () => ctx.ir('historico') }, 'Partidas anteriores'),
    ),
  );
}
