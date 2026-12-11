package com.clubplan.controller;

import com.clubplan.entity.Equipo;
import com.clubplan.entity.Mensaje;
import com.clubplan.entity.Nota;
import com.clubplan.entity.Usuario;
import com.clubplan.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

@RestController
@RequestMapping("/api/equipos")
public class EquipoController {

    private final EquipoRepository equipoRepository;
    private final UsuarioRepository usuarioRepository;
    private final ConvocatoriaRepository convocatoriaRepository;
    private final AsistenciaRepository asistenciaRepository;
    private final MensajeRepository mensajeRepository;
    private final NotaRepository notaRepository;
    private final LigaRepository ligaRepository;
    private final PartidoRepository partidoRepository;
    private final ClasificacionEquipoRepository clasificacionEquipoRepository;
    private final EncuestaRepository encuestaRepository;
    private final VotoEncuestaRepository votoEncuestaRepository;
    private final MultaRepository multaRepository;

    public EquipoController(EquipoRepository equipoRepository,
                            UsuarioRepository usuarioRepository,
                            ConvocatoriaRepository convocatoriaRepository,
                            AsistenciaRepository asistenciaRepository,
                            MensajeRepository mensajeRepository,
                            NotaRepository notaRepository,
                            LigaRepository ligaRepository,
                            PartidoRepository partidoRepository,
                            ClasificacionEquipoRepository clasificacionEquipoRepository,
                            EncuestaRepository encuestaRepository,
                            VotoEncuestaRepository votoEncuestaRepository,
                            MultaRepository multaRepository) {
        this.equipoRepository = equipoRepository;
        this.usuarioRepository = usuarioRepository;
        this.convocatoriaRepository = convocatoriaRepository;
        this.asistenciaRepository = asistenciaRepository;
        this.mensajeRepository = mensajeRepository;
        this.notaRepository = notaRepository;
        this.ligaRepository = ligaRepository;
        this.partidoRepository = partidoRepository;
        this.clasificacionEquipoRepository = clasificacionEquipoRepository;
        this.encuestaRepository = encuestaRepository;
        this.votoEncuestaRepository = votoEncuestaRepository;
        this.multaRepository = multaRepository;
    }

    @GetMapping
    public List<Equipo> misEquipos(@AuthenticationPrincipal Usuario usuario) {
        List<Equipo> comoEntrenador = equipoRepository.findByEntrenadorId(usuario.getId());
        List<Equipo> comoJugador = equipoRepository.findByJugadorId(usuario.getId());
        return Stream.concat(comoEntrenador.stream(), comoJugador.stream()).distinct().toList();
    }

    @PostMapping
    public ResponseEntity<?> crear(@AuthenticationPrincipal Usuario usuario,
                                   @RequestBody Map<String, String> body) {
        if (usuario.getRol() != Usuario.Rol.ENTRENADOR) {
            return ResponseEntity.status(403).body(Map.of("error", "Solo los entrenadores pueden crear equipos"));
        }

        Equipo equipo = new Equipo();
        equipo.setNombre(body.get("nombre"));
        equipo.setDeporte(body.getOrDefault("deporte", "futbol"));
        equipo.setEntrenador(usuario);
        equipoRepository.save(equipo);
        return ResponseEntity.ok(equipo);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> eliminar(@PathVariable Long id,
                                      @AuthenticationPrincipal Usuario usuario) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    var convocatorias = convocatoriaRepository.findByEquipoIdOrderByFechaDesc(equipo.getId());
                    for (var conv : convocatorias) {
                        asistenciaRepository.deleteAll(asistenciaRepository.findByConvocatoriaId(conv.getId()));
                    }
                    convocatoriaRepository.deleteAll(convocatorias);
                    for (var liga : ligaRepository.findByEquipoId(equipo.getId())) {
                        clasificacionEquipoRepository.deleteAll(clasificacionEquipoRepository.findByLigaIdOrderByPosicionAsc(liga.getId()));
                        partidoRepository.deleteAll(partidoRepository.findByLigaIdOrderByJornadaAsc(liga.getId()));
                    }
                    ligaRepository.deleteAll(ligaRepository.findByEquipoId(equipo.getId()));
                    mensajeRepository.deleteAll(mensajeRepository.findByEquipoIdOrderByFechaAsc(equipo.getId()));
                    notaRepository.deleteAll(notaRepository.findByEquipoIdOrderByFechaDesc(equipo.getId()));
                    for (var enc : encuestaRepository.findByEquipoIdOrderByFechaDesc(equipo.getId())) {
                        votoEncuestaRepository.deleteAll(votoEncuestaRepository.findByEncuestaId(enc.getId()));
                    }
                    encuestaRepository.deleteAll(encuestaRepository.findByEquipoIdOrderByFechaDesc(equipo.getId()));
                    multaRepository.deleteAll(multaRepository.findByEquipoIdOrderByFechaDesc(equipo.getId()));
                    equipo.getJugadores().clear();
                    equipoRepository.save(equipo);
                    equipoRepository.delete(equipo);
                    return ResponseEntity.ok(Map.of("mensaje", "Equipo eliminado"));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> editar(@PathVariable Long id,
                                     @AuthenticationPrincipal Usuario usuario,
                                     @RequestBody Map<String, String> body) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    if (body.containsKey("nombre")) equipo.setNombre(body.get("nombre"));
                    if (body.containsKey("deporte")) equipo.setDeporte(body.get("deporte"));
                    if (body.containsKey("color")) equipo.setColor(body.get("color"));
                    if (body.containsKey("escudo")) equipo.setEscudo(body.get("escudo"));
                    equipoRepository.save(equipo);
                    return ResponseEntity.ok(Map.of("mensaje", "Equipo actualizado"));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> detalle(@PathVariable Long id) {
        return equipoRepository.findById(id)
                .map(equipo -> {
                    var data = new java.util.HashMap<String, Object>();
                    data.put("id", equipo.getId());
                    data.put("nombre", equipo.getNombre());
                    data.put("deporte", equipo.getDeporte());
                    data.put("entrenador", Map.of("id", equipo.getEntrenador().getId(), "nombre", equipo.getEntrenador().getNombre()));
                    data.put("jugadores", equipo.getJugadores().stream().map(j -> Map.of("id", j.getId(), "nombre", j.getNombre(), "email", j.getEmail())).toList());
                    data.put("capitanId", equipo.getCapitanId());
                    data.put("color", equipo.getColor());
                    data.put("escudo", equipo.getEscudo());
                    return ResponseEntity.ok(data);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping("/{id}/jugadores")
    public ResponseEntity<?> addJugador(@PathVariable Long id,
                                        @AuthenticationPrincipal Usuario usuario,
                                        @RequestBody Map<String, String> body) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    return usuarioRepository.findByEmail(body.get("email"))
                            .map(jugador -> {
                                equipo.getJugadores().add(jugador);
                                equipoRepository.save(equipo);
                                return ResponseEntity.ok(Map.of("mensaje", "Jugador añadido"));
                            })
                            .orElse(ResponseEntity.badRequest().body(Map.of("error", "Usuario no encontrado")));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @GetMapping("/ranking")
    public List<Map<String, Object>> ranking(@AuthenticationPrincipal Usuario usuario) {
        List<Equipo> equipos = new ArrayList<>();
        equipos.addAll(equipoRepository.findByEntrenadorId(usuario.getId()));
        equipos.addAll(equipoRepository.findByJugadorId(usuario.getId()));
        List<Map<String, Object>> result = new ArrayList<>();
        for (var equipo : equipos.stream().distinct().toList()) {
            var convocatorias = convocatoriaRepository.findByEquipoIdOrderByFechaDesc(equipo.getId());
            int totalConv = convocatorias.size();
            long totalConfirmados = 0;
            long totalAsistencias = 0;
            for (var conv : convocatorias) {
                var asistencias = asistenciaRepository.findByConvocatoriaId(conv.getId());
                for (var a : asistencias) {
                    totalAsistencias++;
                    if (a.getEstado() == com.clubplan.entity.Asistencia.Estado.CONFIRMADO) totalConfirmados++;
                }
            }
            Map<String, Object> data = new HashMap<>();
            data.put("id", equipo.getId());
            data.put("nombre", equipo.getNombre());
            data.put("deporte", equipo.getDeporte());
            data.put("escudo", equipo.getEscudo());
            data.put("color", equipo.getColor());
            data.put("jugadores", equipo.getJugadores().size());
            data.put("convocatorias", totalConv);
            data.put("porcentaje", totalAsistencias > 0 ? Math.round(totalConfirmados * 100.0 / totalAsistencias) : 0);
            result.add(data);
        }
        result.sort((a, b) -> Long.compare((long) b.get("porcentaje"), (long) a.get("porcentaje")));
        return result;
    }

    @GetMapping("/{id}/estadisticas")
    public ResponseEntity<?> estadisticas(@PathVariable Long id) {
        return equipoRepository.findById(id)
                .map(equipo -> {
                    var convocatorias = convocatoriaRepository.findByEquipoIdOrderByFechaDesc(equipo.getId());
                    int totalConv = convocatorias.size();
                    List<Map<String, Object>> jugadores = new ArrayList<>();
                    for (var jugador : equipo.getJugadores()) {
                        long confirmados = 0;
                        long rechazados = 0;
                        long pendientes = 0;
                        for (var conv : convocatorias) {
                            var asistencias = asistenciaRepository.findByConvocatoriaId(conv.getId());
                            for (var a : asistencias) {
                                if (a.getUsuario().getId().equals(jugador.getId())) {
                                    switch (a.getEstado()) {
                                        case CONFIRMADO -> confirmados++;
                                        case RECHAZADO -> rechazados++;
                                        default -> pendientes++;
                                    }
                                }
                            }
                        }
                        Map<String, Object> stats = new HashMap<>();
                        stats.put("id", jugador.getId());
                        stats.put("nombre", jugador.getNombre());
                        stats.put("confirmados", confirmados);
                        stats.put("rechazados", rechazados);
                        stats.put("pendientes", pendientes);
                        stats.put("porcentaje", totalConv > 0 ? Math.round(confirmados * 100.0 / totalConv) : 0);
                        jugadores.add(stats);
                    }
                    return ResponseEntity.ok(Map.of("totalConvocatorias", totalConv, "jugadores", jugadores));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/estadisticas/mensual")
    public ResponseEntity<?> estadisticasMensual(@PathVariable Long id) {
        return equipoRepository.findById(id)
                .map(equipo -> {
                    var convocatorias = convocatoriaRepository.findByEquipoIdOrderByFechaDesc(equipo.getId());
                    Map<String, long[]> meses = new java.util.TreeMap<>();
                    for (var conv : convocatorias) {
                        String mes = conv.getFecha().toLocalDate().getYear() + "-" +
                                String.format("%02d", conv.getFecha().toLocalDate().getMonthValue());
                        meses.putIfAbsent(mes, new long[]{0, 0});
                        var asistencias = asistenciaRepository.findByConvocatoriaId(conv.getId());
                        for (var a : asistencias) {
                            meses.get(mes)[1]++;
                            if (a.getEstado() == com.clubplan.entity.Asistencia.Estado.CONFIRMADO)
                                meses.get(mes)[0]++;
                        }
                    }
                    List<Map<String, Object>> result = new ArrayList<>();
                    for (var entry : meses.entrySet()) {
                        Map<String, Object> m = new HashMap<>();
                        m.put("mes", entry.getKey());
                        m.put("confirmados", entry.getValue()[0]);
                        m.put("total", entry.getValue()[1]);
                        m.put("porcentaje", entry.getValue()[1] > 0 ? Math.round(entry.getValue()[0] * 100.0 / entry.getValue()[1]) : 0);
                        result.add(m);
                    }
                    return ResponseEntity.ok(result);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}/jugadores/{jugadorId}")
    public ResponseEntity<?> removeJugador(@PathVariable Long id,
                                            @PathVariable Long jugadorId,
                                            @AuthenticationPrincipal Usuario usuario) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    equipo.getJugadores().removeIf(j -> j.getId().equals(jugadorId));
                    equipoRepository.save(equipo);
                    return ResponseEntity.ok(Map.of("mensaje", "Jugador eliminado del equipo"));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @PutMapping("/{id}/capitan")
    public ResponseEntity<?> setCapitan(@PathVariable Long id,
                                         @AuthenticationPrincipal Usuario usuario,
                                         @RequestBody Map<String, Long> body) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    equipo.setCapitanId(body.get("capitanId"));
                    equipoRepository.save(equipo);
                    return ResponseEntity.ok(Map.of("mensaje", "Capitán asignado"));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @GetMapping("/{id}/mensajes")
    public List<Map<String, Object>> getMensajes(@PathVariable Long id) {
        return mensajeRepository.findByEquipoIdOrderByFechaAsc(id).stream()
                .map(m -> {
                    Map<String, Object> data = new HashMap<>();
                    data.put("id", m.getId());
                    data.put("texto", m.getTexto());
                    data.put("fecha", m.getFecha().toString());
                    data.put("usuario", Map.of("id", m.getUsuario().getId(), "nombre", m.getUsuario().getNombre()));
                    return data;
                })
                .toList();
    }

    @PostMapping("/{id}/mensajes")
    public ResponseEntity<?> enviarMensaje(@PathVariable Long id,
                                            @AuthenticationPrincipal Usuario usuario,
                                            @RequestBody Map<String, String> body) {
        return equipoRepository.findById(id)
                .map(equipo -> {
                    Mensaje mensaje = new Mensaje();
                    mensaje.setEquipo(equipo);
                    mensaje.setUsuario(usuario);
                    mensaje.setTexto(body.get("texto"));
                    mensaje.setFecha(LocalDateTime.now());
                    mensajeRepository.save(mensaje);
                    return ResponseEntity.ok(Map.of("mensaje", "Mensaje enviado"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/{id}/notas")
    public ResponseEntity<?> getNotas(@PathVariable Long id,
                                       @RequestParam(required = false) Long jugadorId,
                                       @AuthenticationPrincipal Usuario usuario) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    List<Nota> notas = jugadorId != null
                            ? notaRepository.findByEquipoIdAndJugadorIdOrderByFechaDesc(id, jugadorId)
                            : notaRepository.findByEquipoIdOrderByFechaDesc(id);
                    return ResponseEntity.ok(notas);
                })
                .orElse(ResponseEntity.status(403).body(null));
    }

    @PostMapping("/{id}/notas")
    public ResponseEntity<?> crearNota(@PathVariable Long id,
                                        @RequestBody Map<String, String> body,
                                        @AuthenticationPrincipal Usuario usuario) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    Long jugadorId = Long.parseLong(body.get("jugadorId"));
                    return usuarioRepository.findById(jugadorId)
                            .map(jugador -> {
                                Nota nota = new Nota();
                                nota.setEquipo(equipo);
                                nota.setJugador(jugador);
                                nota.setEntrenador(usuario);
                                nota.setTexto(body.get("texto"));
                                nota.setFecha(LocalDateTime.now());
                                notaRepository.save(nota);
                                return ResponseEntity.ok(Map.of("mensaje", "Nota guardada"));
                            })
                            .orElse(ResponseEntity.notFound().build());
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @DeleteMapping("/notas/{notaId}")
    public ResponseEntity<?> eliminarNota(@PathVariable Long notaId,
                                           @AuthenticationPrincipal Usuario usuario) {
        return notaRepository.findById(notaId)
                .filter(n -> n.getEntrenador().getId().equals(usuario.getId()))
                .map(nota -> {
                    notaRepository.delete(nota);
                    return ResponseEntity.ok(Map.of("mensaje", "Nota eliminada"));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
