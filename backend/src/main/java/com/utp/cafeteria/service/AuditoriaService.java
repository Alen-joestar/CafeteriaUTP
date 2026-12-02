package com.utp.cafeteria.service;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.utp.cafeteria.model.AuditoriaEvento;
import com.utp.cafeteria.repository.AuditoriaRepository;

@Service
@Transactional
public class AuditoriaService {

    private final AuditoriaRepository repository;

    public AuditoriaService(AuditoriaRepository repository) {
        this.repository = repository;
    }

    public void registrar(String entidad, Long entidadId, String accion, String detalle) {
        try {
            String usuario = obtenerUsuarioActual();
            String detalleSeguro = detalle != null && detalle.length() > 495
                    ? detalle.substring(0, 495)
                    : detalle;
            AuditoriaEvento ev = new AuditoriaEvento(
                    LocalDateTime.now(),
                    usuario,
                    entidad != null ? entidad.toUpperCase(Locale.ROOT) : "SISTEMA",
                    entidadId,
                    accion != null ? accion.toUpperCase(Locale.ROOT) : "EVENTO",
                    detalleSeguro);
            repository.save(ev);
        } catch (Exception ignored) {
            // Nunca bloquear la transacción principal por fallo de auditoría
        }
    }

    @Transactional(readOnly = true)
    public Map<String, Object> listarPaginado(String entidad, int page, int size) {
        int paginaSegura = Math.max(0, page);
        int tamanoSeguro = Math.min(50, Math.max(1, size));
        String filtro = (entidad == null || entidad.isBlank() || "TODOS".equalsIgnoreCase(entidad))
                ? null
                : entidad.trim().toUpperCase(Locale.ROOT);
        Page<AuditoriaEvento> resultado = repository.buscarPaginado(filtro, PageRequest.of(paginaSegura, tamanoSeguro));
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("content", resultado.getContent());
        resp.put("page", paginaSegura);
        resp.put("size", tamanoSeguro);
        resp.put("totalElements", resultado.getTotalElements());
        resp.put("totalPages", resultado.getTotalPages());
        resp.put("hasMore", resultado.hasNext());
        return resp;
    }

    private String obtenerUsuarioActual() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && auth.getName() != null && !"anonymousUser".equals(auth.getName())) {
            return auth.getName();
        }
        return "SISTEMA";
    }
}
