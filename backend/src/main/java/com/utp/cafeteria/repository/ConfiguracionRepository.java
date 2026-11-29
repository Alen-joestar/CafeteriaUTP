package com.utp.cafeteria.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.utp.cafeteria.model.ConfiguracionSistema;

public interface ConfiguracionRepository extends JpaRepository<ConfiguracionSistema, String> {
}
