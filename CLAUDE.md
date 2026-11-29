# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build and Run

### Backend (Spring Boot)
```bash
cd backend
./mvnw spring-boot:run          # dev on port 8080
./mvnw package -DskipTests -q   # build JAR: target/clubplan-1.0.0.jar
```

### Frontend (React + Vite)
```bash
cd frontend
npm install        # first time only
npm run dev        # dev on port 5173, proxies /api to :8080
npm run build      # outputs to dist/
```

### Production build
Frontend is bundled into the backend JAR's static resources:
```bash
cd frontend && npm run build
# copy dist/ contents into backend/src/main/resources/static/
cd ../backend && mvn package -DskipTests -q
sudo java -jar target/clubplan-1.0.0.jar --server.port=80
```

### Deploy to EC2
PEM key: `C:\Users\hugoc\Downloads\ClubPlan3.pem`, user: `ubuntu`. The pom.xml is in `backend/`, not root.
```bash
ssh -i <pem> ubuntu@<IP> "cd /home/ubuntu/clubplan && git pull && cd backend && mvn package -DskipTests -q && sudo kill -9 $(pgrep java) 2>/dev/null; sudo fuser -k 80/tcp 2>/dev/null; nohup sudo java -jar target/clubplan-1.0.0.jar --server.port=80 > /tmp/clubplan.log 2>&1 &"
```

### No test suite
There are no tests configured. `mvn package -DskipTests` is the standard build.

## Architecture

### Backend
Spring Boot 3.2.5 / Java 17 / H2 embedded database (file: `./clubplan-db`). No service layer for most entities — controllers call repositories directly.

- **Auth**: JWT (jjwt 0.12.5), stateless sessions. `JwtFilter` extracts user from token and sets `SecurityContext`. `JwtService` generates/validates tokens. Roles: `ENTRENADOR`, `JUGADOR`.
- **SpaController**: forwards SPA routes (`/`, `/login`, `/register`, `/equipo/{id}`, `/convocatoria/{id}`) to `index.html`. New frontend routes need a matching entry here.
- **SecurityConfig**: public paths include `/api/auth/**`, SPA routes, and static assets (`/assets/**`, `/balls/**`, `/*.webp`, etc.). New static file extensions need adding to the `permitAll` list.
- **DataInit**: seeds an admin user (`admin@clubplan.com` / `admin123`, role ENTRENADOR) on first run.
- **IsquadService**: syncs handball league data from an external API (`resultadosbalonmano.isquad.es`). Does NOT work from EC2 (curl times out).

### Domain model
`Usuario` → has role (ENTRENADOR/JUGADOR)
`Equipo` → belongs to an entrenador, has many jugadores (ManyToMany), has a deporte and optional capitanId
`Convocatoria` → belongs to an equipo, has titulo/fecha/lugar/descripcion/resultado
`Asistencia` → join between Convocatoria and Usuario, estado: PENDIENTE/CONFIRMADO/RECHAZADO
`Liga` → linked to equipo, optional iSquad sync
`Partido` → belongs to liga
`ClasificacionEquipo` → standings within a liga
`Mensaje` → team chat messages

### Frontend
React 18 + Vite 5 + React Router 6. No state management library — local state with `useState`. Single CSS file (`index.css`) with CSS variables for theming (light/dark).

- **api.js**: all API calls. `request()` wrapper adds JWT from localStorage, redirects to `/login` on 401.
- **App.jsx**: routing. `PrivateRoute` checks `getUser()` from localStorage. Navbar only shows when logged in.
- **Pages**: Login, Register, Dashboard, Equipo (team detail), ConvocatoriaDetalle, Perfil, Calendario.
- **Components**: Navbar, LigaSection.

### Frontend → Backend integration
In dev: Vite proxy (`/api` → `localhost:8080`). In production: frontend build output is copied to `backend/src/main/resources/static/` and served from the same JAR.

## Conventions

- Code and UI text in Spanish. Keep variable names in Spanish to match entities.
- No comments in code.
- CSS uses custom properties defined in `:root` / `[data-theme="dark"]`.
- Sport emojis are used for team cards.
- Git: user.name "Hugo Macias", user.email "hugomacias@alumno.florida.es". Do NOT include Co-Authored-By lines in commits.
