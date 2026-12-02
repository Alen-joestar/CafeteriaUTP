package com.utp.cafeteria.repository;

import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import com.utp.cafeteria.model.Usuario;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByCodigo(String codigo);

    @Query("select u from Usuario u where lower(u.codigo) = lower(:identificador) or lower(u.correo) = lower(:identificador)")
    Optional<Usuario> buscarPorIdentificador(@Param("identificador") String identificador);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Usuario u where u.id = :id")
    Optional<Usuario> buscarPorIdParaActualizar(@Param("id") Long id);
}
