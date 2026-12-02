package com.utp.cafeteria.service;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.utp.cafeteria.model.Incidencia;
import com.utp.cafeteria.model.Pedido;
import com.utp.cafeteria.model.ProblemaConocido;
import com.utp.cafeteria.model.Usuario;
import com.utp.cafeteria.repository.IncidenciaRepository;
import com.utp.cafeteria.repository.PedidoRepository;
import com.utp.cafeteria.repository.ProblemaConocidoRepository;
import com.utp.cafeteria.repository.UsuarioRepository;

@Service
@Transactional
public class IncidenciaService {

    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final List<String> ESTADOS_VALIDOS = List.of(
            "ABIERTA", "EN_INVESTIGACION", "ESCALADA", "RESUELTA", "CERRADA");

    private final IncidenciaRepository incidencias;
    private final ProblemaConocidoRepository problemas;
    private final PedidoRepository pedidos;
    private final UsuarioRepository usuarios;
    private final EventoService eventos;
    private final AuditoriaService auditoria;

    public IncidenciaService(IncidenciaRepository incidencias, ProblemaConocidoRepository problemas,
            PedidoRepository pedidos, UsuarioRepository usuarios) {
        this(incidencias, problemas, pedidos, usuarios, null, null);
    }

    @Autowired
    public IncidenciaService(IncidenciaRepository incidencias, ProblemaConocidoRepository problemas,
            PedidoRepository pedidos, UsuarioRepository usuarios, EventoService eventos, AuditoriaService auditoria) {
        this.incidencias = incidencias;
        this.problemas = problemas;
        this.pedidos = pedidos;
        this.usuarios = usuarios;
        this.eventos = eventos;
        this.auditoria = auditoria;
    }

    public static String calcularPrioridad(String impacto, String urgencia) {
        String imp = normalizarNivel(impacto, "MEDIO", List.of("ALTO", "MEDIO", "BAJO"));
        String urg = normalizarNivel(urgencia, "MEDIA", List.of("ALTA", "MEDIA", "BAJA"));
        if ("ALTO".equals(imp) && "ALTA".equals(urg)) return "P1";
        if (("ALTO".equals(imp) && "MEDIA".equals(urg)) || ("MEDIO".equals(imp) && "ALTA".equals(urg))) return "P2";
        if (("MEDIO".equals(imp) && "MEDIA".equals(urg))
                || ("ALTO".equals(imp) && "BAJA".equals(urg))
                || ("BAJO".equals(imp) && "ALTA".equals(urg))) return "P3";
        return "P4";
    }

    public static int calcularSlaObjetivoMin(String prioridad, String categoriaTicket) {
        if ("SOLICITUD_SERVICIO".equalsIgnoreCase(categoriaTicket)) {
            return switch (prioridad) {
                case "P1" -> 30;
                case "P2" -> 60;
                case "P3" -> 180;
                default -> 480;
            };
        }
        return switch (prioridad) {
            case "P1" -> 10;
            case "P2" -> 20;
            case "P3" -> 60;
            default -> 240;
        };
    }

    private static String normalizarNivel(String raw, String def, List<String> validos) {
        if (raw == null || raw.isBlank()) return def;
        String norm = raw.trim().toUpperCase(Locale.ROOT);
        return validos.contains(norm) ? norm : def;
    }

    @Transactional(readOnly = true)
    public List<Incidencia> listar(Long reportanteId, String categoria, String estado, String prioridad) {
        String cat = (categoria == null || categoria.isBlank() || "TODOS".equalsIgnoreCase(categoria)) ? null : categoria.trim();
        String est = (estado == null || estado.isBlank() || "TODOS".equalsIgnoreCase(estado)) ? null : estado.trim();
        String prio = (prioridad == null || prioridad.isBlank() || "TODOS".equalsIgnoreCase(prioridad)) ? null : prioridad.trim();
        return incidencias.buscar(reportanteId, cat, est, prio);
    }

    public Incidencia crearTicket(Long reportanteId, Long pedidoId, String categoriaTicket, String tipo,
            String detalle, String impacto, String urgencia) {
        if (detalle == null || detalle.isBlank()) {
            throw new IllegalArgumentException("Describe brevemente el detalle del ticket");
        }
        Usuario reportante = usuarios.findById(reportanteId)
                .orElseThrow(() -> new IllegalArgumentException("El usuario reportante no existe"));

        Pedido pedido = null;
        if (pedidoId != null) {
            pedido = pedidos.buscarPorIdCompleto(pedidoId)
                    .orElseThrow(() -> new IllegalArgumentException("El pedido indicado no existe"));
            if (!"CAFETERIA".equalsIgnoreCase(reportante.getRol()) && !reportante.getId().equals(pedido.getClienteId())) {
                throw new IllegalArgumentException("Solo puedes registrar tickets sobre tus propios pedidos");
            }
        }

        String categoria = "SOLICITUD_SERVICIO".equalsIgnoreCase(categoriaTicket) ? "SOLICITUD_SERVICIO" : "INCIDENTE";
        String tipoNorm = (tipo != null && !tipo.isBlank())
                ? tipo.trim().toUpperCase(Locale.ROOT)
                : ("SOLICITUD_SERVICIO".equals(categoria) ? "SOLICITUD_GENERAL" : "INCIDENCIA_SERVICIO");
        String imp = normalizarNivel(impacto, "MEDIO", List.of("ALTO", "MEDIO", "BAJO"));
        String urg = normalizarNivel(urgencia, "MEDIA", List.of("ALTA", "MEDIA", "BAJA"));
        String prioridad = calcularPrioridad(imp, urg);
        int slaMin = calcularSlaObjetivoMin(prioridad, categoria);

        Incidencia inc = new Incidencia();
        String prefijo = "SOLICITUD_SERVICIO".equals(categoria) ? "SRQ-" : "INC-";
        inc.setCodigo(prefijo + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
        inc.setPedido(pedido);
        inc.setReportante(reportante);
        inc.setCategoriaTicket(categoria);
        inc.setTipo(tipoNorm);
        inc.setDetalle(detalle.trim());
        inc.setImpacto(imp);
        inc.setUrgencia(urg);
        inc.setPrioridad(prioridad);
        inc.setEstado("ABIERTA");
        inc.setSlaObjetivoMin(slaMin);
        inc.setFechaCreacion(LocalDateTime.now());

        if (problemas != null) {
            problemas.findFirstByTipoIncidenteRelacionadoIgnoreCaseAndEstadoNotOrderByIdDesc(tipoNorm, "RESUELTO")
                    .ifPresent(inc::setProblema);
        }

        Incidencia guardada = incidencias.save(inc);

        // Mantener sincronizados los campos resumen en Pedido para compatibilidad retroactiva
        if (pedido != null) {
            pedido.setIncidenciaTipo(tipoNorm);
            pedido.setIncidenciaDetalle(detalle.trim());
            pedido.setIncidenciaEstado("ABIERTA");
            pedido.setIncidenciaFecha(LocalDateTime.now().format(FECHA));
            pedidos.save(pedido);
            publicarEvento("pedido-actualizado", pedido.getId());
        }
        publicarEvento("incidencia-actualizada", guardada.getId());
        registrarAuditoria("INCIDENCIA", guardada.getId(), "CREAR",
                guardada.getCodigo() + " (" + categoria + " / " + prioridad + "): " + tipoNorm);
        return incidencias.buscarPorIdCompleto(guardada.getId()).orElse(guardada);
    }

    public Incidencia actualizarEstado(Long id, String nuevoEstadoRaw, String respuesta, Long problemaId) {
        Incidencia inc = incidencias.buscarPorIdCompleto(id).orElse(null);
        if (inc == null) return null;

        String nuevoEstado = (nuevoEstadoRaw != null && !nuevoEstadoRaw.isBlank())
                ? nuevoEstadoRaw.trim().toUpperCase(Locale.ROOT)
                : inc.getEstado();
        if (!ESTADOS_VALIDOS.contains(nuevoEstado)) {
            throw new IllegalArgumentException("Estado de ticket no soportado: " + String.join(", ", ESTADOS_VALIDOS));
        }

        if (("RESUELTA".equals(nuevoEstado) || "CERRADA".equals(nuevoEstado))
                && (respuesta == null || respuesta.isBlank())
                && (inc.getRespuesta() == null || inc.getRespuesta().isBlank())) {
            throw new IllegalArgumentException("Ingresa la acción correctiva o respuesta para resolver el ticket ITIL");
        }

        if (respuesta != null && !respuesta.isBlank()) {
            inc.setRespuesta(respuesta.trim());
        }

        if (problemaId != null && problemas != null) {
            ProblemaConocido prb = problemas.findById(problemaId)
                    .orElseThrow(() -> new IllegalArgumentException("Problema KEDB no encontrado"));
            inc.setProblema(prb);
        }

        inc.setEstado(nuevoEstado);
        if (("RESUELTA".equals(nuevoEstado) || "CERRADA".equals(nuevoEstado)) && inc.getFechaResolucion() == null) {
            LocalDateTime ahora = LocalDateTime.now();
            inc.setFechaResolucion(ahora);
            int mttr = inc.getFechaCreacion() != null
                    ? (int) Math.max(0, Duration.between(inc.getFechaCreacion(), ahora).toMinutes())
                    : 0;
            inc.setMttrMinutos(mttr);
            int slaObj = inc.getSlaObjetivoMin() != null ? inc.getSlaObjetivoMin() : 60;
            inc.setSlaCumplido(mttr <= slaObj);
        }

        Incidencia actualizada = incidencias.save(inc);

        if (actualizada.getPedido() != null && ("RESUELTA".equals(nuevoEstado) || "CERRADA".equals(nuevoEstado))) {
            Pedido ped = actualizada.getPedido();
            ped.setIncidenciaEstado("RESUELTA");
            if (actualizada.getRespuesta() != null) {
                ped.setIncidenciaRespuesta(actualizada.getRespuesta());
            }
            pedidos.save(ped);
            publicarEvento("pedido-actualizado", ped.getId());
        }

        publicarEvento("incidencia-actualizada", actualizada.getId());
        registrarAuditoria("INCIDENCIA", actualizada.getId(), "ACTUALIZAR_ESTADO",
                actualizada.getCodigo() + " -> " + nuevoEstado
                        + (actualizada.getMttrMinutos() != null ? " (MTTR: " + actualizada.getMttrMinutos() + "m)" : ""));
        return incidencias.buscarPorIdCompleto(actualizada.getId()).orElse(actualizada);
    }

    // Gestión de Problemas / KEDB
    @Transactional(readOnly = true)
    public List<ProblemaConocido> listarProblemas() {
        return problemas.findAllByOrderByIdDesc();
    }

    public ProblemaConocido crearProblema(String titulo, String tipoIncidenteRelacionado, String causaRaiz,
            String workaround) {
        if (titulo == null || titulo.isBlank()) {
            throw new IllegalArgumentException("El título del problema es obligatorio");
        }
        if (workaround == null || workaround.isBlank()) {
            throw new IllegalArgumentException("Debes registrar una solución temporal (workaround) para la KEDB");
        }
        ProblemaConocido prb = new ProblemaConocido();
        prb.setCodigo("PRB-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase(Locale.ROOT));
        prb.setTitulo(titulo.trim());
        prb.setTipoIncidenteRelacionado(
                (tipoIncidenteRelacionado != null && !tipoIncidenteRelacionado.isBlank())
                        ? tipoIncidenteRelacionado.trim().toUpperCase(Locale.ROOT)
                        : "INCIDENCIA_SERVICIO");
        prb.setCausaRaiz(causaRaiz != null ? causaRaiz.trim() : "En análisis de causa raíz");
        prb.setWorkaround(workaround.trim());
        prb.setEstado("ERROR_CONOCIDO");
        prb.setFechaCreacion(LocalDateTime.now());
        ProblemaConocido guardado = problemas.save(prb);
        registrarAuditoria("PROBLEMA_KEDB", guardado.getId(), "CREAR",
                guardado.getCodigo() + ": " + guardado.getTitulo());
        return guardado;
    }

    public ProblemaConocido actualizarEstadoProblema(Long id, String estado, String causaRaiz, String workaround) {
        ProblemaConocido prb = problemas.findById(id).orElse(null);
        if (prb == null) return null;
        if (estado != null && !estado.isBlank()) {
            String est = estado.trim().toUpperCase(Locale.ROOT);
            if (!List.of("ABIERTO", "ERROR_CONOCIDO", "RESUELTO").contains(est)) {
                throw new IllegalArgumentException("Estado de problema inválido: ABIERTO, ERROR_CONOCIDO o RESUELTO");
            }
            prb.setEstado(est);
        }
        if (causaRaiz != null && !causaRaiz.isBlank()) {
            prb.setCausaRaiz(causaRaiz.trim());
        }
        if (workaround != null && !workaround.isBlank()) {
            prb.setWorkaround(workaround.trim());
        }
        ProblemaConocido actualizado = problemas.save(prb);
        registrarAuditoria("PROBLEMA_KEDB", actualizado.getId(), "ACTUALIZAR",
                actualizado.getCodigo() + " -> " + actualizado.getEstado());
        return actualizado;
    }

    private void publicarEvento(String tipo, Long id) {
        if (eventos != null) {
            eventos.publicar(tipo, id != null
                    ? Map.of("id", id, "ts", System.currentTimeMillis())
                    : Map.of("ts", System.currentTimeMillis()));
        }
    }

    private void registrarAuditoria(String entidad, Long id, String accion, String detalle) {
        if (auditoria != null) {
            auditoria.registrar(entidad, id, accion, detalle);
        }
    }
}
