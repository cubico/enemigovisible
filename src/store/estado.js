export const CLAVE_ACTUAL = 'ev:partida-actual';
export const CLAVE_HISTORICO = 'ev:historico';

function localStorageSeguro() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Partida en curso e histórico en `storage` (localStorage por defecto).
 * Si el almacenamiento no está o falla, todo sigue funcionando en memoria y `disponible` pasa a false.
 */
export function crearAlmacen(storage = localStorageSeguro()) {
  let disponible = storage != null;

  const leer = (clave, defecto) => {
    if (!storage) return defecto;
    try {
      const texto = storage.getItem(clave);
      return texto ? JSON.parse(texto) : defecto;
    } catch (error) {
      if (!(error instanceof SyntaxError)) disponible = false;
      return defecto;
    }
  };

  const escribir = (clave, valor) => {
    if (!storage) return false;
    try {
      storage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch {
      disponible = false;
      return false;
    }
  };

  const borrar = (clave) => {
    if (!storage) return;
    try {
      storage.removeItem(clave);
    } catch {
      disponible = false;
    }
  };

  return {
    get disponible() {
      return disponible;
    },
    cargarActual: () => leer(CLAVE_ACTUAL, null),
    guardarActual: (partida) => escribir(CLAVE_ACTUAL, partida),
    historico: () => leer(CLAVE_HISTORICO, []),
    archivar(partida) {
      const resto = leer(CLAVE_HISTORICO, []).filter((p) => p.id !== partida.id);
      const ok = escribir(CLAVE_HISTORICO, [partida, ...resto]);
      borrar(CLAVE_ACTUAL);
      return ok;
    },
  };
}
