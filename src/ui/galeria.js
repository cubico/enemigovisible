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
    /** Cachea la promesa (no la URL) para que N peticiones simultáneas creen una sola URL. */
    url(id) {
      if (!id) return Promise.resolve(null);
      if (!urls.has(id)) {
        const promesa = almacen.leer(id).then((blob) => (blob ? URL.createObjectURL(blob) : null));
        promesa.catch(() => urls.delete(id));
        urls.set(id, promesa);
      }
      return urls.get(id).catch(() => null);
    },
  };
}
