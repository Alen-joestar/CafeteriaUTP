package com.utp.cafeteria.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.utp.cafeteria.model.ProblemaConocido;

public interface ProblemaConocidoRepository extends JpaRepository<ProblemaConocido, Long> {
    List<ProblemaConocido> findAllByOrderByIdDesc();

    Optional<ProblemaConocido> findFirstByTipoIncidenteRelacionadoIgnoreCaseAndEstadoNotOrderByIdDesc(
            String tipoIncidenteRelacionado, String estadoExcluido);
}
