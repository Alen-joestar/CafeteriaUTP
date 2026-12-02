package com.utp.cafeteria.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.utp.cafeteria.model.Incidencia;
import com.utp.cafeteria.model.ProblemaConocido;
import com.utp.cafeteria.repository.UsuarioRepository;
import com.utp.cafeteria.service.AuditoriaService;
import com.utp.cafeteria.service.IncidenciaService;
import com.utp.cafeteria.service.ItilMetricasService;

@RestController
@RequestMapping("/api/itil")
public class ItilController {

    private final ItilMetricasService metricasService;
    private final IncidenciaService incidenciaService;
    private final AuditoriaService auditoriaService;
    private final UsuarioRepository usuarios;

    public ItilController(ItilMetricasService metricasService, IncidenciaService incidenciaService,
            AuditoriaService auditoriaService, UsuarioRepository usuarios) {
        this.metricasService = metricasService;
        this.incidenciaService = incidenciaService;
        this.auditoriaService = auditoriaService;
        this.usuarios = usuarios;
    }

    @GetMapping("/metricas")
    public ResponseEntity<Map<String, Object>> obtenerMetricas(
            @RequestParam(required = false) String desde,
            @RequestParam(required = false) String hasta) {
        LocalDate fDesde = (desde != null && !desde.isBlank()) ? LocalDate.parse(desde.trim()) : null;
        LocalDate fHasta = (hasta != null && !hasta.isBlank()) ? LocalDate.parse(hasta.trim()) : null;
        return ResponseEntity.ok(metricasService.calcularMetricasSlm(fDesde, fHasta));
    }

    @GetMapping("/incidencias")
    public List<Incidencia> listarIncidencias(
            @RequestParam(required = false) String categoria,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) String prioridad,
            Authentication authentication) {
        Long filtroReportante = esSoporteItil(authentication) ? null : usuarioId(authentication);
        return incidenciaService.listar(filtroReportante, categoria, estado, prioridad);
    }

    @PostMapping("/incidencias")
    public ResponseEntity<Incidencia> crearIncidencia(@RequestBody Map<String, Object> body,
            Authentication authentication) {
        Long reportanteId = usuarioId(authentication);
        Long pedidoId = body.get("pedidoId") instanceof Number n ? n.longValue() : null;
        String categoria = body.get("categoriaTicket") != null ? body.get("categoriaTicket").toString() : "INCIDENTE";
        String tipo = body.get("tipo") != null ? body.get("tipo").toString() : "INCIDENCIA_SERVICIO";
        String detalle = body.get("detalle") != null ? body.get("detalle").toString() : "";
        String impacto = body.get("impacto") != null ? body.get("impacto").toString() : "MEDIO";
        String urgencia = body.get("urgencia") != null ? body.get("urgencia").toString() : "MEDIA";

        Incidencia creada = incidenciaService.crearTicket(reportanteId, pedidoId, categoria, tipo, detalle, impacto, urgencia);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    @PatchMapping("/incidencias/{id:[0-9]+}")
    public ResponseEntity<Incidencia> actualizarIncidencia(@PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        String estado = body.get("estado") != null ? body.get("estado").toString() : null;
        String respuesta = body.get("respuesta") != null ? body.get("respuesta").toString() : null;
        Long problemaId = body.get("problemaId") instanceof Number n ? n.longValue() : null;
        Incidencia actualizada = incidenciaService.actualizarEstado(id, estado, respuesta, problemaId);
        if (actualizada == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(actualizada);
    }

    @GetMapping("/problemas")
    public List<ProblemaConocido> listarProblemas() {
        return incidenciaService.listarProblemas();
    }

    @PostMapping("/problemas")
    public ResponseEntity<ProblemaConocido> crearProblema(@RequestBody Map<String, String> body) {
        ProblemaConocido creado = incidenciaService.crearProblema(
                body.get("titulo"),
                body.get("tipoIncidenteRelacionado"),
                body.get("causaRaiz"),
                body.get("workaround"));
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @PatchMapping("/problemas/{id:[0-9]+}")
    public ResponseEntity<ProblemaConocido> actualizarProblema(@PathVariable Long id,
            @RequestBody Map<String, String> body) {
        ProblemaConocido actualizado = incidenciaService.actualizarEstadoProblema(
                id,
                body.get("estado"),
                body.get("causaRaiz"),
                body.get("workaround"));
        if (actualizado == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(actualizado);
    }

    @GetMapping("/auditoria")
    public ResponseEntity<Map<String, Object>> listarAuditoria(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String entidad) {
        return ResponseEntity.ok(auditoriaService.listarPaginado(entidad, page, size));
    }

    private boolean esSoporteItil(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_CAFETERIA")
                        || a.getAuthority().equals("ROLE_RECEPCIONISTA"));
    }

    private Long usuarioId(Authentication authentication) {
        return usuarios.buscarPorIdentificador(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("El usuario autenticado no existe"))
                .getId();
    }
}
