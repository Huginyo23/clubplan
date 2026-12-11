package com.clubplan.repository;

import com.clubplan.entity.Nota;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface NotaRepository extends JpaRepository<Nota, Long> {
    List<Nota> findByEquipoIdAndJugadorIdOrderByFechaDesc(Long equipoId, Long jugadorId);
    List<Nota> findByEquipoIdOrderByFechaDesc(Long equipoId);
}
