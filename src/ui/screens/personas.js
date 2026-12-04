import { h } from '../dom.js';
import * as J from '../../game/partida.js';
import { foto } from '../components/foto.js';
import { botonFoto } from '../components/foto-input.js';
import { cabecera } from '../components/cabecera.js';
import { inclinacion } from '../components/tarjetas.js';
import { avisar } from '../aviso.js';

const MAX_NOMBRE = 40;
let enfocarNombre = false;

export function pantallaPersonas(ctx) {
  const p = ctx.partida;
  let fotoPendiente = null;

  const campoNombre = h('input', {
    class: 'campo',
    type: 'text',
    name: 'nombre',
    placeholder: 'Nombre de la víctima',
    maxlength: MAX_NOMBRE,
    autocomplete: 'off',
    enterkeyhint: 'done',
    'aria-label': 'Nombre de la persona',
  });
  const estadoFoto = h('span', { class: 'chip' }, 'sin foto');
  if (enfocarNombre) {
    enfocarNombre = false;
    requestAnimationFrame(() => campoNombre.focus());
  }

  const guardarFotoPendiente = async (archivo) => {
    try {
      fotoPendiente = await ctx.galeria.guardar(archivo);
      estadoFoto.textContent = '📸 foto lista';
    } catch {
      avisar('No se ha podido guardar la foto');
    }
  };

  const anadir = (evento) => {
    evento.preventDefault();
    ctx.intentar(() => {
      const nueva = J.anadirPersona(ctx.partida, { nombre: campoNombre.value, fotoId: fotoPendiente });
      enfocarNombre = true;
      ctx.actualizar(nueva);
    });
  };

  const cambiarFoto = (persona) => async (archivo) => {
    let fotoId;
    try {
      fotoId = await ctx.galeria.guardar(archivo);
    } catch {
      avisar('No se ha podido guardar la foto');
      return;
    }
    ctx.intentar(() => ctx.actualizar(J.editarPersona(ctx.partida, persona.id, { fotoId })));
  };

  const renombrar = (persona) => (evento) => {
    const campo = evento.target;
    try {
      ctx.actualizar(J.editarPersona(ctx.partida, persona.id, { nombre: campo.value }));
    } catch (error) {
      campo.value = persona.nombre;
      avisar(error.message);
    }
  };

  const fila = (x) =>
    h(
      'li',
      { style: `--giro:${inclinacion(x.numero)}deg` },
      foto(ctx.galeria, x.fotoId, x.nombre.charAt(0).toUpperCase()),
      h('input', {
        class: 'campo',
        value: x.nombre,
        maxlength: MAX_NOMBRE,
        'aria-label': `Nombre de la persona ${x.numero}`,
        onChange: renombrar(x),
      }),
      botonFoto({ etiqueta: '📷', etiquetaAccesible: `Foto de ${x.nombre}`, alElegir: cambiarFoto(x) }),
      h(
        'button',
        {
          class: 'boton boton-mini boton-peligro',
          'aria-label': `Quitar a ${x.nombre}`,
          onClick: () => ctx.intentar(() => ctx.actualizar(J.quitarPersona(ctx.partida, x.id))),
        },
        '✕',
      ),
    );

  const motivo = J.motivoNoEmpezar(p);
  const empezar = () =>
    ctx.intentar(() => {
      const nueva = J.empezar(ctx.partida);
      ctx.vista = 'juego';
      ctx.actualizar(nueva);
      window.scrollTo({ top: 0 });
    });

  return h(
    'main',
    { class: 'pantalla' },
    cabecera('2 · Personas', `${p.personas.length} víctimas · ${p.regalos.length} regalos`),
    h(
      'form',
      { class: 'alta', onSubmit: anadir },
      campoNombre,
      h(
        'div',
        { class: 'fila-botones' },
        botonFoto({ etiqueta: '📷 Foto', etiquetaAccesible: 'Foto de la nueva persona', alElegir: guardarFotoPendiente }),
        h('button', { class: 'boton boton-primario', type: 'submit' }, '+ Añadir'),
      ),
      estadoFoto,
    ),
    h('ol', { class: 'lista-personas' }, p.personas.map(fila)),
    motivo && h('p', { class: 'aviso-motivo', role: 'status' }, motivo),
    h('button', { class: 'boton boton-primario boton-gigante', disabled: Boolean(motivo), onClick: empezar }, '¡Empezar enemigo visible!'),
    h('nav', { class: 'pie' }, h('button', { class: 'boton boton-secundario', onClick: () => ctx.ir('regalos') }, '← Regalos')),
  );
}
