package com.utp.cafeteria.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.utp.cafeteria.model.Incidencia;

public interface IncidenciaRepository extends JpaRepository<Incidencia, Long> {
    @Query("select i from Incidencia i join fetch i.reportante left join fetch i.pedido left join fetch i.problema " +
           "where (:reportanteId is null or i.reportante.id = :reportanteId) " +
           "and (cast(:categoria as string) is null or upper(i.categoriaTicket) = upper(cast(:categoria as string))) " +
           "and (cast(:estado as string) is null or upper(i.estado) = upper(cast(:estado as string))) " +
           "and (cast(:prioridad as string) is null or upper(i.prioridad) = upper(cast(:prioridad as string))) " +
           "order by i.id desc")
    List<Incidencia> buscar(@Param("reportanteId") Long reportanteId,
            @Param("categoria") String categoria,
            @Param("estado") String estado,
            @Param("prioridad") String prioridad);

    @Query("select i from Incidencia i join fetch i.reportante left join fetch i.pedido left join fetch i.problema where i.id = :id")
    Optional<Incidencia> buscarPorIdCompleto(@Param("id") Long id);

    @Query("select i from Incidencia i join fetch i.reportante left join fetch i.pedido left join fetch i.problema where i.pedido.id = :pedidoId order by i.id desc")
    List<Incidencia> buscarPorPedidoId(@Param("pedidoId") Long pedidoId);
}
