# El enemigo visible — plan de implementación

> **Para agentes:** SUB-SKILL OBLIGATORIA: usa superpowers:subagent-driven-development (recomendada) o superpowers:executing-plans para ejecutar este plan tarea a tarea. Los pasos usan casillas (`- [ ]`) para seguir el progreso.

**Objetivo:** SPA para móvil y tableta que dirige el juego «El enemigo visible»: alta de regalos y personas con foto, sorteo secreto, turnos con tragaperras, cambios, revancha y resultado guardado.

**Arquitectura:**
- Vite con JavaScript sin framework.
- La lógica del juego son funciones puras e inmutables en `src/game`, con tests.
- La persistencia está en `src/store`: `localStorage` para la partida e IndexedDB para las fotos.
- La interfaz está en `src/ui` y se construye con un helper `h()` que crea nodos DOM. No se usa `innerHTML`, porque los nombres los escribe el usuario.
- Router mínimo en `src/main.js` según `ctx.vista`.

**Stack:** Vite (última versión), Vitest y fake-indexeddb (solo en tests); Google Fonts «Permanent Marker» y «Bangers».

**Spec:** `docs/superpowers/specs/2026-12-04-enemigo-visible-design.md`

**Convenciones:**
- Código, nombres y textos de la interfaz en español.
- Funciones pequeñas y sin mutar: siempre se devuelve una partida nueva.
- Sin `console.log`.
- Commits con el formato `<tipo>: <descripción>` y terminados con la línea `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Mapa de archivos

| Archivo | Responsabilidad |
|---|---|
| `package.json`, `vite.config.js`, `index.html`, `.gitignore` | Proyecto base |
| `src/game/rng.js` | Azar criptográfico, barajado Fisher–Yates, ids |
| `src/game/partida.js` | Modelo y reglas del juego (puras) |
| `src/store/estado.js` | Partida actual e histórico en `localStorage` |
| `src/store/fotos.js` | Fotos en IndexedDB y reducción de imágenes |
| `src/styles/tokens.css`, `grafiti.css`, `animaciones.css` | Aspecto grafitero |
| `src/ui/dom.js` | `h()`, `montar()`, `pausa()` |
| `src/ui/aviso.js` | Avisos flotantes |
| `src/ui/galeria.js` | Guardar fotos y obtener sus URL |
| `src/ui/components/*.js` | foto, botón de foto, tarjetas, cabecera, tragaperras, rueda, selector de cambio, confeti |
| `src/ui/screens/*.js` | inicio, regalos, personas, juego, resultado, histórico |
| `src/main.js` | Contexto de la app y router |
| `tests/*.test.js` | Tests de `game` y `store` |

---

### Tarea 1: Proyecto base

**Archivos:**
- Crear: `package.json`, `vite.config.js`, `index.html`, `.gitignore`, `src/main.js`

- [ ] **Paso 1: crear `package.json`**

```json
{
  "name": "enemigo-visible",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --host",
    "build": "vite build",
    "preview": "vite preview --host",
    "test": "vitest run"
  }
}
```

- [ ] **Paso 2: instalar las dependencias de desarrollo**

Ejecuta: `cd ~/dev/web/enemigo-visible && npm install -D vite@latest vitest@latest fake-indexeddb@latest`
Resultado esperado: se crean `node_modules` y `package-lock.json` sin errores.

- [ ] **Paso 3: crear `vite.config.js`**

```js
import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  test: {
    include: ['tests/**/*.test.js'],
  },
});
```

- [ ] **Paso 4: crear `.gitignore`**

```
node_modules
dist
.DS_Store
```

- [ ] **Paso 5: crear `index.html`**

```html
<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#3a1f1c" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="description" content="El enemigo visible: reparto de regalos horrorosos." />
    <title>El enemigo visible</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Bangers&family=Permanent+Marker&display=swap" rel="stylesheet" />
    <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>💀</text></svg>" />
  </head>
  <body>
    <div id="app"></div>
    <noscript>Activa JavaScript para jugar al enemigo visible.</noscript>
    <script type="module" src="/src/main.js"></script>
  </body>
</html>
```

- [ ] **Paso 6: crear un `src/main.js` provisional**

```js
document.getElementById('app').textContent = 'El enemigo visible';
```

- [ ] **Paso 7: comprobar que compila**

Ejecuta: `npm run build && npx vitest run --passWithNoTests`
Resultado esperado: el build termina con `dist/index.html` creado y Vitest acaba sin fallos.

- [ ] **Paso 8: commit**

```bash
git add package.json package-lock.json vite.config.js .gitignore index.html src/main.js
git commit -m "chore: proyecto base con Vite y Vitest"
```

---

### Tarea 2: Azar y configuración de la partida

**Archivos:**
- Crear: `src/game/rng.js`, `src/game/partida.js`
- Tests: `tests/rng.test.js`, `tests/partida-config.test.js`

- [ ] **Paso 1: escribir `tests/rng.test.js`**

```js
import { describe, it, expect } from 'vitest';
import { barajar, nuevoId } from '../src/game/rng.js';

describe('barajar', () => {
  it('devuelve una permutación sin mutar la lista original', () => {
    const original = [1, 2, 3, 4, 5];
    const barajada = barajar(original);
    expect(original).toEqual([1, 2, 3, 4, 5]);
    expect([...barajada].sort()).toEqual([1, 2, 3, 4, 5]);
  });

  it('con un azar casi 1 conserva el orden (permite tests deterministas)', () => {
    expect(barajar(['a', 'b', 'c'], () => 0.999999)).toEqual(['a', 'b', 'c']);
  });

  it('con un azar 0 rota los elementos', () => {
    expect(barajar(['a', 'b', 'c'], () => 0)).toEqual(['b', 'c', 'a']);
  });

  it('acepta listas vacías', () => {
    expect(barajar([])).toEqual([]);
  });
});

describe('nuevoId', () => {
  it('genera ids distintos', () => {
    const ids = new Set(Array.from({ length: 50 }, nuevoId));
    expect(ids.size).toBe(50);
  });
});
```

- [ ] **Paso 2: escribir `tests/partida-config.test.js`**

```js
import { describe, it, expect } from 'vitest';
import * as J from '../src/game/partida.js';

const TS = '2026-12-24T20:00:00.000Z';
const nueva = () => J.crearPartida({ id: 'partida', ts: TS });

describe('crearPartida', () => {
  it('empieza vacía y en configuración', () => {
    expect(nueva()).toMatchObject({
      id: 'partida', creada: TS, terminada: null, fase: J.FASES.CONFIG,
      regalos: [], personas: [], orden: [], sobrantes: [], abiertos: [], revancha: null,
    });
  });
});

describe('regalos', () => {
  it('numera de forma correlativa', () => {
    let p = nueva();
    p = J.anadirRegalo(p, { id: 'a' });
    p = J.anadirRegalo(p, { id: 'b', fotoId: 'f1' });
    expect(p.regalos).toEqual([
      { id: 'a', numero: 1, fotoId: null },
      { id: 'b', numero: 2, fotoId: 'f1' },
    ]);
  });

  it('renumera al quitar', () => {
    let p = nueva();
    for (const id of ['a', 'b', 'c']) p = J.anadirRegalo(p, { id });
    p = J.quitarRegalo(p, 'a');
    expect(p.regalos.map((r) => [r.id, r.numero])).toEqual([['b', 1], ['c', 2]]);
  });

  it('cambia la foto sin mutar la partida original', () => {
    const p = J.anadirRegalo(nueva(), { id: 'a' });
    const q = J.editarRegalo(p, 'a', { fotoId: 'f9' });
    expect(q.regalos[0].fotoId).toBe('f9');
    expect(p.regalos[0].fotoId).toBeNull();
  });
});

describe('personas', () => {
  it('guarda el nombre sin espacios sobrantes', () => {
    const p = J.anadirPersona(nueva(), { id: 'x', nombre: '  Marta  ' });
    expect(p.personas).toEqual([{ id: 'x', numero: 1, nombre: 'Marta', fotoId: null }]);
  });

  it('rechaza un nombre vacío', () => {
    expect(() => J.anadirPersona(nueva(), { nombre: '   ' })).toThrow('nombre');
  });

  it('edita nombre y foto', () => {
    let p = J.anadirPersona(nueva(), { id: 'x', nombre: 'Marta' });
    p = J.editarPersona(p, 'x', { nombre: 'Marta G.', fotoId: 'f1' });
    expect(p.personas[0]).toEqual({ id: 'x', numero: 1, nombre: 'Marta G.', fotoId: 'f1' });
  });

  it('no deja un nombre vacío al editar', () => {
    const p = J.anadirPersona(nueva(), { id: 'x', nombre: 'Marta' });
    expect(() => J.editarPersona(p, 'x', { nombre: '' })).toThrow('nombre');
  });

  it('renumera al quitar', () => {
    let p = nueva();
    for (const id of ['x', 'y', 'z']) p = J.anadirPersona(p, { id, nombre: id });
    p = J.quitarPersona(p, 'y');
    expect(p.personas.map((x) => [x.id, x.numero])).toEqual([['x', 1], ['z', 2]]);
  });
});

describe('motivoNoEmpezar', () => {
  const con = (nPersonas, nRegalos) => {
    let p = nueva();
    for (let i = 0; i < nRegalos; i++) p = J.anadirRegalo(p);
    for (let i = 0; i < nPersonas; i++) p = J.anadirPersona(p, { nombre: `P${i}` });
    return p;
  };

  it('pide al menos 2 personas', () => {
    expect(J.motivoNoEmpezar(con(1, 3))).toMatch(/2 personas/);
  });

  it('pide al menos tantos regalos como personas', () => {
    expect(J.motivoNoEmpezar(con(3, 2))).toMatch(/Faltan regalos/);
  });

  it('deja empezar con los mismos o más regalos', () => {
    expect(J.motivoNoEmpezar(con(3, 3))).toBeNull();
    expect(J.motivoNoEmpezar(con(3, 5))).toBeNull();
  });
});
```

- [ ] **Paso 3: ejecutar los tests y verlos fallar**

Ejecuta: `npx vitest run`
Resultado esperado: FAIL, porque no se encuentran los módulos `../src/game/rng.js` y `../src/game/partida.js`.

- [ ] **Paso 4: crear `src/game/rng.js`**

```js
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
```

- [ ] **Paso 5: crear `src/game/partida.js` (parte de configuración)**

```js
import { barajar, cryptoRandom, nuevoId } from './rng.js';

export const FASES = Object.freeze({
  CONFIG: 'config',
  PERSONA: 'persona',
  REGALO: 'regalo',
  DECISION: 'decision',
  REVANCHA: 'revancha',
  FIN: 'fin',
});

const MIN_PERSONAS = 2;

const ahoraISO = () => new Date().toISOString();
const renumerar = (lista) => lista.map((x, i) => ({ ...x, numero: i + 1 }));

function exigirFase(p, ...fases) {
  if (!fases.includes(p.fase)) throw new Error(`Acción no válida en la fase «${p.fase}»`);
}

function limpiarNombre(nombre) {
  const limpio = String(nombre ?? '').trim();
  if (!limpio) throw new Error('La persona necesita un nombre');
  return limpio;
}

export function crearPartida({ id = nuevoId(), ts = ahoraISO() } = {}) {
  return {
    id,
    creada: ts,
    terminada: null,
    regalos: [],
    personas: [],
    orden: [],
    asignacion: {},
    sobrantes: [],
    turno: 0,
    fase: FASES.CONFIG,
    abiertos: [],
    revancha: null,
    historial: [],
  };
}

export function anadirRegalo(p, { id = nuevoId(), fotoId = null } = {}) {
  exigirFase(p, FASES.CONFIG);
  return { ...p, regalos: renumerar([...p.regalos, { id, numero: 0, fotoId }]) };
}

export function editarRegalo(p, id, { fotoId }) {
  exigirFase(p, FASES.CONFIG);
  return { ...p, regalos: p.regalos.map((r) => (r.id === id ? { ...r, fotoId } : r)) };
}

export function quitarRegalo(p, id) {
  exigirFase(p, FASES.CONFIG);
  return { ...p, regalos: renumerar(p.regalos.filter((r) => r.id !== id)) };
}

export function anadirPersona(p, { nombre, id = nuevoId(), fotoId = null }) {
  exigirFase(p, FASES.CONFIG);
  const persona = { id, numero: 0, nombre: limpiarNombre(nombre), fotoId };
  return { ...p, personas: renumerar([...p.personas, persona]) };
}

export function editarPersona(p, id, { nombre, fotoId } = {}) {
  exigirFase(p, FASES.CONFIG);
  return {
    ...p,
    personas: p.personas.map((x) => {
      if (x.id !== id) return x;
      return {
        ...x,
        ...(nombre !== undefined && { nombre: limpiarNombre(nombre) }),
        ...(fotoId !== undefined && { fotoId }),
      };
    }),
  };
}

export function quitarPersona(p, id) {
  exigirFase(p, FASES.CONFIG);
  return { ...p, personas: renumerar(p.personas.filter((x) => x.id !== id)) };
}

/** Texto con el motivo por el que no se puede empezar, o `null` si se puede. */
export function motivoNoEmpezar(p) {
  if (p.personas.length < MIN_PERSONAS) return `Hacen falta al menos ${MIN_PERSONAS} personas`;
  if (p.regalos.length < p.personas.length) {
    return `Faltan regalos: hay ${p.regalos.length} para ${p.personas.length} personas`;
  }
  return null;
}
```

(`barajar` y `cryptoRandom` se importan ya, aunque no se usan hasta la tarea 3.)

- [ ] **Paso 6: ejecutar los tests y verlos pasar**

Ejecuta: `npx vitest run`
Resultado esperado: PASS en `tests/rng.test.js` y `tests/partida-config.test.js`.

- [ ] **Paso 7: commit**

```bash
git add src/game tests
git commit -m "feat: azar y configuración de regalos y personas"
```

---

### Tarea 3: Reglas del juego (turnos, cambios, revancha, resultado)

**Archivos:**
- Modificar: `src/game/partida.js`. Se añaden al final las funciones del paso 3.
- Tests: `tests/partida-juego.test.js`

- [ ] **Paso 1: escribir `tests/partida-juego.test.js`**

```js
import { describe, it, expect } from 'vitest';
import * as J from '../src/game/partida.js';

const TS = '2026-12-24T20:00:00.000Z';
const sinBarajar = () => 0.999999;

function preparada(nPersonas, nRegalos) {
  let p = J.crearPartida({ id: 'partida', ts: TS });
  for (let i = 1; i <= nRegalos; i++) p = J.anadirRegalo(p, { id: `r${i}` });
  for (let i = 1; i <= nPersonas; i++) p = J.anadirPersona(p, { id: `p${i}`, nombre: `Persona ${i}` });
  return p;
}
const abrir = (p) => J.abrirRegalo(J.revelarPersona(p), TS);
const turnoAceptando = (p) => J.aceptar(abrir(p), TS);

describe('empezar', () => {
  it('sortea el orden y asigna un regalo a cada persona', () => {
    const p = J.empezar(preparada(3, 3), sinBarajar);
    expect(p.fase).toBe(J.FASES.PERSONA);
    expect(p.turno).toBe(0);
    expect(p.orden).toEqual(['p1', 'p2', 'p3']);
    expect(p.asignacion).toEqual({ p1: 'r1', p2: 'r2', p3: 'r3' });
    expect(p.sobrantes).toEqual([]);
  });

  it('deja los regalos de más como sobrantes sin abrir', () => {
    const p = J.empezar(preparada(2, 4), sinBarajar);
    expect(p.sobrantes).toEqual([
      { regaloId: 'r3', abierto: false },
      { regaloId: 'r4', abierto: false },
    ]);
  });

  it('con azar real el orden es una permutación y no se repiten regalos', () => {
    const p = J.empezar(preparada(5, 7));
    expect([...p.orden].sort()).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    const asignados = Object.values(p.asignacion);
    expect(new Set(asignados).size).toBe(5);
    expect(new Set([...asignados, ...p.sobrantes.map((s) => s.regaloId)]).size).toBe(7);
  });

  it('no deja empezar con menos regalos que personas', () => {
    expect(() => J.empezar(preparada(3, 2))).toThrow('Faltan regalos');
  });

  it('bloquea la configuración una vez empezada', () => {
    const p = J.empezar(preparada(2, 2), sinBarajar);
    expect(() => J.anadirRegalo(p)).toThrow('fase');
    expect(() => J.anadirPersona(p, { nombre: 'X' })).toThrow('fase');
  });
});

describe('turnos', () => {
  it('revela la persona, abre su regalo y lo marca como abierto', () => {
    let p = J.empezar(preparada(3, 3), sinBarajar);
    p = J.revelarPersona(p);
    expect(p.fase).toBe(J.FASES.REGALO);
    p = J.abrirRegalo(p, TS);
    expect(p.fase).toBe(J.FASES.DECISION);
    expect(p.abiertos).toEqual(['r1']);
    expect(p.historial).toEqual([{ tipo: 'abre', personaId: 'p1', regaloId: 'r1', ts: TS }]);
  });

  it('el primer turno no puede cambiar', () => {
    const p = abrir(J.empezar(preparada(3, 3), sinBarajar));
    expect(J.puedeCambiar(p)).toBe(false);
    expect(() => J.cambiar(p, 'p2', TS)).toThrow('no puede cambiar');
  });

  it('aceptar pasa a la siguiente persona', () => {
    const p = turnoAceptando(J.empezar(preparada(3, 3), sinBarajar));
    expect(p.turno).toBe(1);
    expect(p.fase).toBe(J.FASES.PERSONA);
    expect(J.personaActualId(p)).toBe('p2');
  });

  it('solo ofrece regalos ya abiertos de otras personas', () => {
    const p = abrir(turnoAceptando(J.empezar(preparada(3, 3), sinBarajar)));
    expect(J.puedeCambiar(p)).toBe(true);
    expect(J.opcionesCambio(p)).toEqual([{ personaId: 'p1', regaloId: 'r1' }]);
    expect(() => J.cambiar(p, 'p3', TS)).toThrow('ya abierto');
  });

  it('cambiar intercambia los regalos y avanza', () => {
    const p = J.cambiar(abrir(turnoAceptando(J.empezar(preparada(3, 3), sinBarajar))), 'p1', TS);
    expect(p.asignacion).toMatchObject({ p1: 'r2', p2: 'r1' });
    expect(p.turno).toBe(2);
    expect(p.historial.at(-1)).toEqual({ tipo: 'cambio', personaId: 'p2', conPersonaId: 'p1', ts: TS });
  });

  it('sin regalos de más, el último turno termina la partida', () => {
    const p = turnoAceptando(turnoAceptando(J.empezar(preparada(2, 2), sinBarajar)));
    expect(p.fase).toBe(J.FASES.FIN);
    expect(p.terminada).toBe(TS);
  });

  it('las acciones fuera de su fase fallan', () => {
    const p = J.empezar(preparada(2, 2), sinBarajar);
    expect(() => J.abrirRegalo(p, TS)).toThrow('fase');
    expect(() => J.aceptar(p, TS)).toThrow('fase');
  });
});

describe('revancha', () => {
  const enRevancha = () => turnoAceptando(turnoAceptando(J.empezar(preparada(2, 4), sinBarajar)));
  const sorteada = () => J.sortearRevancha(enRevancha(), { random: () => 0, ts: TS });

  it('con regalos de más, al acabar vuelve la primera persona', () => {
    const p = enRevancha();
    expect(p.fase).toBe(J.FASES.REVANCHA);
    expect(J.personaActualId(p)).toBe('p1');
    expect(p.revancha).toBeNull();
    expect(J.sobrantesSinAbrir(p)).toEqual(['r3', 'r4']);
  });

  it('sortea un sobrante sin abrir y lo marca como abierto', () => {
    const p = J.sortearRevancha(enRevancha(), { random: () => 0.99, ts: TS });
    expect(p.revancha).toEqual({ regaloId: 'r4' });
    expect(p.sobrantes).toEqual([
      { regaloId: 'r3', abierto: false },
      { regaloId: 'r4', abierto: true },
    ]);
    expect(p.abiertos).toContain('r4');
    expect(() => J.sortearRevancha(p, { ts: TS })).toThrow('ya está sorteada');
  });

  it('«nuevo»: se queda el sorteado y el suyo pasa a sobrante abierto', () => {
    const p = J.resolverRevancha(sorteada(), 'nuevo', { ts: TS });
    expect(p.fase).toBe(J.FASES.FIN);
    expect(p.asignacion.p1).toBe('r3');
    expect(p.sobrantes).toEqual([
      { regaloId: 'r1', abierto: true },
      { regaloId: 'r4', abierto: false },
    ]);
  });

  it('«mio»: conserva el suyo y el sorteado queda como sobrante abierto', () => {
    const p = J.resolverRevancha(sorteada(), 'mio', { ts: TS });
    expect(p.asignacion.p1).toBe('r1');
    expect(p.sobrantes).toEqual([
      { regaloId: 'r3', abierto: true },
      { regaloId: 'r4', abierto: false },
    ]);
  });

  it('«cambio»: intercambia el suyo con otra persona', () => {
    const p = J.resolverRevancha(sorteada(), 'cambio', { otraPersonaId: 'p2', ts: TS });
    expect(p.asignacion).toMatchObject({ p1: 'r2', p2: 'r1' });
    expect(p.sobrantes[0]).toEqual({ regaloId: 'r3', abierto: true });
  });

  it('no deja resolver sin sortear ni cambiar consigo misma', () => {
    expect(() => J.resolverRevancha(enRevancha(), 'mio', { ts: TS })).toThrow('sortear');
    expect(() => J.resolverRevancha(sorteada(), 'cambio', { otraPersonaId: 'p1', ts: TS })).toThrow('otra persona');
    expect(() => J.resolverRevancha(sorteada(), 'otra-cosa', { ts: TS })).toThrow('desconocida');
  });
});

describe('resultado', () => {
  it('lista las personas por número con su regalo final, los sobrantes y el exportable', () => {
    let p = J.empezar(preparada(2, 3), sinBarajar);
    p = turnoAceptando(p);
    p = J.cambiar(abrir(p), 'p1', TS);
    p = J.resolverRevancha(J.sortearRevancha(p, { random: () => 0, ts: TS }), 'mio', { ts: TS });

    const { reparto, sobrantes } = J.resultado(p);
    expect(reparto.map(({ persona, regalo }) => [persona.nombre, regalo.numero])).toEqual([
      ['Persona 1', 2],
      ['Persona 2', 1],
    ]);
    expect(sobrantes.map(({ regalo, abierto }) => [regalo.numero, abierto])).toEqual([[3, true]]);
    expect(J.exportable(p)).toMatchObject({
      id: 'partida',
      reparto: [
        { persona: 'Persona 1', numeroPersona: 1, regalo: 2 },
        { persona: 'Persona 2', numeroPersona: 2, regalo: 1 },
      ],
      sobrantes: [{ regalo: 3, abierto: true }],
      cambios: [{ persona: 'Persona 2', con: 'Persona 1', ts: TS }],
    });
  });
});
```

- [ ] **Paso 2: ejecutar los tests y verlos fallar**

Ejecuta: `npx vitest run tests/partida-juego.test.js`
Resultado esperado: FAIL con `J.empezar is not a function`.

- [ ] **Paso 3: completar `src/game/partida.js`**

Añade al final del archivo:

```js
// ── Consultas ────────────────────────────────────────────────────────────────

export const hayRegalosDeMas = (p) => p.regalos.length > p.personas.length;
export const regalosDeMas = (p) => Math.max(0, p.regalos.length - p.personas.length);
export const buscarPersona = (p, id) => p.personas.find((x) => x.id === id) ?? null;
export const buscarRegalo = (p, id) => p.regalos.find((r) => r.id === id) ?? null;
export const puedeCambiar = (p) => p.fase === FASES.DECISION && p.turno > 0;
export const sobrantesSinAbrir = (p) => p.sobrantes.filter((s) => !s.abierto).map((s) => s.regaloId);

/** En la revancha juega la primera persona; en el resto, la del turno. */
export function personaActualId(p) {
  return p.fase === FASES.REVANCHA ? p.orden[0] : p.orden[p.turno];
}

/** Regalos por los que puede cambiar la persona actual: los ya abiertos de otras personas. */
export function opcionesCambio(p) {
  exigirFase(p, FASES.DECISION, FASES.REVANCHA);
  const actual = personaActualId(p);
  const yaAbrieron = p.fase === FASES.REVANCHA ? p.orden : p.orden.slice(0, p.turno);
  return yaAbrieron
    .filter((id) => id !== actual)
    .map((personaId) => ({ personaId, regaloId: p.asignacion[personaId] }));
}

// ── Transiciones ─────────────────────────────────────────────────────────────

const intercambiar = (asignacion, a, b) => ({ ...asignacion, [a]: asignacion[b], [b]: asignacion[a] });
const terminar = (p, ts) => ({ ...p, fase: FASES.FIN, terminada: ts });

function avanzar(p, ts) {
  const turno = p.turno + 1;
  if (turno < p.orden.length) return { ...p, turno, fase: FASES.PERSONA };
  if (hayRegalosDeMas(p)) return { ...p, turno, fase: FASES.REVANCHA };
  return terminar(p, ts);
}

/** Sortea en secreto el orden de las personas y el reparto de regalos. */
export function empezar(p, random = cryptoRandom) {
  exigirFase(p, FASES.CONFIG);
  const motivo = motivoNoEmpezar(p);
  if (motivo) throw new Error(motivo);
  const orden = barajar(p.personas.map((x) => x.id), random);
  const regalos = barajar(p.regalos.map((r) => r.id), random);
  return {
    ...p,
    orden,
    asignacion: Object.fromEntries(orden.map((personaId, i) => [personaId, regalos[i]])),
    sobrantes: regalos.slice(orden.length).map((regaloId) => ({ regaloId, abierto: false })),
    turno: 0,
    fase: FASES.PERSONA,
  };
}

export function revelarPersona(p) {
  exigirFase(p, FASES.PERSONA);
  return { ...p, fase: FASES.REGALO };
}

export function abrirRegalo(p, ts = ahoraISO()) {
  exigirFase(p, FASES.REGALO);
  const personaId = personaActualId(p);
  const regaloId = p.asignacion[personaId];
  return {
    ...p,
    fase: FASES.DECISION,
    abiertos: [...p.abiertos, regaloId],
    historial: [...p.historial, { tipo: 'abre', personaId, regaloId, ts }],
  };
}

export function aceptar(p, ts = ahoraISO()) {
  exigirFase(p, FASES.DECISION);
  return avanzar(p, ts);
}

export function cambiar(p, otraPersonaId, ts = ahoraISO()) {
  exigirFase(p, FASES.DECISION);
  if (!puedeCambiar(p)) throw new Error('Este turno no puede cambiar de regalo');
  if (!opcionesCambio(p).some((o) => o.personaId === otraPersonaId)) {
    throw new Error('Solo se puede cambiar por un regalo ya abierto');
  }
  const personaId = personaActualId(p);
  return avanzar(
    {
      ...p,
      asignacion: intercambiar(p.asignacion, personaId, otraPersonaId),
      historial: [...p.historial, { tipo: 'cambio', personaId, conPersonaId: otraPersonaId, ts }],
    },
    ts,
  );
}

export function sortearRevancha(p, { random = cryptoRandom, ts = ahoraISO() } = {}) {
  exigirFase(p, FASES.REVANCHA);
  if (p.revancha) throw new Error('La revancha ya está sorteada');
  const candidatos = sobrantesSinAbrir(p);
  const regaloId = candidatos[Math.floor(random() * candidatos.length)];
  return {
    ...p,
    revancha: { regaloId },
    abiertos: [...p.abiertos, regaloId],
    sobrantes: p.sobrantes.map((s) => (s.regaloId === regaloId ? { ...s, abierto: true } : s)),
    historial: [...p.historial, { tipo: 'revancha', personaId: p.orden[0], regaloId, ts }],
  };
}

/** opcion: 'nuevo' (se queda el sorteado), 'mio' (conserva el suyo) o 'cambio' (con otra persona). */
export function resolverRevancha(p, opcion, { otraPersonaId, ts = ahoraISO() } = {}) {
  exigirFase(p, FASES.REVANCHA);
  if (!p.revancha) throw new Error('Primero hay que sortear la revancha');
  const primera = p.orden[0];
  const mio = p.asignacion[primera];
  const nuevo = p.revancha.regaloId;

  if (opcion === 'mio') return terminar(p, ts);
  if (opcion === 'nuevo') {
    return terminar(
      {
        ...p,
        asignacion: { ...p.asignacion, [primera]: nuevo },
        sobrantes: p.sobrantes.map((s) => (s.regaloId === nuevo ? { regaloId: mio, abierto: true } : s)),
      },
      ts,
    );
  }
  if (opcion === 'cambio') {
    if (!opcionesCambio(p).some((o) => o.personaId === otraPersonaId)) {
      throw new Error('Solo se puede cambiar con otra persona');
    }
    return terminar(
      {
        ...p,
        asignacion: intercambiar(p.asignacion, primera, otraPersonaId),
        historial: [...p.historial, { tipo: 'cambio', personaId: primera, conPersonaId: otraPersonaId, ts }],
      },
      ts,
    );
  }
  throw new Error(`Opción de revancha desconocida: ${opcion}`);
}

// ── Resultado ────────────────────────────────────────────────────────────────

export function resultado(p) {
  return {
    reparto: [...p.personas]
      .sort((a, b) => a.numero - b.numero)
      .map((persona) => ({ persona, regalo: buscarRegalo(p, p.asignacion[persona.id]) })),
    sobrantes: p.sobrantes.map((s) => ({ regalo: buscarRegalo(p, s.regaloId), abierto: s.abierto })),
  };
}

/** Datos para descargar en JSON (sin fotos). */
export function exportable(p) {
  const { reparto, sobrantes } = resultado(p);
  return {
    id: p.id,
    creada: p.creada,
    terminada: p.terminada,
    reparto: reparto.map(({ persona, regalo }) => ({
      persona: persona.nombre,
      numeroPersona: persona.numero,
      regalo: regalo?.numero ?? null,
    })),
    sobrantes: sobrantes.map(({ regalo, abierto }) => ({ regalo: regalo?.numero ?? null, abierto })),
    cambios: p.historial
      .filter((h) => h.tipo === 'cambio')
      .map((h) => ({
        persona: buscarPersona(p, h.personaId)?.nombre ?? null,
        con: buscarPersona(p, h.conPersonaId)?.nombre ?? null,
        ts: h.ts,
      })),
  };
}
```

- [ ] **Paso 4: ejecutar todos los tests y verlos pasar**

Ejecuta: `npx vitest run`
Resultado esperado: PASS en todos los archivos.

- [ ] **Paso 5: commit**

```bash
git add src/game tests
git commit -m "feat: reglas del juego, cambios, revancha y resultado"
```

---

### Tarea 4: Persistencia

**Archivos:**
- Crear: `src/store/estado.js`, `src/store/fotos.js`
- Tests: `tests/estado.test.js`, `tests/fotos.test.js`

- [ ] **Paso 1: escribir `tests/estado.test.js`**

```js
import { describe, it, expect } from 'vitest';
import { crearAlmacen, CLAVE_ACTUAL } from '../src/store/estado.js';

function storageFalso() {
  const datos = new Map();
  return {
    getItem: (k) => (datos.has(k) ? datos.get(k) : null),
    setItem: (k, v) => { datos.set(k, String(v)); },
    removeItem: (k) => { datos.delete(k); },
  };
}
const storageRoto = {
  getItem() { throw new Error('bloqueado'); },
  setItem() { throw new Error('lleno'); },
  removeItem() { throw new Error('bloqueado'); },
};
const partida = (id) => ({ id, fase: 'config', regalos: [] });

describe('crearAlmacen', () => {
  it('guarda y recupera la partida actual', () => {
    const almacen = crearAlmacen(storageFalso());
    expect(almacen.cargarActual()).toBeNull();
    expect(almacen.guardarActual(partida('x'))).toBe(true);
    expect(almacen.cargarActual()).toEqual(partida('x'));
    expect(almacen.disponible).toBe(true);
  });

  it('archivar la pone la primera del histórico y borra la actual', () => {
    const almacen = crearAlmacen(storageFalso());
    almacen.archivar(partida('a'));
    almacen.guardarActual(partida('b'));
    expect(almacen.archivar(partida('b'))).toBe(true);
    expect(almacen.historico().map((p) => p.id)).toEqual(['b', 'a']);
    expect(almacen.cargarActual()).toBeNull();
  });

  it('archivar dos veces la misma partida no la duplica', () => {
    const almacen = crearAlmacen(storageFalso());
    almacen.archivar(partida('a'));
    almacen.archivar(partida('a'));
    expect(almacen.historico()).toHaveLength(1);
  });

  it('ignora un JSON corrupto sin dejar de estar disponible', () => {
    const storage = storageFalso();
    storage.setItem(CLAVE_ACTUAL, '{roto');
    const almacen = crearAlmacen(storage);
    expect(almacen.cargarActual()).toBeNull();
    expect(almacen.disponible).toBe(true);
  });

  it('si el almacenamiento falla, sigue funcionando sin guardar', () => {
    const almacen = crearAlmacen(storageRoto);
    expect(almacen.cargarActual()).toBeNull();
    expect(almacen.guardarActual(partida('x'))).toBe(false);
    expect(almacen.historico()).toEqual([]);
    expect(almacen.disponible).toBe(false);
  });

  it('sin almacenamiento no guarda nada', () => {
    const almacen = crearAlmacen(null);
    expect(almacen.guardarActual(partida('x'))).toBe(false);
    expect(almacen.disponible).toBe(false);
  });
});
```

- [ ] **Paso 2: escribir `tests/fotos.test.js`**

```js
import { it, expect } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { abrirFotos } from '../src/store/fotos.js';

it('guarda, lee y borra fotos', async () => {
  const fotos = abrirFotos(new IDBFactory());
  expect(await fotos.guardar('f1', 'datos-de-imagen')).toBe('f1');
  expect(await fotos.leer('f1')).toBe('datos-de-imagen');
  await fotos.borrar('f1');
  expect(await fotos.leer('f1')).toBeUndefined();
});

it('sin IndexedDB las operaciones fallan con un error claro', async () => {
  const fotos = abrirFotos(null);
  await expect(fotos.guardar('f1', 'x')).rejects.toThrow('fotos');
});
```

- [ ] **Paso 3: ejecutar los tests y verlos fallar**

Ejecuta: `npx vitest run tests/estado.test.js tests/fotos.test.js`
Resultado esperado: FAIL, porque no se encuentran los módulos de `src/store`.

- [ ] **Paso 4: crear `src/store/estado.js`**

```js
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
```

- [ ] **Paso 5: crear `src/store/fotos.js`**

```js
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
```

- [ ] **Paso 6: ejecutar todos los tests y verlos pasar**

Ejecuta: `npx vitest run`
Resultado esperado: PASS en todos los archivos.

- [ ] **Paso 7: commit**

```bash
git add src/store tests
git commit -m "feat: persistencia de partidas y fotos"
```

---

### Tarea 5: Estilos grafiteros

**Archivos:**
- Crear: `src/styles/tokens.css`, `src/styles/grafiti.css`, `src/styles/animaciones.css`

- [ ] **Paso 1: crear `src/styles/tokens.css`**

```css
:root {
  --magenta: #ff2e88;
  --amarillo: #e8ff3a;
  --verde: #39ff88;
  --cian: #22e3ff;
  --naranja: #ff7a1a;
  --tinta: #111;
  --tiza: #f5f1e8;
  --ladrillo: #3a1f1c;
  --ladrillo-junta: #241311;

  --fuente-titulo: 'Permanent Marker', 'Comic Sans MS', cursive;
  --fuente-boton: 'Bangers', Impact, sans-serif;

  --texto-base: clamp(1rem, 0.95rem + 0.3vw, 1.15rem);
  --texto-titulo: clamp(2rem, 1.4rem + 3vw, 3.2rem);
  --texto-gigante: clamp(3rem, 2rem + 6vw, 5.5rem);

  --borde: 4px solid var(--tinta);
  --sombra-dura: 6px 6px 0 var(--tinta);
  --radio-pegatina: 14px 22px 12px 26px;

  --alto-slot: min(48vh, 340px);
  --alto-item-rueda: 88px;
  --ancho-max: 560px;
  --espacio: clamp(0.75rem, 0.6rem + 0.8vw, 1.25rem);

  --duracion-rapida: 150ms;
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);

  color-scheme: dark;
}

@media (min-width: 768px) {
  :root {
    --ancho-max: 720px;
    --alto-slot: min(50vh, 420px);
  }
}
```

- [ ] **Paso 2: crear `src/styles/grafiti.css`**

```css
*, *::before, *::after { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }

body {
  margin: 0;
  min-height: 100dvh;
  color: var(--tiza);
  font-family: system-ui, -apple-system, sans-serif;
  font-size: var(--texto-base);
  background-color: var(--ladrillo);
  background-image:
    radial-gradient(circle at 12% 18%, rgb(255 46 136 / 0.45), transparent 28%),
    radial-gradient(circle at 88% 30%, rgb(34 227 255 / 0.35), transparent 26%),
    radial-gradient(circle at 30% 85%, rgb(232 255 58 / 0.28), transparent 30%),
    radial-gradient(circle at 80% 92%, rgb(57 255 136 / 0.3), transparent 25%),
    linear-gradient(var(--ladrillo-junta) 3px, transparent 3px),
    linear-gradient(90deg, var(--ladrillo-junta) 3px, transparent 3px);
  background-size: 100% 100%, 100% 100%, 100% 100%, 100% 100%, 64px 32px, 64px 32px;
  background-attachment: fixed;
}

body::before {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  opacity: 0.18;
  mix-blend-mode: overlay;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
}

#app {
  position: relative;
  max-width: var(--ancho-max);
  margin: 0 auto;
  padding: var(--espacio) 16px calc(var(--espacio) * 2 + env(safe-area-inset-bottom));
}

.pantalla { display: flex; flex-direction: column; gap: var(--espacio); min-height: calc(100dvh - 2 * var(--espacio)); }

/* ── Logo y títulos ─────────────────────────────────────── */
.logo {
  font-family: var(--fuente-titulo);
  font-size: var(--texto-gigante);
  line-height: 0.9;
  margin: 8vh 0 0;
  display: flex;
  flex-direction: column;
  transform: rotate(-4deg);
}
.logo-el { color: var(--cian); font-size: 0.5em; text-shadow: 3px 3px 0 var(--tinta); }
.logo-enemigo {
  color: var(--magenta);
  -webkit-text-stroke: 2px var(--tinta);
  text-shadow: 4px 4px 0 var(--tinta), 8px 8px 0 var(--amarillo);
}
.logo-visible { color: var(--amarillo); align-self: flex-end; text-shadow: 4px 4px 0 var(--tinta); }
.lema {
  font-family: var(--fuente-boton);
  letter-spacing: 0.06em;
  font-size: 1.4rem;
  color: var(--verde);
  text-align: center;
  transform: rotate(2deg);
  margin: 0;
}
.titulo-pantalla {
  font-family: var(--fuente-titulo);
  font-size: var(--texto-titulo);
  color: var(--amarillo);
  text-shadow: 3px 3px 0 var(--tinta);
  margin: 0;
  line-height: 1;
  transform: rotate(-2deg);
}
.titulo-gigante { font-size: var(--texto-gigante); color: var(--magenta); text-align: center; }
.subtitulo { font-family: var(--fuente-boton); font-size: 1.6rem; letter-spacing: 0.05em; color: var(--cian); margin: 0; }
.nombre-gigante {
  font-family: var(--fuente-titulo);
  font-size: var(--texto-titulo);
  color: var(--verde);
  text-shadow: 3px 3px 0 var(--tinta);
  margin: 0;
  overflow-wrap: anywhere;
}

.cabecera { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; }
.chapa {
  font-family: var(--fuente-boton);
  letter-spacing: 0.05em;
  background: var(--verde);
  color: var(--tinta);
  border: 3px solid var(--tinta);
  padding: 0.15rem 0.6rem;
  border-radius: 999px;
  box-shadow: 3px 3px 0 var(--tinta);
  transform: rotate(3deg);
}
.chip { font-size: 0.85rem; background: var(--tinta); color: var(--tiza); padding: 0.1rem 0.5rem; border-radius: 6px; align-self: center; }
.ayuda { margin: 0; line-height: 1.4; }
.aviso-motivo {
  margin: 0;
  background: var(--naranja);
  color: var(--tinta);
  border: var(--borde);
  border-radius: var(--radio-pegatina);
  padding: 0.5rem 0.75rem;
  font-weight: 700;
}

/* ── Botones ────────────────────────────────────────────── */
.boton {
  --fondo: var(--tiza);
  --texto: var(--tinta);
  font-family: var(--fuente-boton);
  font-size: 1.35rem;
  letter-spacing: 0.06em;
  min-height: 48px;
  padding: 0.6rem 1.2rem;
  color: var(--texto);
  background: var(--fondo);
  border: var(--borde);
  border-radius: var(--radio-pegatina);
  box-shadow: var(--sombra-dura);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  touch-action: manipulation;
  transform: rotate(var(--giro, -1deg));
  transition: transform var(--duracion-rapida) var(--ease-out-expo);
}
.boton:hover { transform: rotate(var(--giro, -1deg)) translate(-2px, -2px); }
.boton:active { transform: rotate(var(--giro, -1deg)) translate(4px, 4px) scale(0.97, 0.94); box-shadow: 2px 2px 0 var(--tinta); }
.boton:focus-visible, .boton:has(input:focus-visible) { outline: 4px dashed var(--cian); outline-offset: 4px; }
.boton:disabled { opacity: 0.45; cursor: not-allowed; transform: none; box-shadow: none; }
.boton-primario { --fondo: var(--magenta); --texto: var(--tiza); text-shadow: 2px 2px 0 var(--tinta); }
.boton-secundario { --fondo: var(--cian); --giro: 1deg; }
.boton-verde { --fondo: var(--verde); --giro: -1.5deg; }
.boton-peligro { --fondo: var(--naranja); --giro: 1.5deg; }
.boton-gigante { font-size: 2rem; padding: 1rem 1.4rem; width: 100%; }
.boton-ancho { width: 100%; }
.boton-mini { font-size: 1rem; min-height: 44px; min-width: 44px; padding: 0.3rem 0.7rem; border-width: 3px; box-shadow: 3px 3px 0 var(--tinta); }
.boton-fila { width: 100%; justify-content: space-between; --giro: 0deg; }
.oculto { position: absolute; width: 1px; height: 1px; opacity: 0; overflow: hidden; }

.acciones { display: flex; flex-direction: column; gap: 1rem; margin-top: auto; padding-top: 6vh; }
.fila-botones { display: flex; gap: 0.8rem; }
.fila-botones > * { flex: 1; }
.pie {
  display: flex;
  gap: 1rem;
  margin-top: auto;
  position: sticky;
  bottom: 0;
  padding: 0.75rem 0 calc(0.75rem + env(safe-area-inset-bottom));
  background: linear-gradient(transparent, var(--ladrillo) 35%);
}
.pie > * { flex: 1; }

/* ── Tarjetas y fotos ───────────────────────────────────── */
.rejilla { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 1rem; }
.tarjeta {
  background: var(--tiza);
  color: var(--tinta);
  border: var(--borde);
  border-radius: var(--radio-pegatina);
  box-shadow: var(--sombra-dura);
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  transform: rotate(var(--giro, 0deg));
}
.tarjeta-numero, .tarjeta-nombre {
  font-family: var(--fuente-titulo);
  font-size: 1.3rem;
  line-height: 1.1;
  text-align: center;
  overflow-wrap: anywhere;
}
.tarjeta-acciones { display: flex; gap: 0.4rem; flex-wrap: wrap; justify-content: center; }
.foto {
  width: 100%;
  aspect-ratio: 1;
  border: 3px solid var(--tinta);
  border-radius: 10px;
  overflow: hidden;
  display: grid;
  place-items: center;
  background: repeating-linear-gradient(45deg, var(--amarillo) 0 14px, var(--verde) 14px 28px);
}
.foto img { width: 100%; height: 100%; object-fit: cover; display: block; }
.foto-vacia { font-family: var(--fuente-titulo); font-size: clamp(2rem, 10vw, 3.5rem); color: var(--magenta); -webkit-text-stroke: 2px var(--tinta); }
.tarjeta.mini { flex-direction: row; padding: 0.35rem; border-width: 3px; box-shadow: 3px 3px 0 var(--tinta); min-width: 0; }
.tarjeta.mini .foto { width: 56px; flex: none; }
.tarjeta.mini .foto-vacia { font-size: 1.6rem; }
.tarjeta.mini .tarjeta-nombre, .tarjeta.mini .tarjeta-numero { font-size: 1.05rem; }
.tarjeta.protagonista { flex-direction: row; align-self: center; --giro: -2deg; }
.tarjeta.protagonista .foto { width: 72px; flex: none; }
.tarjeta.protagonista .foto-vacia { font-size: 2rem; }
.tarjeta.grande { width: min(80vw, 320px); align-self: center; --giro: 2deg; }

/* ── Formularios y listas ───────────────────────────────── */
.campo {
  font-family: var(--fuente-titulo);
  font-size: 1.2rem;
  min-height: 48px;
  width: 100%;
  min-width: 0;
  padding: 0.4rem 0.7rem;
  border: var(--borde);
  border-radius: 10px;
  background: var(--tiza);
  color: var(--tinta);
}
.campo:focus-visible { outline: 4px dashed var(--magenta); outline-offset: 2px; }
.alta { display: flex; flex-direction: column; gap: 0.6rem; }
.lista-personas { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.8rem; }
.lista-personas li {
  display: grid;
  grid-template-columns: 56px 1fr auto auto;
  gap: 0.5rem;
  align-items: center;
  background: var(--tiza);
  color: var(--tinta);
  border: var(--borde);
  border-radius: var(--radio-pegatina);
  box-shadow: 4px 4px 0 var(--tinta);
  padding: 0.4rem;
  transform: rotate(calc(var(--giro, 0deg) / 3));
}
.lista-personas .foto { width: 56px; }
.lista-personas .foto-vacia { font-size: 1.6rem; }
.lista-personas .campo { border-width: 3px; }
.lista-historico { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.8rem; }

/* ── Juego ──────────────────────────────────────────────── */
.pantalla-juego { text-align: center; }
.zona-final { display: flex; flex-direction: column; gap: 1rem; }
.banner {
  margin: 0;
  font-family: var(--fuente-boton);
  font-size: clamp(1.8rem, 1.2rem + 4vw, 3rem);
  letter-spacing: 0.04em;
  padding: 0.6rem 1rem;
  border: var(--borde);
  border-radius: var(--radio-pegatina);
  box-shadow: var(--sombra-dura);
}
.banner-pringado { background: var(--tinta); color: var(--amarillo); text-shadow: 3px 3px 0 var(--magenta); }
.banner-salvado { background: var(--verde); color: var(--tinta); }

.tragaperras {
  position: relative;
  height: var(--alto-slot);
  overflow: hidden;
  border: 6px solid var(--tinta);
  border-radius: 22px;
  background: var(--tinta);
  box-shadow: 0 0 0 4px var(--amarillo), 10px 10px 0 4px var(--tinta);
}
.tragaperras::after {
  content: '';
  position: absolute;
  inset: 0;
  pointer-events: none;
  box-shadow: inset 0 0 50px 14px var(--magenta);
  opacity: 0;
}
.tragaperras-item { height: var(--alto-slot); display: grid; place-items: center; padding: 0.75rem; }
.tragaperras-item .tarjeta { height: 100%; max-width: 100%; justify-content: center; transform: none; }
.tragaperras-item .foto { height: calc(100% - 2.6rem); width: auto; }
.tragaperras-brillo {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: linear-gradient(var(--tinta), transparent 18%, transparent 82%, var(--tinta));
}
.interrogante { font-family: var(--fuente-titulo); font-size: min(30vh, 10rem); color: var(--magenta); text-shadow: 6px 6px 0 var(--amarillo); }

.rueda {
  position: relative;
  height: calc(var(--alto-item-rueda) * 3.2);
  border: var(--borde);
  border-radius: 18px;
  background: var(--tinta);
  box-shadow: var(--sombra-dura);
  overflow: hidden;
}
.rueda-lista {
  position: relative;
  height: 100%;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
  overscroll-behavior: contain;
  scrollbar-width: none;
}
.rueda-lista::-webkit-scrollbar { display: none; }
.rueda-lista:focus-visible { outline: 4px dashed var(--cian); outline-offset: -6px; }
.rueda-relleno { height: calc(50% - var(--alto-item-rueda) / 2); }
.rueda-item {
  display: block;
  width: 100%;
  height: var(--alto-item-rueda);
  scroll-snap-align: center;
  background: none;
  border: 0;
  padding: 0.35rem 0.75rem;
  cursor: pointer;
  color: inherit;
}
.rueda-item[aria-selected='true'] .tarjeta { box-shadow: 0 0 0 3px var(--amarillo), 4px 4px 0 var(--tinta); }
.rueda-marco {
  position: absolute;
  inset-inline: 0;
  top: 50%;
  height: calc(var(--alto-item-rueda) + 4px);
  transform: translateY(-50%);
  border-block: 3px dashed var(--amarillo);
  pointer-events: none;
}
.opcion-cambio { display: flex; align-items: center; justify-content: center; gap: 0.5rem; height: 100%; }
.selector-cambio { display: flex; flex-direction: column; gap: 0.8rem; }

/* ── Resultado ──────────────────────────────────────────── */
.lista-resultado { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.8rem; }
.fila-resultado { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 0.5rem; }
.flecha { font-family: var(--fuente-boton); font-size: 2rem; color: var(--amarillo); text-shadow: 2px 2px 0 var(--tinta); }
.comparar { display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 0.5rem; }
.comparar figure { margin: 0; display: flex; flex-direction: column; align-items: center; gap: 0.3rem; }
.comparar figcaption { font-family: var(--fuente-boton); font-size: 1.2rem; letter-spacing: 0.05em; }
.versus { font-family: var(--fuente-titulo); font-size: 2.2rem; color: var(--magenta); text-shadow: 2px 2px 0 var(--tinta); }

/* ── Avisos ─────────────────────────────────────────────── */
.aviso {
  position: fixed;
  inset-inline: 16px;
  bottom: calc(16px + env(safe-area-inset-bottom));
  z-index: 20;
  max-width: var(--ancho-max);
  margin: 0 auto;
  background: var(--amarillo);
  color: var(--tinta);
  border: var(--borde);
  border-radius: var(--radio-pegatina);
  box-shadow: var(--sombra-dura);
  padding: 0.75rem 1rem;
  font-weight: 700;
}

@media (min-width: 768px) {
  .rejilla { grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); }
  .tarjeta.mini .foto { width: 72px; }
}
```

- [ ] **Paso 3: crear `src/styles/animaciones.css`**

```css
@keyframes entra {
  from { opacity: 0; transform: translateY(16px) scale(0.96); }
}
.entra, .aviso { animation: entra 450ms var(--ease-out-expo) both; }

@keyframes sacude {
  0%, 100% { transform: translate(0, 0) rotate(-2deg); }
  20% { transform: translate(-6px, 3px) rotate(2deg); }
  40% { transform: translate(6px, -3px) rotate(-3deg); }
  60% { transform: translate(-4px, 2px) rotate(1deg); }
  80% { transform: translate(4px, -2px) rotate(-1deg); }
}
.sacude { animation: sacude 600ms ease-in-out 2; }

@keyframes destello {
  from { opacity: 1; }
  to { opacity: 0; }
}
.tragaperras.parada::after { animation: destello 900ms var(--ease-out-expo); }

.confeti { position: fixed; inset: 0; pointer-events: none; overflow: hidden; z-index: 30; }
.confeti i {
  position: absolute;
  top: -5vh;
  width: 10px;
  height: 16px;
  border-radius: 2px;
  animation-name: cae;
  animation-timing-function: cubic-bezier(0.3, 0.6, 0.6, 1);
  animation-fill-mode: forwards;
}
@keyframes cae {
  to { transform: translateY(110vh) rotate(var(--giro)); }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
  }
}
```

- [ ] **Paso 4: commit**

```bash
git add src/styles
git commit -m "feat: estilos grafiteros"
```

---

### Tarea 6: Utilidades y componentes de interfaz

**Archivos:**
- Crear: `src/ui/dom.js`, `src/ui/aviso.js`, `src/ui/galeria.js`
- Crear: `src/ui/components/foto.js`, `foto-input.js`, `tarjetas.js`, `cabecera.js`, `tragaperras.js`, `rueda.js`, `selector-cambio.js`, `confeti.js`

- [ ] **Paso 1: crear `src/ui/dom.js`**

```js
/**
 * Crea un elemento DOM. `props`: `class`, `style`, atributos y manejadores `onClick`, `onChange`…
 * Los hijos de texto se insertan como texto (nunca como HTML).
 */
export function h(tag, props = {}, ...hijos) {
  const el = document.createElement(tag);
  for (const [clave, valor] of Object.entries(props ?? {})) {
    if (valor == null || valor === false) continue;
    if (clave.startsWith('on') && typeof valor === 'function') {
      el.addEventListener(clave.slice(2).toLowerCase(), valor);
    } else if (clave === 'class') {
      el.className = valor;
    } else if (clave === 'style') {
      el.style.cssText = valor;
    } else {
      el.setAttribute(clave, valor === true ? '' : String(valor));
    }
  }
  for (const hijo of hijos.flat(Infinity)) {
    if (hijo == null || hijo === false) continue;
    el.append(hijo instanceof Node ? hijo : String(hijo));
  }
  return el;
}

export function montar(raiz, nodo) {
  raiz.replaceChildren(nodo);
}

export const pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

export const movimientoReducido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
```

- [ ] **Paso 2: crear `src/ui/aviso.js`**

```js
import { h } from './dom.js';

const DURACION_AVISO_MS = 3500;

export function avisar(texto) {
  const aviso = h('div', { class: 'aviso', role: 'status' }, texto);
  document.body.append(aviso);
  setTimeout(() => aviso.remove(), DURACION_AVISO_MS);
}
```

- [ ] **Paso 3: crear `src/ui/galeria.js`**

```js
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
```

- [ ] **Paso 4: crear `src/ui/components/foto.js`**

```js
import { h } from '../dom.js';

/** Marco de foto; mientras carga, o si no hay foto, muestra `alternativa` (número o inicial). */
export function foto(galeria, fotoId, alternativa) {
  const marco = h('div', { class: 'foto' }, h('span', { class: 'foto-vacia', 'aria-hidden': 'true' }, alternativa));
  if (fotoId) {
    galeria.url(fotoId).then((url) => {
      if (url) marco.replaceChildren(h('img', { src: url, alt: '', width: 600, height: 600, decoding: 'async' }));
    });
  }
  return marco;
}
```

- [ ] **Paso 5: crear `src/ui/components/foto-input.js`**

```js
import { h } from '../dom.js';

/** Botón que abre la cámara o la galería (sin `capture`, así el móvil deja elegir entre las dos). */
export function botonFoto({ etiqueta, alElegir, etiquetaAccesible }) {
  const input = h('input', {
    type: 'file',
    accept: 'image/*',
    class: 'oculto',
    'aria-label': etiquetaAccesible,
    onChange: () => {
      const archivo = input.files?.[0];
      input.value = '';
      if (archivo) alElegir(archivo);
    },
  });
  return h('label', { class: 'boton boton-mini boton-secundario' }, etiqueta, input);
}
```

- [ ] **Paso 6: crear `src/ui/components/tarjetas.js`**

```js
import { h } from '../dom.js';
import { foto } from './foto.js';

/** Inclinación pseudoaleatoria y estable (de -3 a 3 grados) para el aspecto de pegatina. */
export const inclinacion = (n) => ((n * 37) % 7) - 3;

export function tarjetaPersona(galeria, persona, clase = '') {
  return h(
    'div',
    { class: `tarjeta tarjeta-persona ${clase}` },
    foto(galeria, persona.fotoId, persona.nombre.charAt(0).toUpperCase()),
    h('span', { class: 'tarjeta-nombre' }, persona.nombre),
  );
}

export function tarjetaRegalo(galeria, regalo, clase = '') {
  return h(
    'div',
    { class: `tarjeta tarjeta-regalo ${clase}` },
    foto(galeria, regalo.fotoId, `#${regalo.numero}`),
    h('span', { class: 'tarjeta-numero' }, `Regalo #${regalo.numero}`),
  );
}
```

- [ ] **Paso 7: crear `src/ui/components/cabecera.js`**

```js
import { h } from '../dom.js';

export function cabecera(titulo, detalle) {
  return h(
    'header',
    { class: 'cabecera' },
    h('h2', { class: 'titulo-pantalla' }, titulo),
    detalle && h('span', { class: 'chapa' }, detalle),
  );
}
```

- [ ] **Paso 8: crear `src/ui/components/tragaperras.js`**

```js
import { h, movimientoReducido } from '../dom.js';

const VUELTAS_MIN = 3;
const ELEMENTOS_MIN_RECORRIDO = 24;
const DURACION_MS = 3600;
const DURACION_REDUCIDA_MS = 250;
const FRENADA = 'cubic-bezier(0.15, 0.85, 0.25, 1)';

/**
 * Rodillo vertical que gira rápido y frena hasta pararse en `destino`.
 * `girar()` necesita que `el` ya esté en el documento (mide la altura de los elementos).
 */
export function crearTragaperras() {
  const tira = h('div', { class: 'tragaperras-tira' }, h('div', { class: 'tragaperras-item' }, h('span', { class: 'interrogante' }, '?')));
  const ventana = h('div', { class: 'tragaperras', role: 'img', 'aria-label': 'Tragaperras' }, tira, h('div', { class: 'tragaperras-brillo', 'aria-hidden': 'true' }));

  async function girar(cantidad, crearElemento, destino) {
    const vueltas = Math.max(VUELTAS_MIN, Math.ceil(ELEMENTOS_MIN_RECORRIDO / cantidad));
    const total = vueltas * cantidad + destino + 1;
    tira.replaceChildren(
      ...Array.from({ length: total }, (_, i) => h('div', { class: 'tragaperras-item' }, crearElemento(i % cantidad))),
    );
    const alto = tira.firstElementChild.getBoundingClientRect().height;
    ventana.classList.remove('parada');
    const animacion = tira.animate(
      [{ transform: 'translateY(0)' }, { transform: `translateY(${-(total - 1) * alto}px)` }],
      { duration: movimientoReducido() ? DURACION_REDUCIDA_MS : DURACION_MS, easing: FRENADA, fill: 'forwards' },
    );
    await animacion.finished;
    ventana.classList.add('parada');
  }

  return { el: ventana, girar };
}
```

- [ ] **Paso 9: crear `src/ui/components/rueda.js`**

```js
import { h } from '../dom.js';

const GRADOS_POR_ELEMENTO = 22;
const DISTANCIA_MAX = 3;

/** Selector de rueda con scroll y snap; el elemento centrado es el elegido. */
export function crearRueda(opciones, crearElemento) {
  const elementos = opciones.map((opcion, i) =>
    h('button', { type: 'button', class: 'rueda-item', role: 'option', 'aria-selected': i === 0 ? 'true' : 'false' }, crearElemento(opcion)),
  );
  const lista = h(
    'div',
    { class: 'rueda-lista', role: 'listbox', tabindex: 0, 'aria-label': 'Regalos disponibles' },
    h('div', { class: 'rueda-relleno' }),
    elementos,
    h('div', { class: 'rueda-relleno' }),
  );
  let actual = 0;

  const refrescar = () => {
    const centro = lista.scrollTop + lista.clientHeight / 2;
    let mejor = 0;
    let mejorDistancia = Infinity;
    elementos.forEach((el, i) => {
      const distancia = (el.offsetTop + el.offsetHeight / 2 - centro) / el.offsetHeight;
      const lejania = Math.min(Math.abs(distancia), DISTANCIA_MAX);
      el.style.transform = `perspective(600px) rotateX(${-distancia * GRADOS_POR_ELEMENTO}deg) scale(${1 - lejania * 0.08})`;
      el.style.opacity = String(1 - lejania * 0.25);
      if (Math.abs(distancia) < mejorDistancia) {
        mejorDistancia = Math.abs(distancia);
        mejor = i;
      }
    });
    actual = mejor;
    elementos.forEach((el, i) => el.setAttribute('aria-selected', i === actual ? 'true' : 'false'));
  };

  const centrar = (i) => elementos[i]?.scrollIntoView({ block: 'center', behavior: 'smooth' });

  let pendiente = false;
  lista.addEventListener('scroll', () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      refrescar();
    });
  }, { passive: true });
  lista.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowDown') { evento.preventDefault(); centrar(Math.min(actual + 1, elementos.length - 1)); }
    if (evento.key === 'ArrowUp') { evento.preventDefault(); centrar(Math.max(actual - 1, 0)); }
  });
  elementos.forEach((el, i) => el.addEventListener('click', () => centrar(i)));
  requestAnimationFrame(refrescar);

  return {
    el: h('div', { class: 'rueda' }, lista, h('div', { class: 'rueda-marco', 'aria-hidden': 'true' })),
    valor: () => opciones[actual],
  };
}
```

- [ ] **Paso 10: crear `src/ui/components/selector-cambio.js`**

```js
import { h } from '../dom.js';
import * as J from '../../game/partida.js';
import { crearRueda } from './rueda.js';
import { tarjetaPersona, tarjetaRegalo } from './tarjetas.js';

/** Rueda con los regalos ya abiertos y quién los tiene, más los botones «Volver» y «Cambio». */
export function selectorCambio(ctx, p, opciones, alCambiar, alVolver) {
  const rueda = crearRueda(opciones, ({ personaId, regaloId }) =>
    h(
      'div',
      { class: 'opcion-cambio' },
      tarjetaRegalo(ctx.galeria, J.buscarRegalo(p, regaloId), 'mini'),
      h('span', { class: 'flecha', 'aria-hidden': 'true' }, '←'),
      tarjetaPersona(ctx.galeria, J.buscarPersona(p, personaId), 'mini'),
    ),
  );
  return h(
    'section',
    { class: 'selector-cambio entra', 'aria-label': 'Elige el regalo por el que cambiar' },
    h('h3', { class: 'subtitulo' }, '¿Cuál te quedas?'),
    rueda.el,
    h(
      'div',
      { class: 'fila-botones' },
      h('button', { class: 'boton boton-secundario', onClick: alVolver }, '← Volver'),
      h('button', { class: 'boton boton-primario', onClick: () => alCambiar(rueda.valor().personaId) }, '🔄 Cambio'),
    ),
  );
}
```

- [ ] **Paso 11: crear `src/ui/components/confeti.js`**

```js
import { h, movimientoReducido } from '../dom.js';

const COLORES = ['var(--magenta)', 'var(--amarillo)', 'var(--verde)', 'var(--cian)', 'var(--naranja)'];
const PIEZAS = 90;
const VIDA_MS = 5000;

export function lanzarConfeti() {
  if (movimientoReducido()) return;
  const capa = h('div', { class: 'confeti', 'aria-hidden': 'true' });
  for (let i = 0; i < PIEZAS; i++) {
    const estilo = [
      `left:${Math.random() * 100}%`,
      `background:${COLORES[i % COLORES.length]}`,
      `animation-delay:${(Math.random() * 0.8).toFixed(2)}s`,
      `animation-duration:${(2 + Math.random() * 1.5).toFixed(2)}s`,
      `--giro:${Math.round(Math.random() * 720 - 360)}deg`,
    ].join(';');
    capa.append(h('i', { style: estilo }));
  }
  document.body.append(capa);
  setTimeout(() => capa.remove(), VIDA_MS);
}
```

- [ ] **Paso 12: comprobar la sintaxis**

Ejecuta: `for f in src/ui/*.js src/ui/components/*.js; do node --check "$f" || exit 1; done && npx vitest run`
Resultado esperado: no hay errores de sintaxis y los tests pasan.

- [ ] **Paso 13: commit**

```bash
git add src/ui
git commit -m "feat: componentes de interfaz (tragaperras, rueda, fotos, confeti)"
```

---

### Tarea 7: Pantallas de preparación, resultado e histórico

**Archivos:**
- Crear: `src/ui/screens/inicio.js`, `regalos.js`, `personas.js`, `resultado.js`, `historico.js`

Todas las pantallas reciben `ctx`, que se crea en la tarea 8, con esta forma:
- `partida`: la partida en curso o `null`.
- `partidaVista`: la partida que muestra la pantalla de resultado.
- `galeria` y `almacen`.
- `renders`: contador que se incrementa en cada render.
- `ir(vista, { partidaVista })`: cambia de pantalla.
- `actualizar(partidaNueva)`: guarda la partida y vuelve a dibujar.
- `nuevaPartida()`.
- `intentar(fn)`: ejecuta `fn` y, si lanza un error, lo muestra con un aviso.

- [ ] **Paso 1: crear `src/ui/screens/inicio.js`**

```js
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
```

- [ ] **Paso 2: crear `src/ui/screens/regalos.js`**

```js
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
```

- [ ] **Paso 3: crear `src/ui/screens/personas.js`**

```js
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
```

- [ ] **Paso 4: crear `src/ui/screens/resultado.js`**

```js
import { h } from '../dom.js';
import * as J from '../../game/partida.js';
import { tarjetaPersona, tarjetaRegalo } from '../components/tarjetas.js';

const RETRASO_REVOCAR_MS = 1000;

function descargarJSON(p) {
  const blob = new Blob([JSON.stringify(J.exportable(p), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const enlace = h('a', { href: url, download: `enemigo-visible-${(p.terminada ?? p.creada).slice(0, 10)}.json` });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), RETRASO_REVOCAR_MS);
}

export function pantallaResultado(ctx) {
  const p = ctx.partidaVista;
  if (!p) {
    return h('main', { class: 'pantalla' }, h('p', { class: 'ayuda' }, 'No hay resultado que mostrar.'),
      h('button', { class: 'boton boton-primario', onClick: () => ctx.ir('inicio') }, 'Inicio'));
  }
  const { reparto, sobrantes } = J.resultado(p);
  return h(
    'main',
    { class: 'pantalla pantalla-resultado' },
    h('h2', { class: 'titulo-pantalla titulo-gigante entra' }, '¡Botín repartido!'),
    h(
      'ol',
      { class: 'lista-resultado' },
      reparto.map(({ persona, regalo }) =>
        h(
          'li',
          { class: 'fila-resultado entra' },
          tarjetaPersona(ctx.galeria, persona, 'mini'),
          h('span', { class: 'flecha', 'aria-label': 'se lleva' }, '→'),
          regalo ? tarjetaRegalo(ctx.galeria, regalo, 'mini') : h('span', {}, '—'),
        ),
      ),
    ),
    sobrantes.length > 0 &&
      h(
        'section',
        { 'aria-labelledby': 'titulo-sobrantes' },
        h('h3', { class: 'subtitulo', id: 'titulo-sobrantes' }, 'Sobrantes'),
        h(
          'ul',
          { class: 'rejilla' },
          sobrantes.map(({ regalo, abierto }) =>
            h('li', { class: 'zona-final' }, tarjetaRegalo(ctx.galeria, regalo, 'mini'), h('span', { class: 'chip' }, abierto ? 'abierto' : 'sin abrir')),
          ),
        ),
      ),
    h(
      'nav',
      { class: 'pie' },
      h('button', { class: 'boton boton-secundario', onClick: () => descargarJSON(p) }, 'Exportar JSON'),
      h('button', { class: 'boton boton-primario', onClick: () => ctx.ir('inicio') }, 'Inicio'),
    ),
  );
}
```

- [ ] **Paso 5: crear `src/ui/screens/historico.js`**

```js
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
```

- [ ] **Paso 6: comprobar la sintaxis**

Ejecuta: `for f in src/ui/screens/*.js; do node --check "$f" || exit 1; done`
Resultado esperado: no se imprime nada (sin errores).

- [ ] **Paso 7: commit**

```bash
git add src/ui/screens
git commit -m "feat: pantallas de inicio, regalos, personas, resultado e histórico"
```

---

### Tarea 8: Pantalla de juego y app

**Archivos:**
- Crear: `src/ui/screens/juego.js`
- Modificar (reemplazar entero): `src/main.js`

- [ ] **Paso 1: crear `src/ui/screens/juego.js`**

```js
import { h, pausa } from '../dom.js';
import * as J from '../../game/partida.js';
import { crearTragaperras } from '../components/tragaperras.js';
import { tarjetaPersona, tarjetaRegalo } from '../components/tarjetas.js';
import { selectorCambio } from '../components/selector-cambio.js';
import { avisar } from '../aviso.js';

const { FASES } = J;
const PAUSA_TRAS_GIRO_MS = 700;

export function pantallaJuego(ctx) {
  const p = ctx.partida;
  if (!p) return sinPartida(ctx);
  if (p.fase === FASES.PERSONA) return fasePersona(ctx, p);
  if (p.fase === FASES.REGALO) return faseRegalo(ctx, p);
  if (p.fase === FASES.DECISION) return faseDecision(ctx, p);
  if (p.fase === FASES.REVANCHA) return p.revancha ? faseRevanchaDecision(ctx, p) : faseRevanchaSorteo(ctx, p);
  return sinPartida(ctx);
}

// ── Utilidades ───────────────────────────────────────────────────────────────

function sinPartida(ctx) {
  return h(
    'main',
    { class: 'pantalla' },
    h('p', { class: 'ayuda' }, 'No hay ninguna partida en juego.'),
    h('button', { class: 'boton boton-primario', onClick: () => ctx.ir('inicio') }, 'Inicio'),
  );
}

/** Devuelve una función que dice si la pantalla actual sigue siendo la misma (para animaciones async). */
function vigente(ctx) {
  const id = ctx.renders;
  return () => ctx.renders === id;
}

const personaActual = (p) => J.buscarPersona(p, J.personaActualId(p));
const pantalla = (...hijos) => h('main', { class: 'pantalla pantalla-juego' }, ...hijos);
const marcador = (p) =>
  h('header', { class: 'cabecera' }, h('span', { class: 'chapa' }, `Turno ${Math.min(p.turno + 1, p.orden.length)} de ${p.orden.length}`));

function revelacion(p, persona) {
  if (p.turno > 0) return [h('p', { class: 'nombre-gigante entra' }, `¡Te toca, ${persona.nombre}!`)];
  if (J.hayRegalosDeMas(p)) {
    const n = J.regalosDeMas(p);
    return [
      h('p', { class: 'banner banner-salvado entra' }, `¡Hay ${n} ${n === 1 ? 'regalo' : 'regalos'} de más: hoy nadie pringa!`),
      h('p', { class: 'ayuda' }, `${persona.nombre}, abres primero, pero al final tendrás tu revancha.`),
    ];
  }
  return [
    h('p', { class: 'banner banner-pringado sacude' }, '💀 ¡EL MÁS PRINGADO! 💀'),
    h('p', { class: 'ayuda' }, `${persona.nombre}, abres primero y no podrás cambiar tu regalo.`),
  ];
}

// ── Fases ────────────────────────────────────────────────────────────────────

function fasePersona(ctx, p) {
  const persona = personaActual(p);
  const primero = p.turno === 0;
  const sigue = vigente(ctx);
  const slot = crearTragaperras();
  const zona = h('div', { class: 'zona-final' });
  const titulo = !primero ? '¡Siguiente víctima!' : J.hayRegalosDeMas(p) ? '¿Quién abre primero?' : '¿Quién será el MÁS PRINGADO?';
  const boton = h('button', { class: 'boton boton-primario boton-gigante' }, '¡Girar!');

  const girar = async () => {
    boton.hidden = true;
    try {
      const destino = p.personas.findIndex((x) => x.id === persona.id);
      await slot.girar(p.personas.length, (i) => tarjetaPersona(ctx.galeria, p.personas[i]), destino);
    } catch {
      avisar('La animación ha fallado, pero el sorteo sigue en pie.');
    }
    if (!sigue()) return;
    zona.replaceChildren(
      ...revelacion(p, persona),
      h(
        'button',
        { class: 'boton boton-primario boton-gigante entra', onClick: () => ctx.intentar(() => ctx.actualizar(J.revelarPersona(ctx.partida))) },
        'Tu regalo 🎁',
      ),
    );
  };

  boton.addEventListener('click', girar);
  zona.append(boton);
  if (primero) requestAnimationFrame(girar);
  return pantalla(marcador(p), h('h2', { class: 'titulo-pantalla' }, titulo), slot.el, zona);
}

function faseRegalo(ctx, p) {
  const persona = personaActual(p);
  const regaloId = p.asignacion[persona.id];
  const sigue = vigente(ctx);
  const slot = crearTragaperras();

  requestAnimationFrame(async () => {
    try {
      const destino = p.regalos.findIndex((r) => r.id === regaloId);
      await slot.girar(p.regalos.length, (i) => tarjetaRegalo(ctx.galeria, p.regalos[i]), destino);
      await pausa(PAUSA_TRAS_GIRO_MS);
    } catch {
      avisar('La animación ha fallado, pero el sorteo sigue en pie.');
    }
    if (sigue()) ctx.intentar(() => ctx.actualizar(J.abrirRegalo(ctx.partida)));
  });

  return pantalla(marcador(p), tarjetaPersona(ctx.galeria, persona, 'protagonista'), h('h2', { class: 'titulo-pantalla' }, 'Tu regalo es…'), slot.el);
}

function faseDecision(ctx, p) {
  const persona = personaActual(p);
  const regalo = J.buscarRegalo(p, p.asignacion[persona.id]);
  const zona = h('div', { class: 'zona-final' });
  const aceptar = () => ctx.intentar(() => ctx.actualizar(J.aceptar(ctx.partida)));

  const botones = () => {
    if (p.turno === 0) {
      const sobran = J.hayRegalosDeMas(p);
      return [
        h('button', { class: 'boton boton-primario boton-gigante', onClick: aceptar }, sobran ? 'Te gusta (por ahora)' : 'Te gusta… (qué remedio)'),
        sobran && h('p', { class: 'ayuda' }, 'Al final tendrás tu revancha.'),
      ];
    }
    return [
      h('button', { class: 'boton boton-verde boton-gigante', onClick: aceptar }, '👍 Te gusta'),
      h('button', { class: 'boton boton-peligro boton-gigante', onClick: mostrarRueda }, '👎 No te gusta, cámbialo'),
    ];
  };
  const mostrarBotones = () => zona.replaceChildren(...botones().filter(Boolean));
  const mostrarRueda = () =>
    zona.replaceChildren(
      selectorCambio(
        ctx,
        p,
        J.opcionesCambio(p),
        (personaId) => ctx.intentar(() => ctx.actualizar(J.cambiar(ctx.partida, personaId))),
        mostrarBotones,
      ),
    );

  mostrarBotones();
  return pantalla(
    marcador(p),
    tarjetaPersona(ctx.galeria, persona, 'protagonista'),
    h('h2', { class: 'titulo-pantalla entra' }, '¡Ya puedes recoger tu regalo!'),
    tarjetaRegalo(ctx.galeria, regalo, 'grande entra'),
    zona,
  );
}

function faseRevanchaSorteo(ctx, p) {
  const persona = personaActual(p);
  const candidatos = J.sobrantesSinAbrir(p);
  const sigue = vigente(ctx);
  const slot = crearTragaperras();
  const boton = h('button', { class: 'boton boton-primario boton-gigante' }, '¡Girar sobrantes!');

  boton.addEventListener('click', async () => {
    boton.hidden = true;
    let nueva;
    try {
      nueva = J.sortearRevancha(ctx.partida);
    } catch (error) {
      avisar(error.message);
      return;
    }
    try {
      const destino = candidatos.indexOf(nueva.revancha.regaloId);
      await slot.girar(candidatos.length, (i) => tarjetaRegalo(ctx.galeria, J.buscarRegalo(p, candidatos[i])), destino);
      await pausa(PAUSA_TRAS_GIRO_MS);
    } catch {
      avisar('La animación ha fallado, pero el sorteo sigue en pie.');
    }
    if (sigue()) ctx.actualizar(nueva);
  });

  const n = candidatos.length;
  return pantalla(
    h('h2', { class: 'titulo-pantalla titulo-gigante' }, `¡Revancha de ${persona.nombre}!`),
    tarjetaPersona(ctx.galeria, persona, 'protagonista'),
    h('p', { class: 'ayuda' }, `${n === 1 ? 'Queda 1 regalo' : `Quedan ${n} regalos`} sin abrir. Te toca uno al azar.`),
    slot.el,
    boton,
  );
}

function faseRevanchaDecision(ctx, p) {
  const persona = personaActual(p);
  const mio = J.buscarRegalo(p, p.asignacion[persona.id]);
  const nuevo = J.buscarRegalo(p, p.revancha.regaloId);
  const zona = h('div', { class: 'zona-final' });
  const resolver = (opcion, extra = {}) => ctx.intentar(() => ctx.actualizar(J.resolverRevancha(ctx.partida, opcion, extra)));

  const mostrarBotones = () =>
    zona.replaceChildren(
      h('button', { class: 'boton boton-verde boton-gigante', onClick: () => resolver('nuevo') }, 'Me quedo el nuevo'),
      h('button', { class: 'boton boton-primario boton-gigante', onClick: () => resolver('mio') }, 'Me quedo el mío'),
      h('button', { class: 'boton boton-peligro boton-gigante', onClick: mostrarRueda }, 'Cambio con otro'),
    );
  const mostrarRueda = () =>
    zona.replaceChildren(
      selectorCambio(ctx, p, J.opcionesCambio(p), (otraPersonaId) => resolver('cambio', { otraPersonaId }), mostrarBotones),
    );

  mostrarBotones();
  return pantalla(
    h('h2', { class: 'titulo-pantalla' }, `¡Revancha de ${persona.nombre}!`),
    h(
      'div',
      { class: 'comparar entra' },
      h('figure', {}, tarjetaRegalo(ctx.galeria, mio, 'mini'), h('figcaption', {}, 'El tuyo')),
      h('span', { class: 'versus', 'aria-hidden': 'true' }, 'VS'),
      h('figure', {}, tarjetaRegalo(ctx.galeria, nuevo, 'mini'), h('figcaption', {}, 'El nuevo')),
    ),
    zona,
  );
}
```

- [ ] **Paso 2: reemplazar `src/main.js`**

```js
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
```

- [ ] **Paso 3: tests y build**

Ejecuta: `npx vitest run && npm run build`
Resultado esperado: los tests pasan y el build genera `dist/` sin errores ni avisos de módulos que no se encuentran.

- [ ] **Paso 4: commit**

```bash
git add src/main.js src/ui/screens/juego.js
git commit -m "feat: pantalla de juego con tragaperras, cambios y revancha"
```

---

### Tarea 9: Verificación en el navegador y README

**Archivos:**
- Crear: `README.md`

- [ ] **Paso 1: arrancar en local**

Ejecuta en segundo plano: `npm run dev -- --port 5173`
Resultado esperado: Vite sirve la app en `http://localhost:5173/`.

- [ ] **Paso 2: recorrer el flujo con 3 personas y 3 regalos a 375×812**

Con el navegador (agent-browser):
1. Abre la app y pulsa «Nueva partida».
2. Añade 3 regalos y pasa a Personas. Añade a Ana, Bea y Carla.
3. Pulsa «¡Empezar enemigo visible!».
   - Comprueba que la tragaperras gira sola y que aparece «💀 ¡EL MÁS PRINGADO! 💀».
   - Pulsa «Tu regalo 🎁»: comprueba que gira la segunda tragaperras y que solo sale el botón «Te gusta… (qué remedio)».
4. En el turno 2: «¡Girar!», «Tu regalo», «No te gusta, cámbialo», elegir en la rueda y «Cambio».
5. En el turno 3: «Te gusta». Comprueba la pantalla «¡Botín repartido!» con el confeti.
6. Vuelve a Inicio y entra en «Partidas anteriores»: aparece la partida.

Haz capturas de: inicio, pringado, decisión, rueda y resultado.

- [ ] **Paso 3: recorrer el flujo con 3 personas y 5 regalos a 768×1024**

1. En el primer turno, comprueba el aviso «¡Hay 2 regalos de más: hoy nadie pringa!» y el botón «Te gusta (por ahora)».
2. Termina los turnos.
3. Comprueba la revancha:
   - «¡Girar sobrantes!»;
   - comparación «El tuyo VS El nuevo»;
   - «Me quedo el nuevo».
4. En el resultado deben salir 2 sobrantes: uno abierto y otro sin abrir.

Haz capturas.

- [ ] **Paso 4: recarga a media partida**

Empieza una partida, avanza hasta la decisión del turno 2 y recarga la página. Pulsa «Continuar partida»: debe volver a la misma decisión, con la misma persona y el mismo regalo.

- [ ] **Paso 5: comprobar que no hay scroll horizontal a 320 px**

Con `document.documentElement.scrollWidth <= innerWidth`, comprueba que es `true` en las pantallas de regalos, personas, juego y resultado.

- [ ] **Paso 6: crear `README.md`**

````markdown
# El enemigo visible

SPA para móvil y tableta que reparte regalos horrorosos: tragaperras, cambios, el MÁS PRINGADO y revancha si sobran regalos.

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173 (también accesible desde el móvil por la IP de la red local)
npm test
npm run build    # genera dist/
```

## Publicar

La app es estática (`dist/`) y usa rutas relativas, así que funciona en cualquier subcarpeta.

- **GitHub Pages:** sube el repo a GitHub, ejecuta `npm run build` y publica `dist/` (por ejemplo con `npx gh-pages -d dist`). Después, en *Settings → Pages*, elige la rama `gh-pages`.
- **Netlify Drop:** arrastra la carpeta `dist/` a https://app.netlify.com/drop.

Hace falta HTTPS para la experiencia completa (ids aleatorios nativos y añadir a la pantalla de inicio). Las fotos funcionan también en http.

## Datos

- La partida en curso y el histórico se guardan en `localStorage` (`ev:partida-actual`, `ev:historico`).
- Las fotos se guardan en IndexedDB (`enemigo-visible` → `fotos`), reducidas a 600 px.
- «Exportar JSON» descarga el resultado (sin fotos).
````

- [ ] **Paso 7: commit**

```bash
git add README.md
git commit -m "docs: README con desarrollo y publicación"
```
