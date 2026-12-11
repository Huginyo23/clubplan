package com.clubplan.repository;

import com.clubplan.entity.Multa;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface MultaRepository extends JpaRepository<Multa, Long> {
    List<Multa> findByEquipoIdOrderByFechaDesc(Long equipoId);
}
