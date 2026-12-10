package com.clubplan.controller;

import com.clubplan.entity.Usuario;
import com.clubplan.repository.UsuarioRepository;
import com.clubplan.service.JwtService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import com.clubplan.entity.Asistencia;
import com.clubplan.entity.Equipo;
import com.clubplan.repository.AsistenciaRepository;
import com.clubplan.repository.EquipoRepository;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AsistenciaRepository asistenciaRepository;
    private final EquipoRepository equipoRepository;

    public AuthController(UsuarioRepository usuarioRepository,
                          PasswordEncoder passwordEncoder,
                          JwtService jwtService,
                          AsistenciaRepository asistenciaRepository,
                          EquipoRepository equipoRepository) {
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.asistenciaRepository = asistenciaRepository;
        this.equipoRepository = equipoRepository;
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        if (usuarioRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("error", "El email ya existe"));
        }

        Usuario usuario = new Usuario();
        usuario.setNombre(body.get("nombre"));
        usuario.setEmail(email);
        usuario.setPassword(passwordEncoder.encode(body.get("password")));
        usuario.setRol(Usuario.Rol.valueOf(body.getOrDefault("rol", "JUGADOR")));

        usuarioRepository.save(usuario);
        String token = jwtService.generateToken(usuario.getId(), usuario.getEmail());

        return ResponseEntity.ok(Map.of("token", token, "usuario", Map.of(
                "id", usuario.getId(),
                "nombre", usuario.getNombre(),
                "email", usuario.getEmail(),
                "rol", usuario.getRol()
        )));
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        return usuarioRepository.findByEmail(body.get("email"))
                .filter(u -> passwordEncoder.matches(body.get("password"), u.getPassword()))
                .map(u -> {
                    String token = jwtService.generateToken(u.getId(), u.getEmail());
                    return ResponseEntity.ok(Map.of("token", token, "usuario", Map.of(
                            "id", u.getId(),
                            "nombre", u.getNombre(),
                            "email", u.getEmail(),
                            "rol", u.getRol()
                    )));
                })
                .orElse(ResponseEntity.status(401).body(Map.of("error", "Credenciales incorrectas")));
    }

    @GetMapping("/perfil")
    public ResponseEntity<?> perfil(@AuthenticationPrincipal Usuario usuario) {
        Map<String, Object> data = new HashMap<>();
        data.put("id", usuario.getId());
        data.put("nombre", usuario.getNombre());
        data.put("email", usuario.getEmail());
        data.put("rol", usuario.getRol());
        data.put("foto", usuario.getFoto());
        return ResponseEntity.ok(data);
    }

    @PutMapping("/perfil")
    public ResponseEntity<?> editarPerfil(@AuthenticationPrincipal Usuario usuario,
                                           @RequestBody Map<String, String> body) {
        if (body.containsKey("nombre")) {
            usuario.setNombre(body.get("nombre"));
        }
        if (body.containsKey("password") && !body.get("password").isEmpty()) {
            usuario.setPassword(passwordEncoder.encode(body.get("password")));
        }
        if (body.containsKey("foto")) {
            usuario.setFoto(body.get("foto"));
        }
        usuarioRepository.save(usuario);
        Map<String, Object> usuarioData = new HashMap<>();
        usuarioData.put("id", usuario.getId());
        usuarioData.put("nombre", usuario.getNombre());
        usuarioData.put("email", usuario.getEmail());
        usuarioData.put("rol", usuario.getRol());
        usuarioData.put("foto", usuario.getFoto());
        return ResponseEntity.ok(Map.of("mensaje", "Perfil actualizado", "usuario", usuarioData));
    }

    @GetMapping("/perfil/stats")
    public ResponseEntity<?> perfilStats(@AuthenticationPrincipal Usuario usuario) {
        List<Asistencia> todas = asistenciaRepository.findByUsuarioId(usuario.getId());
        long total = todas.size();
        long confirmados = todas.stream().filter(a -> a.getEstado() == Asistencia.Estado.CONFIRMADO).count();
        long rechazados = todas.stream().filter(a -> a.getEstado() == Asistencia.Estado.RECHAZADO).count();
        long pendientes = todas.stream().filter(a -> a.getEstado() == Asistencia.Estado.PENDIENTE).count();

        int porcentaje = total > 0 ? (int) Math.round(confirmados * 100.0 / total) : 0;

        int racha = 0;
        List<Asistencia> ordenadas = todas.stream()
                .filter(a -> a.getFechaRespuesta() != null)
                .sorted((a, b) -> b.getFechaRespuesta().compareTo(a.getFechaRespuesta()))
                .toList();
        for (Asistencia a : ordenadas) {
            if (a.getEstado() == Asistencia.Estado.CONFIRMADO) racha++;
            else break;
        }

        List<Equipo> equipos = new java.util.ArrayList<>();
        equipos.addAll(equipoRepository.findByEntrenadorId(usuario.getId()));
        equipos.addAll(equipoRepository.findByJugadorId(usuario.getId()));

        Map<String, Object> data = new HashMap<>();
        data.put("total", total);
        data.put("confirmados", confirmados);
        data.put("rechazados", rechazados);
        data.put("pendientes", pendientes);
        data.put("porcentaje", porcentaje);
        data.put("racha", racha);
        data.put("equipos", equipos.size());
        return ResponseEntity.ok(data);
    }
}
