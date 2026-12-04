import './styles/tokens.css';
import './styles/grafiti.css';
import './styles/animaciones.css';
import { crearPartida, FASES } from './game/partida.js';
import { crearAlmacen } from './store/estado.js';
import { crearGaleria } from './ui/galeria.js';
import { montar } from './ui/dom.js';
import { avisar } from './ui/aviso.js';
import { lanzarConfeti } from './ui/components/confeti.js';
import { pantallaInicio } from './ui/screens/inicio.js';
import { pantallaRegalos } from './ui/screens/regalos.js';
import { pantallaPersonas } from './ui/screens/personas.js';
import { pantallaJuego } from './ui/screens/juego.js';
import { pantallaResultado } from './ui/screens/resultado.js';
import { pantallaHistorico } from './ui/screens/historico.js';

const PANTALLAS = {
  inicio: pantallaInicio,
  regalos: pantallaRegalos,
  personas: pantallaPersonas,
  juego: pantallaJuego,
  resultado: pantallaResultado,
  historico: pantallaHistorico,
};
const AVISO_SIN_GUARDADO = 'Este navegador no deja guardar: si recargas, se perderá la partida.';

const raiz = document.getElementById('app');
const almacen = crearAlmacen();
let avisadoSinGuardado = false;

function comprobarGuardado(ok) {
  if (ok || avisadoSinGuardado) return;
  avisadoSinGuardado = true;
  avisar(AVISO_SIN_GUARDADO);
}

const ctx = {
  almacen,
  galeria: crearGaleria(),
  partida: almacen.cargarActual(),
  partidaVista: null,
  vista: 'inicio',
  renders: 0,

  ir(vista, { partidaVista = null } = {}) {
    this.vista = vista;
    this.partidaVista = partidaVista;
    render();
    window.scrollTo({ top: 0 });
  },

  actualizar(nueva) {
    if (nueva.fase === FASES.FIN) {
      comprobarGuardado(almacen.archivar(nueva));
      this.partida = null;
      lanzarConfeti();
      this.ir('resultado', { partidaVista: nueva });
      return;
    }
    this.partida = nueva;
    comprobarGuardado(almacen.guardarActual(nueva));
    render();
  },

  nuevaPartida() {
    this.vista = 'regalos';
    this.actualizar(crearPartida());
    window.scrollTo({ top: 0 });
  },

  intentar(accion) {
    try {
      accion();
    } catch (error) {
      avisar(error instanceof Error ? error.message : 'Algo ha fallado');
    }
  },
};

function render() {
  ctx.renders += 1;
  montar(raiz, PANTALLAS[ctx.vista](ctx));
}

render();
comprobarGuardado(almacen.disponible);
