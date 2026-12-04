const NOMBRE_BD = 'enemigo-visible';
const ALMACEN = 'fotos';
const LADO_MAX_PX = 600;
const CALIDAD_JPEG = 0.8;

/** Almacén de fotos (Blob) en IndexedDB. `idb` es inyectable para tests. */
export function abrirFotos(idb = globalThis.indexedDB) {
  const bd = new Promise((resolver, rechazar) => {
    if (!idb) {
      rechazar(new Error('Este navegador no permite guardar fotos'));
      return;
    }
    const peticion = idb.open(NOMBRE_BD, 1);
    peticion.onupgradeneeded = () => peticion.result.createObjectStore(ALMACEN);
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => rechazar(peticion.error);
  });
  // El error se entrega en cada operación; esto evita el aviso de promesa rechazada sin capturar.
  bd.catch(() => {});

  const operar = async (modo, accion) => {
    const conexion = await bd;
    return new Promise((resolver, rechazar) => {
      const tx = conexion.transaction(ALMACEN, modo);
      const peticion = accion(tx.objectStore(ALMACEN));
      tx.oncomplete = () => resolver(peticion.result);
      tx.onerror = () => rechazar(tx.error);
      tx.onabort = () => rechazar(tx.error);
    });
  };

  return {
    guardar: (id, datos) => operar('readwrite', (s) => s.put(datos, id)).then(() => id),
    leer: (id) => operar('readonly', (s) => s.get(id)),
    borrar: (id) => operar('readwrite', (s) => s.delete(id)).then(() => undefined),
  };
}

/** Reduce una imagen a `ladoMax` px en su lado mayor y la devuelve como JPEG. Solo en navegador. */
export async function reducirImagen(archivo, ladoMax = LADO_MAX_PX, calidad = CALIDAD_JPEG) {
  const bitmap = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
  const escala = Math.min(1, ladoMax / Math.max(bitmap.width, bitmap.height));
  const lienzo = document.createElement('canvas');
  lienzo.width = Math.round(bitmap.width * escala);
  lienzo.height = Math.round(bitmap.height * escala);
  lienzo.getContext('2d').drawImage(bitmap, 0, 0, lienzo.width, lienzo.height);
  bitmap.close();
  return new Promise((resolver, rechazar) => {
    lienzo.toBlob(
      (blob) => (blob ? resolver(blob) : rechazar(new Error('No se ha podido procesar la foto'))),
      'image/jpeg',
      calidad,
    );
  });
}
