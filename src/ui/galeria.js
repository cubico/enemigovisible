import { abrirFotos, reducirImagen } from '../store/fotos.js';
import { nuevoId } from '../game/rng.js';

/** Guarda fotos reducidas y entrega sus URL con caché. */
export function crearGaleria(almacen = abrirFotos()) {
  const urls = new Map();
  return {
    async guardar(archivo) {
      const blob = await reducirImagen(archivo);
      const id = nuevoId();
      await almacen.guardar(id, blob);
      return id;
    },
    async url(id) {
      if (!id) return null;
      if (!urls.has(id)) {
        const blob = await almacen.leer(id).catch(() => null);
        urls.set(id, blob ? URL.createObjectURL(blob) : null);
      }
      return urls.get(id);
    },
  };
}
