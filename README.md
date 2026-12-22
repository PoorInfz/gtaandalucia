# Sur Sin Ley

Juego de navegador 3D, de mundo abierto y multijugador, ambientado en una Andalucía reducida (unos 19 × 11 km de juego). Es un juego original, con nombre, personajes, vehículos, música y arte propios.

## Jugar

```bash
npm install
```

```bash
npm start
```

Abre `http://localhost:3000`. Quien entre en la misma dirección juega contigo. Con `?sala=mi-peña` creas una sala aparte (hasta 48 jugadores por sala). El puerto se cambia con la variable `PORT`; el servidor necesita un alojamiento que admita WebSocket.

## Qué hay

- 41 ciudades y pueblos colocados por sus coordenadas reales, con callejero completo, y campo, sierra, desierto, marisma y costa entre ellos.
- Monumentos modelados para cada capital y 14 emplazamientos fuera de las ciudades.
- 9 vehículos, tráfico, peatones, patrulla con cinco niveles de búsqueda y 3 armas.
- 8 misiones de historia, repartos, 5 carreras, tren entre capitales, talleres, ferreterías, ventas y 55 azulejos escondidos.
- Multijugador: ver a los demás, chat, daño entre jugadores (con modo pasivo), ir de copiloto y carreras con invitación.
- Día y noche sincronizados, radio generativa y controles táctiles.

## Cómo funciona

| Archivo | Contenido |
|---|---|
| `server/index.js` | Archivos estáticos y reparto del estado por salas |
| `public/js/world.js` | Geografía, relieve, carreteras, manzanas y colisiones (determinista) |
| `public/js/scenery.js`, `builder.js`, `landmarks.js` | Geometría y carga por cercanía |
| `public/js/main.js` | Bucle, físicas, tráfico, patrulla, encargos y jugadores remotos |
| `public/js/missions.js` | Misiones y carreras: se amplían editando los datos |
| `public/js/net.js` | Red: servidor propio o sala de la página publicada |

El tráfico, los peatones y la patrulla se simulan en cada navegador, así que cada jugador ve los suyos. Cada cliente informa de su propio estado y el servidor no arbitra: es un juego para gente de confianza, no a prueba de trampas.

```bash
npm test
```
