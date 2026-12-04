const DOS_A_LA_32 = 2 ** 32;

/** Número en [0, 1) con calidad criptográfica. */
export function cryptoRandom() {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] / DOS_A_LA_32;
}

/** Fisher–Yates. Devuelve una copia barajada; `random` es inyectable para tests. */
export function barajar(lista, random = cryptoRandom) {
  const copia = [...lista];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

/** `crypto.randomUUID` solo existe en contextos seguros (HTTPS); en http de red local se usa la alternativa. */
export function nuevoId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
