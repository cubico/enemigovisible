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
function congelar(x) {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.freeze(x);
    Object.values(x).forEach(congelar);
  }
  return x;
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

  it('sin revancha, el último turno deja turno = nº de personas', () => {
    const p = turnoAceptando(turnoAceptando(J.empezar(preparada(2, 2), sinBarajar)));
    expect(p.turno).toBe(2);
  });

  it('encadena cambios: p2 con p1 y luego p3 con p2', () => {
    let p = turnoAceptando(J.empezar(preparada(3, 3), sinBarajar));
    p = J.cambiar(abrir(p), 'p1', TS);
    p = J.cambiar(abrir(p), 'p2', TS);
    expect(p.fase).toBe(J.FASES.FIN);
    expect(p.asignacion).toEqual({ p1: 'r2', p2: 'r3', p3: 'r1' });
  });

  it('una partida recargada de JSON a mitad de juego sigue funcionando', () => {
    const p = abrir(turnoAceptando(J.empezar(preparada(3, 3), sinBarajar)));
    const recargada = JSON.parse(JSON.stringify(p));
    expect(recargada.fase).toBe(J.FASES.DECISION);
    const fin = J.aceptar(J.abrirRegalo(J.revelarPersona(J.cambiar(recargada, 'p1', TS)), TS), TS);
    expect(fin.fase).toBe(J.FASES.FIN);
    expect(fin.asignacion).toEqual({ p1: 'r2', p2: 'r1', p3: 'r3' });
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
    expect(p.sobrantes[1]).toEqual({ regaloId: 'r4', abierto: false });
  });

  it.each(['nuevo', 'mio'])('«%s» deja constancia en el historial', (opcion) => {
    const p = J.resolverRevancha(sorteada(), opcion, { ts: TS });
    expect(p.historial.at(-1)).toEqual({ tipo: 'decisionRevancha', personaId: 'p1', opcion, ts: TS });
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

describe('inmutabilidad', () => {
  it('empezar, cambiar y resolverRevancha no mutan la partida de entrada', () => {
    expect(() => J.empezar(congelar(preparada(3, 3)), sinBarajar)).not.toThrow();

    const enDecision = abrir(turnoAceptando(J.empezar(preparada(3, 3), sinBarajar)));
    expect(() => J.cambiar(congelar(enDecision), 'p1', TS)).not.toThrow();

    const sorteada = J.sortearRevancha(
      turnoAceptando(turnoAceptando(J.empezar(preparada(2, 4), sinBarajar))),
      { random: () => 0, ts: TS },
    );
    congelar(sorteada);
    for (const opcion of ['nuevo', 'mio']) {
      expect(() => J.resolverRevancha(sorteada, opcion, { ts: TS })).not.toThrow();
    }
    expect(() => J.resolverRevancha(sorteada, 'cambio', { otraPersonaId: 'p2', ts: TS })).not.toThrow();
  });
});
