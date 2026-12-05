package com.utp.cafeteria.repository;

import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.utp.cafeteria.model.Producto;

public interface ProductoRepository extends JpaRepository<Producto, Long> {
    @Query("select p from Producto p where (cast(:categoria as string) is null or upper(p.categoria) = upper(cast(:categoria as string))) and (:disponible is null or p.disponible = :disponible)")
    List<Producto> buscar(@Param("categoria") String categoria, @Param("disponible") Boolean disponible);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Producto p where p.id = :id")
    Optional<Producto> buscarPorIdParaActualizar(@Param("id") Long id);
}
