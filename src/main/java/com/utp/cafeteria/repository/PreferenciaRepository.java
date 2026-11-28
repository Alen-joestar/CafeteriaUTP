package com.utp.cafeteria.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.utp.cafeteria.model.PreferenciaUsuario;

public interface PreferenciaRepository extends JpaRepository<PreferenciaUsuario, Long> {
}
