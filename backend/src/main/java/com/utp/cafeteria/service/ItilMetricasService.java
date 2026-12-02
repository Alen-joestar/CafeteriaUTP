package com.utp.cafeteria.service;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.utp.cafeteria.model.AuditoriaEvento;
import com.utp.cafeteria.model.Incidencia;
import com.utp.cafeteria.model.Pedido;
import com.utp.cafeteria.repository.AuditoriaRepository;
import com.utp.cafeteria.repository.IncidenciaRepository;
import com.utp.cafeteria.repository.PedidoRepository;

@Service
@Transactional(readOnly = true)
public class ItilMetricasService {

    private static final int SLA_PREPARACION_META_MIN = 10;
    private static final DateTimeFormatter FECHA_REG = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    private final PedidoRepository pedidos;
    private final IncidenciaRepository incidencias;
    private final AuditoriaRepository auditoria;

    public ItilMetricasService(PedidoRepository pedidos, IncidenciaRepository incidencias,
            AuditoriaRepository auditoria) {
        this.pedidos = pedidos;
        this.incidencias = incidencias;
        this.auditoria = auditoria;
    }

    public Map<String, Object> calcularMetricasSlm(LocalDate desdeFecha, LocalDate hastaFecha) {
        LocalDate hasta = hastaFecha != null ? hastaFecha : LocalDate.now();
        LocalDate desde = desdeFecha != null ? desdeFecha : hasta.minusDays(30);
        LocalDateTime inicio = desde.atStartOfDay();
        LocalDateTime fin = hasta.plusDays(1).atStartOfDay().minusSeconds(1);

        List<Pedido> todosPedidos = pedidos.buscar(null, null).stream()
                .filter(p -> {
                    LocalDateTime f = obtenerFechaCreacion(p);
                    return f == null || (!f.isBefore(inicio) && !f.isAfter(fin));
                })
                .toList();

        int totalPedidos = todosPedidos.size();
        int entregados = 0;
        int cancelados = 0;
        int pedidosConTiempoPrep = 0;
        int pedidosCumplenSlaPrep = 0;
        long sumaMinPrep = 0;
        int pedidosConLeadTime = 0;
        long sumaMinLeadTime = 0;
        double sumaCsat = 0;
        int totalCsat = 0;

        for (Pedido p : todosPedidos) {
            if ("ENTREGADO".equalsIgnoreCase(p.getEstado())) {
                entregados++;
            } else if ("CANCELADO".equalsIgnoreCase(p.getEstado())) {
                cancelados++;
            }
            LocalDateTime fCreacion = obtenerFechaCreacion(p);
            if (fCreacion != null && p.getFechaListo() != null) {
                long mins = Math.max(0, Duration.between(fCreacion, p.getFechaListo()).toMinutes());
                pedidosConTiempoPrep++;
                sumaMinPrep += mins;
                if (mins <= SLA_PREPARACION_META_MIN) {
                    pedidosCumplenSlaPrep++;
                }
            }
            if (fCreacion != null && p.getFechaEntrega() != null) {
                long mins = Math.max(0, Duration.between(fCreacion, p.getFechaEntrega()).toMinutes());
                pedidosConLeadTime++;
                sumaMinLeadTime += mins;
            }
            if (p.getCalificacion() != null && p.getCalificacion() >= 1 && p.getCalificacion() <= 5) {
                sumaCsat += p.getCalificacion();
                totalCsat++;
            }
        }

        double slaPreparacionPct = pedidosConTiempoPrep > 0
                ? redondear((pedidosCumplenSlaPrep * 100.0) / pedidosConTiempoPrep)
                : 100.0;
        double tiempoPromedioCocinaMin = pedidosConTiempoPrep > 0
                ? redondear((double) sumaMinPrep / pedidosConTiempoPrep)
                : 0.0;
        double leadTimePromedioMin = pedidosConLeadTime > 0
                ? redondear((double) sumaMinLeadTime / pedidosConLeadTime)
                : 0.0;
        double tasaCancelacionPct = totalPedidos > 0
                ? redondear((cancelados * 100.0) / totalPedidos)
                : 0.0;
        double csatPromedio = totalCsat > 0
                ? redondear(sumaCsat / totalCsat)
                : 5.0;

        // Métricas de Incidentes y Solicitudes
        List<Incidencia> todasInc = incidencias.buscar(null, null, null, null).stream()
                .filter(i -> i.getFechaCreacion() == null
                        || (!i.getFechaCreacion().isBefore(inicio) && !i.getFechaCreacion().isAfter(fin)))
                .toList();

        int totalTickets = todasInc.size();
        int ticketsAbiertos = 0;
        int ticketsResueltos = 0;
        int ticketsCumplenSla = 0;
        long sumaMttr = 0;
        Map<String, Map<String, Object>> porPrioridad = new LinkedHashMap<>();
        for (String pr : List.of("P1", "P2", "P3", "P4")) {
            Map<String, Object> bucket = new LinkedHashMap<>();
            bucket.put("total", 0);
            bucket.put("resueltos", 0);
            bucket.put("cumplenSla", 0);
            porPrioridad.put(pr, bucket);
        }

        for (Incidencia inc : todasInc) {
            String pr = inc.getPrioridad() != null ? inc.getPrioridad() : "P3";
            Map<String, Object> b = porPrioridad.computeIfAbsent(pr, k -> {
                Map<String, Object> m = new LinkedHashMap<>();
                m.put("total", 0);
                m.put("resueltos", 0);
                m.put("cumplenSla", 0);
                return m;
            });
            b.put("total", (int) b.get("total") + 1);

            boolean resuelto = "RESUELTA".equalsIgnoreCase(inc.getEstado()) || "CERRADA".equalsIgnoreCase(inc.getEstado());
            if (resuelto) {
                ticketsResueltos++;
                b.put("resueltos", (int) b.get("resueltos") + 1);
                if (inc.getMttrMinutos() != null) {
                    sumaMttr += inc.getMttrMinutos();
                }
                if (Boolean.TRUE.equals(inc.getSlaCumplido())) {
                    ticketsCumplenSla++;
                    b.put("cumplenSla", (int) b.get("cumplenSla") + 1);
                }
            } else {
                ticketsAbiertos++;
            }
        }

        double mttrPromedioMin = ticketsResueltos > 0 ? redondear((double) sumaMttr / ticketsResueltos) : 0.0;
        double slaIncidentesPct = ticketsResueltos > 0 ? redondear((ticketsCumplenSla * 100.0) / ticketsResueltos) : 100.0;

        // Disponibilidad del servicio (pausas de cocina en el periodo)
        double disponibilidadPct = calcularDisponibilidadServicio(inicio, fin);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("desde", desde.toString());
        resp.put("hasta", hasta.toString());
        resp.put("metaSlaPreparacionMin", SLA_PREPARACION_META_MIN);
        resp.put("totalPedidos", totalPedidos);
        resp.put("pedidosEntregados", entregados);
        resp.put("pedidosCancelados", cancelados);
        resp.put("pedidosMedidosSla", pedidosConTiempoPrep);
        resp.put("slaPreparacionPct", slaPreparacionPct);
        resp.put("tiempoPromedioCocinaMin", tiempoPromedioCocinaMin);
        resp.put("leadTimePromedioMin", leadTimePromedioMin);
        resp.put("tasaCancelacionPct", tasaCancelacionPct);
        resp.put("csatPromedio", csatPromedio);
        resp.put("totalCalificaciones", totalCsat);
        resp.put("disponibilidadServicioPct", disponibilidadPct);
        resp.put("totalTickets", totalTickets);
        resp.put("ticketsAbiertos", ticketsAbiertos);
        resp.put("ticketsResueltos", ticketsResueltos);
        resp.put("mttrPromedioMin", mttrPromedioMin);
        resp.put("slaIncidentesPct", slaIncidentesPct);
        resp.put("ticketsPorPrioridad", porPrioridad);
        return resp;
    }

    private double calcularDisponibilidadServicio(LocalDateTime inicio, LocalDateTime fin) {
        LocalDateTime tope = fin.isAfter(LocalDateTime.now()) ? LocalDateTime.now() : fin;
        long totalMinutos = Math.max(1, Duration.between(inicio, tope).toMinutes());
        List<AuditoriaEvento> eventosCocina = auditoria.buscarEventosCocinaEnRango(inicio, tope);
        if (eventosCocina.isEmpty()) {
            return 100.0;
        }
        long minutosPausada = 0;
        LocalDateTime inicioPausa = null;
        for (AuditoriaEvento ev : eventosCocina) {
            if ("PAUSAR_COCINA".equalsIgnoreCase(ev.getAccion())) {
                if (inicioPausa == null) {
                    inicioPausa = ev.getFecha();
                }
            } else if ("REANUDAR_COCINA".equalsIgnoreCase(ev.getAccion())) {
                if (inicioPausa != null) {
                    minutosPausada += Math.max(0, Duration.between(inicioPausa, ev.getFecha()).toMinutes());
                    inicioPausa = null;
                }
            }
        }
        if (inicioPausa != null) {
            minutosPausada += Math.max(0, Duration.between(inicioPausa, tope).toMinutes());
        }
        long minutosActiva = Math.max(0, totalMinutos - minutosPausada);
        return redondear((minutosActiva * 100.0) / totalMinutos);
    }

    private LocalDateTime obtenerFechaCreacion(Pedido p) {
        if (p.getFechaCreacion() != null) return p.getFechaCreacion();
        if (p.getFechaRegistro() != null && !p.getFechaRegistro().isBlank()) {
            try {
                return LocalDateTime.parse(p.getFechaRegistro().trim(), FECHA_REG);
            } catch (Exception ignored) {
                return null;
            }
        }
        return null;
    }

    private double redondear(double valor) {
        return Math.round(valor * 10.0) / 10.0;
    }
}
