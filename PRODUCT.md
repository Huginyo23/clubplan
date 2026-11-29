# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Entrenadores y jugadores de equipos deportivos amateur y semi-profesionales. Los entrenadores crean equipos, gestionan plantillas de jugadores y lanzan convocatorias. Los jugadores consultan las convocatorias y confirman su asistencia.

## Product Purpose

ClubPlan permite gestionar equipos deportivos y convocatorias en una sola app ligera. Existe para que entrenadores y jugadores organicen partidos, entrenamientos y eventos sin complicaciones. El éxito es que un entrenador pueda lanzar una convocatoria y saber en minutos quién viene.

## Positioning

Todo en uno ligero: equipos, jugadores, convocatorias y calendario en una app sencilla sin funciones innecesarias. Ir al grano.

## Operating Context

Entrenadores crean equipos con un deporte asociado (fútbol, baloncesto, tenis, voleibol, béisbol, rugby, balonmano, hockey). Añaden jugadores por email. Crean convocatorias (partido, entrenamiento, evento) con fecha, lugar y descripción. Jugadores confirman, rechazan o quedan pendientes. Calendario muestra todas las convocatorias. Integración opcional con iSquad API para importar datos.

## Capabilities and Constraints

- Autenticación JWT con roles ENTRENADOR y JUGADOR
- Backend Spring Boot 3.2.5, frontend React 18 + Vite 5
- Base de datos H2 (embebida)
- Despliegue en AWS EC2
- Multi-deporte: nueve deportes con emojis identificativos
- Sin notificaciones push por ahora
- Sincronización con iSquad limitada (no funciona desde EC2)

## Brand Commitments

- Nombre: ClubPlan
- Logo: CP azul sobre fondo transparente (logo.webp)
- Colores principales: púrpura (#6C5CE7) y acentos

## Evidence on Hand

App funcional desplegada en 34.201.37.198. Repositorio en github.com/Huginyo23/clubplan.

## Product Principles

1. Sencillez ante todo: cada pantalla resuelve una tarea sin pasos extra
2. Rapidez: la app carga rápido y las acciones responden al instante
3. Claridad: el estado de cada convocatoria y jugador se ve de un vistazo

## Accessibility & Inclusion

Soporte para prefers-reduced-motion. Sin requisitos WCAG específicos establecidos.
