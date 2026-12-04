# El enemigo visible — diseño

Fecha: 2026-12-04

## Objetivo

SPA para móvil y tableta que dirige el juego del «enemigo visible»: cada persona del grupo recibe un regalo horroroso al azar y puede cambiarlo por uno que ya haya abierto otra persona. Se juega con un único dispositivo que se va pasando, y la partida se guarda en ese dispositivo.

El aspecto es grafitero, con colores vivos y animaciones de tragaperras.

## Alcance

**Incluye:**
- Alta de regalos y personas, con foto opcional.
- Sorteo secreto del orden y del reparto.
- Turnos con tragaperras.
- Cambios sin límite.
- Primer turno especial y revancha si sobran regalos.
- Resultado final, histórico y exportación a JSON.

**No incluye:**
- Varios dispositivos sincronizados.
- Cuentas de usuario o servidor.
- Editar una partida ya terminada.

## Despliegue

Es una web estática pública, en GitHub Pages o un servicio equivalente. Se abre en el navegador del móvil sin cuenta y se puede añadir a la pantalla de inicio. Necesita HTTPS para que funcione la cámara.

## Flujo

### 1. Inicio
Dos botones: «Nueva partida» y «Ver partidas anteriores». Si hay una partida a medias, aparece también «Continuar partida».

### 2. Regalos
- Cada regalo recibe un número correlativo (1, 2, 3…) asignado automáticamente.
- La foto es opcional y se toma con la cámara (`<input type="file" accept="image/*" capture="environment">`) o desde la galería.
- Se puede borrar un regalo; los números se recalculan para que sigan siendo correlativos.
- Si el regalo ya está marcado con su número, no hace falta foto.

### 3. Personas
- Cada persona tiene un número correlativo, un nombre obligatorio y una foto opcional (cámara frontal o galería).
- Se puede editar y borrar.
- El orden en que se introducen las personas no influye en nada.

### 4. Empezar
Botón «¡Empezar enemigo visible!».

**Validaciones:**
- Tiene que haber al menos 2 personas.
- Tiene que haber al menos tantos regalos como personas. Si hay menos, se muestra el aviso y no se puede empezar.

**Al pulsar:**
- Se sortea en secreto el orden de las personas con Fisher–Yates sobre `crypto.getRandomValues`.
- Se barajan los regalos y se asigna uno a cada persona según el orden sorteado.
- Los regalos que no se asignan quedan como **sobrantes sin abrir**.
- A partir de aquí no se pueden editar regalos ni personas.
- El orden **nunca** se muestra como lista: cada persona solo aparece cuando le toca.

### 5. Turno normal
1. Pantalla «¡Siguiente víctima!» con una tragaperras de personas: un rodillo circular con todas las fotos y nombres, que gira rápido y frena con *ease-out* hasta pararse en la persona del turno. Dura unos 3–4 s.
2. Botón «Tu regalo».
3. Tragaperras de regalos, con la misma mecánica, que se para en el regalo asignado.
4. Mensaje «¡Ya puedes recoger tu regalo!» y dos botones:
   - **«Te gusta»**: se pasa al siguiente turno.
   - **«No te gusta, cámbialo»**: se abre un selector de rueda (scroll circular con *snap*) con los regalos ya abiertos. Cada elemento muestra la foto o número del regalo y la foto y nombre de quien lo tiene. Al elegir uno y pulsar «Cambio», se intercambian los regalos entre la persona actual y quien tenía el elegido, y se pasa al siguiente turno.

Reglas del cambio:
- No hay límite de cambios por regalo ni por persona.
- Quien pierde su regalo se queda el de la persona actual y no tiene turno extra.
- Cada persona solo puede cambiar una vez, durante su propio turno.

### 6. Primer turno (especial)
Sigue la misma mecánica, con un mensaje distinto según el número de regalos.

- **Mismo número de regalos que de personas:**
  - Antes de la tragaperras de la persona: «¿Quién será el MÁS PRINGADO?».
  - Al pararse: «💀 ¡EL MÁS PRINGADO! 💀», con una animación de burla.
  - Después de abrir solo hay un botón, «Te gusta… (qué remedio)»: no puede cambiar.
- **Más regalos que personas:**
  - Al pararse la tragaperras: «¡Hay N regalos de más: hoy nadie pringa!».
  - Después de abrir solo hay un botón, «Te gusta (por ahora)», con el aviso de que al final tendrá su revancha.

### 7. Revancha (solo si sobran regalos)
Cuando han abierto todas las personas, vuelve la primera:
1. Pantalla «¡Revancha de {nombre}!».
2. Tragaperras con los regalos sobrantes sin abrir, que se para en uno al azar (uno solo, aunque sobren varios).
3. La persona elige una de tres opciones:
   - «Me quedo el nuevo»: el suyo pasa a ser sobrante abierto.
   - «Me quedo el mío»: el nuevo pasa a ser sobrante abierto.
   - «Cambio con otro»: abre el selector de rueda con los regalos abiertos de otras personas e intercambia el suyo actual. El nuevo pasa a ser sobrante abierto.

### 8. Resultado
- Pantalla final con confeti y la lista de cada persona (foto y nombre) con su regalo final (foto y número).
- Debajo, los regalos sobrantes, indicando si están abiertos o sin abrir.
- La partida terminada se guarda en el histórico.
- Botones «Exportar JSON» (descarga un `.json` con los datos, sin las fotos) y «Nueva partida».

## Persistencia

- **`localStorage`:**
  - La clave `ev:partida-actual` guarda el estado completo de la partida en curso, y se escribe tras cada acción.
  - Al recargar o volver a la app, se reanuda en el punto exacto.
  - La clave `ev:historico` guarda la lista de partidas terminadas.
- **IndexedDB** (almacén `fotos`, clave = id de foto) guarda las fotos como Blob JPEG, reducidas a 600 px como máximo de lado con calidad de 0,8. El estado solo guarda el `fotoId`.
- Todos los accesos van dentro de `try/catch`. Si el almacenamiento falla (por ejemplo, en modo privado), el juego sigue en memoria y muestra un aviso discreto de que no se guardará.

## Modelo de datos

```js
Partida = {
  id, creada, terminada,          // ISO strings; terminada = null mientras se juega
  regalos:  [{ id, numero, fotoId|null }],
  personas: [{ id, numero, nombre, fotoId|null }],
  orden:    [personaId],          // secreto, se fija al empezar
  asignacion: { [personaId]: regaloId },
  sobrantes:  [{ regaloId, abierto: bool }],
  turno: 0..n,                     // índice en orden; n = revancha / fin
  fase: 'config' | 'persona' | 'regalo' | 'decision' | 'revancha' | 'fin',
  abiertos: [regaloId],            // regalos ya revelados
  historial: [{ tipo: 'abre' | 'cambio' | 'revancha', ... , ts }]
}
```

## Arquitectura

Vite con JavaScript sin framework, en módulos ES y sin dependencias de ejecución.

```
src/
  game/         lógica pura sin DOM (rng.js, partida.js: crear, empezar, abrir, cambiar, revancha, resultado)
  store/        persistencia (estado.js con localStorage, fotos.js con IndexedDB y redimensionado)
  ui/
    screens/    inicio, regalos, personas, juego, revancha, resultado
    components/ tragaperras.js, rueda.js (selector circular), foto-input.js, confeti.js
  styles/       tokens.css, grafiti.css, animaciones.css
  main.js       router mínimo por fase y estado
```

- La lógica del juego son funciones puras que devuelven una partida nueva, sin mutar la anterior.
- La interfaz solo llama a la lógica y renderiza.
- La tragaperras recibe `elementos` y `indiceDestino` y devuelve una Promise que se resuelve al pararse. Siempre se para en el destino que le pasa la lógica.

## Dirección visual: grafiti

- **Fondo:** pared de ladrillo oscuro hecha con gradientes CSS, con manchas de spray (gradientes radiales difuminados) y textura de grano.
- **Paleta (tokens):**
  - magenta `#ff2e88`;
  - amarillo ácido `#e8ff3a`;
  - verde neón `#39ff88`;
  - cian `#22e3ff`;
  - naranja `#ff7a1a`;
  - negro tinta `#111`;
  - blanco tiza `#f5f1e8`.
- **Tipografía:**
  - «Permanent Marker» para títulos y nombres;
  - «Bangers» para botones y cifras.
  - Las dos de Google Fonts, con `font-display: swap`.
- **Botones:** contorno negro grueso, sombra sólida desplazada, ligera rotación y *squash* al pulsar. Los primarios son magenta o amarillo.
- **Tragaperras:** marco tipo pegatina con goteos de pintura y destello neón al pararse.
- **Pantalla del pringado:** calavera, tipografía goteando y sacudida de pantalla.
- **Final:** confeti de colores spray.
- **Movimiento:** solo se animan `transform` y `opacity`. Con `prefers-reduced-motion`, las tragaperras se paran casi al instante y no hay sacudidas.
- **Diseño:** pensado primero para móvil en vertical, desde 320 px. En tableta se centra con un ancho máximo y fotos más grandes. Los objetivos táctiles miden 48 px o más.

## Errores y casos límite

- Menos regalos que personas, o menos de 2 personas: «Empezar» queda desactivado con el motivo.
- Una persona sin nombre no se puede guardar.
- Si una foto no carga, se muestra un *placeholder* con el número o la inicial en estilo grafiti.
- Una recarga durante una animación reanuda la fase correcta sin repetir el sorteo.
- Si se abandona una partida a medias con «Nueva partida», se pide confirmación.

## Tests

- **Vitest** sobre `src/game` y `src/store`:
  - el sorteo es una permutación válida y el RNG es inyectable;
  - la asignación es correcta con más regalos que personas;
  - el primer turno no puede cambiar;
  - el intercambio es correcto;
  - en la revancha, las tres opciones dejan los sobrantes bien marcados;
  - resultado final;
  - guardar y restaurar.
- **Prueba en el navegador** a 375 px y 768 px: flujo completo con 3 personas y 3 regalos, y con 3 personas y 5 regalos.
