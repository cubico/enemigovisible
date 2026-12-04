import { h } from '../dom.js';
import { cabecera } from '../components/cabecera.js';

const fechaLarga = (iso) => new Date(iso).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' });

export function pantallaHistorico(ctx) {
  const partidas = ctx.almacen.historico();
  return h(
    'main',
    { class: 'pantalla' },
    cabecera('Partidas anteriores'),
    partidas.length === 0
      ? h('p', { class: 'ayuda' }, 'Todavía no hay ninguna partida terminada.')
      : h(
          'ul',
          { class: 'lista-historico' },
          partidas.map((p) =>
            h(
              'li',
              {},
              h(
                'button',
                { class: 'boton boton-fila', onClick: () => ctx.ir('resultado', { partidaVista: p }) },
                h('span', {}, fechaLarga(p.terminada ?? p.creada)),
                h('span', { class: 'chapa' }, `${p.personas.length} víctimas`),
              ),
            ),
          ),
        ),
    h('nav', { class: 'pie' }, h('button', { class: 'boton boton-secundario', onClick: () => ctx.ir('inicio') }, '← Inicio')),
  );
}
