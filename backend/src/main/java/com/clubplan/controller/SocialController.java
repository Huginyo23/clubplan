package com.clubplan.controller;

import com.clubplan.entity.*;
import com.clubplan.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
public class SocialController {

    private final EquipoRepository equipoRepository;
    private final UsuarioRepository usuarioRepository;
    private final EncuestaRepository encuestaRepository;
    private final VotoEncuestaRepository votoEncuestaRepository;
    private final MultaRepository multaRepository;

    public SocialController(EquipoRepository equipoRepository,
                           UsuarioRepository usuarioRepository,
                           EncuestaRepository encuestaRepository,
                           VotoEncuestaRepository votoEncuestaRepository,
                           MultaRepository multaRepository) {
        this.equipoRepository = equipoRepository;
        this.usuarioRepository = usuarioRepository;
        this.encuestaRepository = encuestaRepository;
        this.votoEncuestaRepository = votoEncuestaRepository;
        this.multaRepository = multaRepository;
    }

    @PostMapping("/equipos/{id}/invitacion")
    public ResponseEntity<?> generarInvitacion(@PathVariable Long id,
                                                @AuthenticationPrincipal Usuario usuario) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    String codigo = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
                    equipo.setCodigoInvitacion(codigo);
                    equipoRepository.save(equipo);
                    return ResponseEntity.ok(Map.of("codigo", codigo));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @GetMapping("/equipos/{id}/invitacion")
    public ResponseEntity<?> getInvitacion(@PathVariable Long id,
                                            @AuthenticationPrincipal Usuario usuario) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> ResponseEntity.ok(Map.of("codigo", equipo.getCodigoInvitacion() != null ? equipo.getCodigoInvitacion() : "")))
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @PostMapping("/equipos/unirse")
    public ResponseEntity<?> unirse(@RequestBody Map<String, String> body,
                                     @AuthenticationPrincipal Usuario usuario) {
        String codigo = body.get("codigo");
        return equipoRepository.findAll().stream()
                .filter(e -> codigo.equalsIgnoreCase(e.getCodigoInvitacion()))
                .findFirst()
                .map(equipo -> {
                    if (equipo.getEntrenador().getId().equals(usuario.getId())) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Ya eres el entrenador de este equipo"));
                    }
                    if (equipo.getJugadores().stream().anyMatch(j -> j.getId().equals(usuario.getId()))) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Ya estás en este equipo"));
                    }
                    equipo.getJugadores().add(usuario);
                    equipoRepository.save(equipo);
                    return ResponseEntity.ok(Map.of("mensaje", "Te has unido a " + equipo.getNombre(), "equipoId", equipo.getId()));
                })
                .orElse(ResponseEntity.badRequest().body(Map.of("error", "Código de invitación no válido")));
    }

    @GetMapping("/equipos/{id}/encuestas")
    public List<Map<String, Object>> getEncuestas(@PathVariable Long id) {
        return encuestaRepository.findByEquipoIdOrderByFechaDesc(id).stream()
                .map(enc -> {
                    Map<String, Object> data = new HashMap<>();
                    data.put("id", enc.getId());
                    data.put("pregunta", enc.getPregunta());
                    data.put("opciones", enc.getOpciones());
                    data.put("fecha", enc.getFecha().toString());
                    data.put("activa", enc.isActiva());
                    data.put("creador", Map.of("id", enc.getCreador().getId(), "nombre", enc.getCreador().getNombre()));
                    var votos = votoEncuestaRepository.findByEncuestaId(enc.getId());
                    String[] ops = enc.getOpciones().split("\\|");
                    int[] conteo = new int[ops.length];
                    for (var v : votos) {
                        if (v.getOpcionIndex() >= 0 && v.getOpcionIndex() < conteo.length)
                            conteo[v.getOpcionIndex()]++;
                    }
                    data.put("votos", conteo);
                    data.put("totalVotos", votos.size());
                    return data;
                })
                .toList();
    }

    @PostMapping("/equipos/{id}/encuestas")
    public ResponseEntity<?> crearEncuesta(@PathVariable Long id,
                                            @RequestBody Map<String, String> body,
                                            @AuthenticationPrincipal Usuario usuario) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    Encuesta enc = new Encuesta();
                    enc.setEquipo(equipo);
                    enc.setCreador(usuario);
                    enc.setPregunta(body.get("pregunta"));
                    enc.setOpciones(body.get("opciones"));
                    enc.setFecha(LocalDateTime.now());
                    encuestaRepository.save(enc);
                    return ResponseEntity.ok(Map.of("mensaje", "Encuesta creada"));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @PostMapping("/encuestas/{id}/votar")
    public ResponseEntity<?> votar(@PathVariable Long id,
                                    @RequestBody Map<String, Integer> body,
                                    @AuthenticationPrincipal Usuario usuario) {
        return encuestaRepository.findById(id)
                .filter(Encuesta::isActiva)
                .map(enc -> {
                    var existente = votoEncuestaRepository.findByEncuestaIdAndUsuarioId(id, usuario.getId());
                    if (existente.isPresent()) {
                        existente.get().setOpcionIndex(body.get("opcion"));
                        votoEncuestaRepository.save(existente.get());
                    } else {
                        VotoEncuesta voto = new VotoEncuesta();
                        voto.setEncuesta(enc);
                        voto.setUsuario(usuario);
                        voto.setOpcionIndex(body.get("opcion"));
                        votoEncuestaRepository.save(voto);
                    }
                    return ResponseEntity.ok(Map.of("mensaje", "Voto registrado"));
                })
                .orElse(ResponseEntity.badRequest().body(Map.of("error", "Encuesta no encontrada o cerrada")));
    }

    @DeleteMapping("/encuestas/{id}")
    public ResponseEntity<?> eliminarEncuesta(@PathVariable Long id,
                                               @AuthenticationPrincipal Usuario usuario) {
        return encuestaRepository.findById(id)
                .filter(e -> e.getCreador().getId().equals(usuario.getId()))
                .map(enc -> {
                    votoEncuestaRepository.deleteAll(votoEncuestaRepository.findByEncuestaId(id));
                    encuestaRepository.delete(enc);
                    return ResponseEntity.ok(Map.of("mensaje", "Encuesta eliminada"));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @PutMapping("/encuestas/{id}/cerrar")
    public ResponseEntity<?> cerrarEncuesta(@PathVariable Long id,
                                             @AuthenticationPrincipal Usuario usuario) {
        return encuestaRepository.findById(id)
                .filter(e -> e.getCreador().getId().equals(usuario.getId()))
                .map(enc -> {
                    enc.setActiva(false);
                    encuestaRepository.save(enc);
                    return ResponseEntity.ok(Map.of("mensaje", "Encuesta cerrada"));
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @GetMapping("/equipos/{id}/multas")
    public List<Map<String, Object>> getMultas(@PathVariable Long id) {
        return multaRepository.findByEquipoIdOrderByFechaDesc(id).stream()
                .map(m -> {
                    Map<String, Object> data = new HashMap<>();
                    data.put("id", m.getId());
                    data.put("motivo", m.getMotivo());
                    data.put("cantidad", m.getCantidad());
                    data.put("pagada", m.isPagada());
                    data.put("fecha", m.getFecha().toString());
                    data.put("jugador", Map.of("id", m.getJugador().getId(), "nombre", m.getJugador().getNombre()));
                    return data;
                })
                .toList();
    }

    @PostMapping("/equipos/{id}/multas")
    public ResponseEntity<?> crearMulta(@PathVariable Long id,
                                         @RequestBody Map<String, String> body,
                                         @AuthenticationPrincipal Usuario usuario) {
        return equipoRepository.findById(id)
                .filter(e -> e.getEntrenador().getId().equals(usuario.getId()))
                .map(equipo -> {
                    Long jugadorId = Long.parseLong(body.get("jugadorId"));
                    return usuarioRepository.findById(jugadorId)
                            .map(jugador -> {
                                Multa multa = new Multa();
                                multa.setEquipo(equipo);
                                multa.setJugador(jugador);
                                multa.setMotivo(body.get("motivo"));
                                multa.setCantidad(Double.parseDouble(body.getOrDefault("cantidad", "1")));
                                multa.setFecha(LocalDateTime.now());
                                multaRepository.save(multa);
                                return ResponseEntity.ok(Map.of("mensaje", "Multa creada"));
                            })
                            .orElse(ResponseEntity.notFound().build());
                })
                .orElse(ResponseEntity.status(403).body(Map.of("error", "No tienes permiso")));
    }

    @PutMapping("/multas/{id}/pagar")
    public ResponseEntity<?> pagarMulta(@PathVariable Long id,
                                         @AuthenticationPrincipal Usuario usuario) {
        return multaRepository.findById(id)
                .map(multa -> {
                    multa.setPagada(true);
                    multaRepository.save(multa);
                    return ResponseEntity.ok(Map.of("mensaje", "Multa pagada"));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/multas/{id}")
    public ResponseEntity<?> eliminarMulta(@PathVariable Long id,
                                            @AuthenticationPrincipal Usuario usuario) {
        return multaRepository.findById(id)
                .map(multa -> {
                    if (!multa.getEquipo().getEntrenador().getId().equals(usuario.getId()))
                        return ResponseEntity.status(403).body(Map.of("error", "No tienes permiso"));
                    multaRepository.delete(multa);
                    return ResponseEntity.ok(Map.of("mensaje", "Multa eliminada"));
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
