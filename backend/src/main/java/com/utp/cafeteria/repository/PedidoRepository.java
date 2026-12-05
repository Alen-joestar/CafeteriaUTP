package com.utp.cafeteria.repository;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.utp.cafeteria.model.Pedido;

public interface PedidoRepository extends JpaRepository<Pedido, Long> {
    @Query("select distinct p from Pedido p join fetch p.cliente left join fetch p.items i left join fetch i.producto where (cast(:estado as string) is null or upper(p.estado) = upper(cast(:estado as string))) and (:clienteId is null or p.cliente.id = :clienteId)")
    List<Pedido> buscar(@Param("estado") String estado, @Param("clienteId") Long clienteId);

    @Query("select distinct p from Pedido p join fetch p.cliente left join fetch p.items i left join fetch i.producto where p.id = :id")
    java.util.Optional<Pedido> buscarPorIdCompleto(@Param("id") Long id);

    @Query("select p.id from Pedido p where upper(p.estado) in ('ENTREGADO', 'CANCELADO') and (:clienteId is null or p.cliente.id = :clienteId) and (cast(:estado as string) is null or upper(p.estado) = upper(cast(:estado as string))) order by p.id desc")
    Page<Long> buscarIdsHistorial(@Param("clienteId") Long clienteId, @Param("estado") String estado, Pageable pageable);

    @Query("select distinct p from Pedido p join fetch p.cliente left join fetch p.items i left join fetch i.producto where p.id in :ids order by p.id desc")
    List<Pedido> buscarPorIdsCompletos(@Param("ids") List<Long> ids);

    @Query("select distinct p from Pedido p join fetch p.cliente join fetch p.items i left join fetch i.producto where i.producto.id = :productoId order by p.id desc")
    List<Pedido> buscarPorProductoId(@Param("productoId") Long productoId);

    @Query("select coalesce(sum(p.total), 0) from Pedido p where upper(p.estado) = 'ENTREGADO' and substring(p.fechaRegistro, 1, 10) = :fecha")
    Double recaudarPorFecha(@Param("fecha") String fecha);

    boolean existsByReferenciaPagoIgnoreCase(String referenciaPago);
}
