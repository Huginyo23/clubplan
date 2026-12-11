package com.clubplan.repository;

import com.clubplan.entity.Encuesta;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface EncuestaRepository extends JpaRepository<Encuesta, Long> {
    List<Encuesta> findByEquipoIdOrderByFechaDesc(Long equipoId);
}
