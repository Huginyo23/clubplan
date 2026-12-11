package com.clubplan.repository;

import com.clubplan.entity.VotoEncuesta;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface VotoEncuestaRepository extends JpaRepository<VotoEncuesta, Long> {
    List<VotoEncuesta> findByEncuestaId(Long encuestaId);
    Optional<VotoEncuesta> findByEncuestaIdAndUsuarioId(Long encuestaId, Long usuarioId);
}
