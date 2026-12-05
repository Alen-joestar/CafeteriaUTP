package com.utp.cafeteria.repository;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.utp.cafeteria.model.AuditoriaEvento;

public interface AuditoriaRepository extends JpaRepository<AuditoriaEvento, Long> {
    @Query("select a from AuditoriaEvento a where (cast(:entidad as string) is null or upper(a.entidad) = upper(cast(:entidad as string))) order by a.id desc")
    Page<AuditoriaEvento> buscarPaginado(@Param("entidad") String entidad, Pageable pageable);

    @Query("select a from AuditoriaEvento a where upper(a.entidad) = 'COCINA' and a.fecha >= :desde and a.fecha <= :hasta order by a.fecha asc")
    List<AuditoriaEvento> buscarEventosCocinaEnRango(@Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);
}
