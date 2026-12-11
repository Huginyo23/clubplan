package com.clubplan.controller;

import com.clubplan.entity.Usuario;
import com.clubplan.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final UsuarioRepository usuarioRepository;
    private final EquipoRepository equipoRepository;
    private final ConvocatoriaRepository convocatoriaRepository;
    private final AsistenciaRepository asistenciaRepository;
    private final MensajeRepository mensajeRepository;
    private final LigaRepository ligaRepository;
    private final EncuestaRepository encuestaRepository;
    private final MultaRepository multaRepository;

    public AdminController(UsuarioRepository usuarioRepository,
                           EquipoRepository equipoRepository,
                           ConvocatoriaRepository convocatoriaRepository,
                           AsistenciaRepository asistenciaRepository,
                           MensajeRepository mensajeRepository,
                           LigaRepository ligaRepository,
                           EncuestaRepository encuestaRepository,
                           MultaRepository multaRepository) {
        this.usuarioRepository = usuarioRepository;
        this.equipoRepository = equipoRepository;
        this.convocatoriaRepository = convocatoriaRepository;
        this.asistenciaRepository = asistenciaRepository;
        this.mensajeRepository = mensajeRepository;
        this.ligaRepository = ligaRepository;
        this.encuestaRepository = encuestaRepository;
        this.multaRepository = multaRepository;
    }

    private boolean esAdmin(Usuario u) {
        return u != null && "admin@clubplan.com".equals(u.getEmail());
    }

    @GetMapping("/stats")
    public ResponseEntity<?> stats(@AuthenticationPrincipal Usuario usuario) {
        if (!esAdmin(usuario)) return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        var stats = new HashMap<String, Object>();
        stats.put("totalUsuarios", usuarioRepository.count());
        stats.put("totalEquipos", equipoRepository.count());
        stats.put("totalConvocatorias", convocatoriaRepository.count());
        stats.put("totalLigas", ligaRepository.count());
        stats.put("totalEncuestas", encuestaRepository.count());
        stats.put("totalMultas", multaRepository.count());

        var entrenadores = usuarioRepository.findAll().stream().filter(u -> "ENTRENADOR".equals(u.getRol())).count();
        var jugadores = usuarioRepository.findAll().stream().filter(u -> "JUGADOR".equals(u.getRol())).count();
        stats.put("entrenadores", entrenadores);
        stats.put("jugadores", jugadores);

        return ResponseEntity.ok(stats);
    }

    @GetMapping("/usuarios")
    public ResponseEntity<?> usuarios(@AuthenticationPrincipal Usuario usuario) {
        if (!esAdmin(usuario)) return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        var lista = usuarioRepository.findAll().stream().map(u -> {
            var m = new HashMap<String, Object>();
            m.put("id", u.getId());
            m.put("nombre", u.getNombre());
            m.put("email", u.getEmail());
            m.put("rol", u.getRol());
            m.put("foto", u.getFoto());
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/equipos")
    public ResponseEntity<?> equipos(@AuthenticationPrincipal Usuario usuario) {
        if (!esAdmin(usuario)) return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        var lista = equipoRepository.findAll().stream().map(e -> {
            var m = new HashMap<String, Object>();
            m.put("id", e.getId());
            m.put("nombre", e.getNombre());
            m.put("deporte", e.getDeporte());
            m.put("entrenador", e.getEntrenador().getNombre());
            m.put("entrenadorEmail", e.getEntrenador().getEmail());
            m.put("numJugadores", e.getJugadores() != null ? e.getJugadores().size() : 0);
            m.put("color", e.getColor());
            m.put("escudo", e.getEscudo());
            m.put("codigoInvitacion", e.getCodigoInvitacion());
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/convocatorias")
    public ResponseEntity<?> convocatorias(@AuthenticationPrincipal Usuario usuario) {
        if (!esAdmin(usuario)) return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        var lista = convocatoriaRepository.findAll().stream().map(c -> {
            var m = new HashMap<String, Object>();
            m.put("id", c.getId());
            m.put("titulo", c.getTitulo());
            m.put("fecha", c.getFecha());
            m.put("lugar", c.getLugar());
            m.put("resultado", c.getResultado());
            m.put("equipoNombre", c.getEquipo().getNombre());
            m.put("equipoId", c.getEquipo().getId());
            var asistencias = asistenciaRepository.findByConvocatoriaId(c.getId());
            var confirmados = asistencias.stream().filter(a -> "CONFIRMADO".equals(a.getEstado())).count();
            var rechazados = asistencias.stream().filter(a -> "RECHAZADO".equals(a.getEstado())).count();
            var pendientesA = asistencias.stream().filter(a -> "PENDIENTE".equals(a.getEstado())).count();
            m.put("confirmados", confirmados);
            m.put("rechazados", rechazados);
            m.put("pendientes", pendientesA);
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(lista);
    }

    @GetMapping("/multas")
    public ResponseEntity<?> multas(@AuthenticationPrincipal Usuario usuario) {
        if (!esAdmin(usuario)) return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        var lista = multaRepository.findAll().stream().map(mu -> {
            var m = new HashMap<String, Object>();
            m.put("id", mu.getId());
            m.put("motivo", mu.getMotivo());
            m.put("cantidad", mu.getCantidad());
            m.put("pagada", mu.isPagada());
            m.put("fecha", mu.getFecha());
            m.put("jugador", mu.getJugador().getNombre());
            m.put("equipoNombre", mu.getEquipo().getNombre());
            return m;
        }).collect(Collectors.toList());
        return ResponseEntity.ok(lista);
    }

    @PutMapping("/usuarios/{id}/rol")
    public ResponseEntity<?> cambiarRol(@PathVariable Long id,
                                         @RequestBody Map<String, String> body,
                                         @AuthenticationPrincipal Usuario usuario) {
        if (!esAdmin(usuario)) return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        String nuevoRol = body.get("rol");
        if (nuevoRol == null || (!nuevoRol.equals("ENTRENADOR") && !nuevoRol.equals("JUGADOR"))) {
            return ResponseEntity.badRequest().body(Map.of("error", "Rol inválido"));
        }
        return usuarioRepository.findById(id).map(u -> {
            u.setRol(Usuario.Rol.valueOf(nuevoRol));
            usuarioRepository.save(u);
            return ResponseEntity.ok(Map.of("mensaje", "Rol actualizado", "rol", nuevoRol));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/usuarios/{id}")
    public ResponseEntity<?> eliminarUsuario(@PathVariable Long id,
                                              @AuthenticationPrincipal Usuario usuario) {
        if (!esAdmin(usuario)) return ResponseEntity.status(403).body(Map.of("error", "No autorizado"));
        if (id.equals(usuario.getId())) return ResponseEntity.badRequest().body(Map.of("error", "No puedes eliminarte a ti mismo"));
        return usuarioRepository.findById(id).map(u -> {
            equipoRepository.findAll().forEach(e -> {
                if (e.getJugadores() != null && e.getJugadores().removeIf(j -> j.getId().equals(id))) {
                    equipoRepository.save(e);
                }
            });
            asistenciaRepository.findAll().stream()
                .filter(a -> a.getUsuario().getId().equals(id))
                .forEach(asistenciaRepository::delete);
            mensajeRepository.findAll().stream()
                .filter(m -> m.getUsuario().getId().equals(id))
                .forEach(mensajeRepository::delete);
            multaRepository.findAll().stream()
                .filter(m -> m.getJugador().getId().equals(id))
                .forEach(multaRepository::delete);
            usuarioRepository.delete(u);
            return ResponseEntity.ok(Map.of("mensaje", "Usuario eliminado"));
        }).orElse(ResponseEntity.notFound().build());
    }
}
