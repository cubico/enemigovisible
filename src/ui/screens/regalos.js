import { h } from '../dom.js';
import * as J from '../../game/partida.js';
import { foto } from '../components/foto.js';
import { botonFoto } from '../components/foto-input.js';
import { cabecera } from '../components/cabecera.js';
import { inclinacion } from '../components/tarjetas.js';
import { avisar } from '../aviso.js';

export function pantallaRegalos(ctx) {
  const p = ctx.partida;

  /** Guarda la foto y aplica `cambio(fotoId)` sobre la partida vigente en ese momento. */
  const conFoto = (cambio) => async (archivo) => {
    let fotoId;
    try {
      fotoId = await ctx.galeria.guardar(archivo);
    } catch {
      avisar('No se ha podido guardar la foto');
      return;
    }
    ctx.intentar(() => ctx.actualizar(cambio(fotoId)));
  };

  const tarjeta = (r) =>
    h(
      'li',
      { class: 'tarjeta tarjeta-regalo', style: `--giro:${inclinacion(r.numero)}deg` },
      foto(ctx.galeria, r.fotoId, `#${r.numero}`),
      h('span', { class: 'tarjeta-numero' }, `#${r.numero}`),
      h(
        'div',
        { class: 'tarjeta-acciones' },
        botonFoto({
          etiqueta: r.fotoId ? '📷 Cambiar' : '📷 Foto',
          etiquetaAccesible: `Foto del regalo ${r.numero}`,
          alElegir: conFoto((fotoId) => J.editarRegalo(ctx.partida, r.id, { fotoId })),
        }),
        h(
          'button',
          {
            class: 'boton boton-mini boton-peligro',
            'aria-label': `Quitar el regalo ${r.numero}`,
            onClick: () => ctx.intentar(() => ctx.actualizar(J.quitarRegalo(ctx.partida, r.id))),
          },
          '✕',
        ),
      ),
    );

  return h(
    'main',
    { class: 'pantalla' },
    cabecera('1 · Regalos', `${p.regalos.length} ${p.regalos.length === 1 ? 'regalo' : 'regalos'}`),
    h('p', { class: 'ayuda' }, 'Cada regalo recibe un número. La foto es opcional si ya lleva el número pegado.'),
    h(
      'div',
      { class: 'fila-botones' },
      h('button', { class: 'boton boton-primario', onClick: () => ctx.intentar(() => ctx.actualizar(J.anadirRegalo(ctx.partida))) }, '+ Regalo'),
      botonFoto({
        etiqueta: '📷 + Regalo con foto',
        etiquetaAccesible: 'Añadir un regalo con foto',
        alElegir: conFoto((fotoId) => J.anadirRegalo(ctx.partida, { fotoId })),
      }),
    ),
    h('ol', { class: 'rejilla' }, p.regalos.map(tarjeta)),
    h(
      'nav',
      { class: 'pie' },
      h('button', { class: 'boton boton-secundario', onClick: () => ctx.ir('inicio') }, '← Inicio'),
      h('button', { class: 'boton boton-primario', onClick: () => ctx.ir('personas') }, 'Personas →'),
    ),
  );
}
