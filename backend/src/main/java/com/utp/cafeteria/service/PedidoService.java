package com.utp.cafeteria.service;

import com.utp.cafeteria.model.ActualizarEstadoPedidoDTO;
import com.utp.cafeteria.model.ConfiguracionSistema;
import com.utp.cafeteria.model.DetallePedido;
import com.utp.cafeteria.model.ItemPedidoDTO;
import com.utp.cafeteria.model.Pedido;
import com.utp.cafeteria.model.Producto;
import com.utp.cafeteria.model.SolicitudPedidoDTO;
import com.utp.cafeteria.repository.ConfiguracionRepository;
import com.utp.cafeteria.repository.PedidoRepository;
import com.utp.cafeteria.repository.ProductoRepository;
import com.utp.cafeteria.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
@Transactional
public class PedidoService {
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");
    private static final String CLAVE_COCINA_ABIERTA = "cocina.abierta";
    private static final String CLAVE_COCINA_MOTIVO = "cocina.motivoPausa";
    private static final String MOTIVO_PAUSA_DEFAULT = "Pausa operativa por cambio de turno";
    private static final List<String> ESTADOS_VALIDOS = List.of(
            "NUEVO", "EN_PREPARACION", "LISTO", "ENTREGADO", "CANCELADO");
    private static final List<String> ESTADOS_PAGO_VALIDOS = List.of(
            "PENDIENTE", "PAGADO", "RECHAZADO");

    private final PedidoRepository pedidos;
    private final ProductoRepository productos;
    private final UsuarioRepository usuarios;
    private final PasarelaPago pasarelaPago;
    private final ConfiguracionRepository configuracion;
    private final EventoService eventos;
    private final AuditoriaService auditoria;
    private final IncidenciaService incidenciaService;

    public PedidoService(PedidoRepository pedidos, ProductoRepository productos, UsuarioRepository usuarios,
            PasarelaPago pasarelaPago) {
        this(pedidos, productos, usuarios, pasarelaPago, null, null, null, null);
    }

    public PedidoService(PedidoRepository pedidos, ProductoRepository productos, UsuarioRepository usuarios,
            PasarelaPago pasarelaPago, ConfiguracionRepository configuracion) {
        this(pedidos, productos, usuarios, pasarelaPago, configuracion, null, null, null);
    }

    public PedidoService(PedidoRepository pedidos, ProductoRepository productos, UsuarioRepository usuarios,
            PasarelaPago pasarelaPago, ConfiguracionRepository configuracion, EventoService eventos) {
        this(pedidos, productos, usuarios, pasarelaPago, configuracion, eventos, null, null);
    }

    @Autowired
    public PedidoService(PedidoRepository pedidos, ProductoRepository productos, UsuarioRepository usuarios,
            PasarelaPago pasarelaPago, ConfiguracionRepository configuracion, EventoService eventos,
            AuditoriaService auditoria, IncidenciaService incidenciaService) {
        this.pedidos = pedidos;
        this.productos = productos;
        this.usuarios = usuarios;
        this.pasarelaPago = pasarelaPago;
        this.configuracion = configuracion;
        this.eventos = eventos;
        this.auditoria = auditoria;
        this.incidenciaService = incidenciaService;
    }

    private void auditar(String entidad, Long id, String accion, String detalle) {
        if (auditoria != null) {
            auditoria.registrar(entidad, id, accion, detalle);
        }
    }

    private void publicarEvento(String tipo, Long id) {
        if (eventos != null) {
            eventos.publicar(tipo, id != null
                    ? java.util.Map.of("id", id, "ts", System.currentTimeMillis())
                    : java.util.Map.of("ts", System.currentTimeMillis()));
        }
    }

    @Transactional(readOnly = true)
    public List<Pedido> listar(String estado, Long clienteId) {
        return listar(estado, clienteId, null);
    }

    @Transactional(readOnly = true)
    public List<Pedido> listar(String estado, Long clienteId, String vista) {
        List<Pedido> base = pedidos.buscar(estado, clienteId);
        if ("activos".equalsIgnoreCase(vista)) {
            return base.stream()
                    .filter(p -> "NUEVO".equalsIgnoreCase(p.getEstado())
                            || "EN_PREPARACION".equalsIgnoreCase(p.getEstado())
                            || "LISTO".equalsIgnoreCase(p.getEstado()))
                    .sorted((a, b) -> Long.compare(b.getId() != null ? b.getId() : 0L, a.getId() != null ? a.getId() : 0L))
                    .toList();
        }
        return base;
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> listarHistorialPaginado(Long clienteId, String estado, int page, int size) {
        int paginaSegura = Math.max(0, page);
        int tamanoSeguro = Math.min(50, Math.max(1, size));
        String estadoFiltro = (estado == null || estado.isBlank() || "TODOS".equalsIgnoreCase(estado))
                ? null
                : estado.trim().toUpperCase(Locale.ROOT);

        var pageable = org.springframework.data.domain.PageRequest.of(paginaSegura, tamanoSeguro);
        var paginaIds = pedidos.buscarIdsHistorial(clienteId, estadoFiltro, pageable);

        List<Pedido> content;
        long totalElements;
        int totalPages;
        boolean hasMore;

        if (paginaIds != null) {
            totalElements = paginaIds.getTotalElements();
            totalPages = paginaIds.getTotalPages();
            hasMore = paginaIds.hasNext();
            List<Long> ids = paginaIds.getContent();
            content = ids.isEmpty() ? List.of() : pedidos.buscarPorIdsCompletos(ids);
        } else {
            List<Pedido> filtrados = pedidos.buscar(null, clienteId).stream()
                    .filter(p -> "ENTREGADO".equalsIgnoreCase(p.getEstado()) || "CANCELADO".equalsIgnoreCase(p.getEstado()))
                    .filter(p -> estadoFiltro == null || estadoFiltro.equalsIgnoreCase(p.getEstado()))
                    .sorted((a, b) -> Long.compare(b.getId() != null ? b.getId() : 0L, a.getId() != null ? a.getId() : 0L))
                    .toList();
            totalElements = filtrados.size();
            totalPages = totalElements == 0 ? 0 : (int) Math.ceil((double) totalElements / tamanoSeguro);
            int desde = Math.min(paginaSegura * tamanoSeguro, filtrados.size());
            int hasta = Math.min(desde + tamanoSeguro, filtrados.size());
            content = filtrados.subList(desde, hasta);
            hasMore = hasta < filtrados.size();
        }

        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("content", content);
        resp.put("page", paginaSegura);
        resp.put("size", tamanoSeguro);
        resp.put("totalElements", totalElements);
        resp.put("totalPages", totalPages);
        resp.put("hasMore", hasMore);
        return resp;
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> obtenerResumenCliente(Long clienteId) {
        List<Pedido> delCliente = clienteId != null ? pedidos.buscar(null, clienteId) : List.of();
        int entregados = 0;
        double ahorroTotal = 0.0;
        int puntosGanados = 0;
        int puntosGastados = 0;
        java.util.Map<String, int[]> conteoPlatos = new java.util.LinkedHashMap<>();
        java.util.Map<String, Long> idPlatos = new java.util.HashMap<>();
        java.util.Map<String, String> nombreRealPlatos = new java.util.HashMap<>();

        for (Pedido p : delCliente) {
            if (!"CANCELADO".equalsIgnoreCase(p.getEstado())) {
                double descPts = p.getDescuentoPuntos() != null ? p.getDescuentoPuntos() : 0.0;
                if (descPts > 0) {
                    puntosGastados += 100;
                }
            }
            if ("ENTREGADO".equalsIgnoreCase(p.getEstado())) {
                entregados++;
                double descCombo = p.getDescuentoCombo() != null ? p.getDescuentoCombo() : 0.0;
                double descPts = p.getDescuentoPuntos() != null ? p.getDescuentoPuntos() : 0.0;
                ahorroTotal += descCombo + descPts;
                if (p.getTotal() != null) {
                    puntosGanados += (int) Math.floor(p.getTotal());
                }
                if (p.getItems() != null) {
                    for (DetallePedido it : p.getItems()) {
                        String nom = it.getNombreProducto();
                        if (nom != null && !nom.isBlank()) {
                            String clave = nom.toLowerCase(Locale.ROOT);
                            int cant = it.getCantidad() != null ? it.getCantidad() : 0;
                            conteoPlatos.computeIfAbsent(clave, k -> new int[]{0})[0] += cant;
                            nombreRealPlatos.putIfAbsent(clave, nom);
                            if (it.getProductoId() != null) {
                                idPlatos.putIfAbsent(clave, it.getProductoId());
                            }
                        }
                    }
                }
            }
        }

        java.util.Map<String, Object> platoMasPedido = null;
        int maxCantidad = 0;
        for (var entry : conteoPlatos.entrySet()) {
            int cant = entry.getValue()[0];
            if (cant > maxCantidad) {
                maxCantidad = cant;
                platoMasPedido = new java.util.LinkedHashMap<>();
                platoMasPedido.put("nombre", nombreRealPlatos.get(entry.getKey()));
                platoMasPedido.put("cantidad", cant);
                platoMasPedido.put("productoId", idPlatos.get(entry.getKey()));
            }
        }

        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("puntosDisponibles", Math.max(0, puntosGanados - puntosGastados));
        resp.put("entregados", entregados);
        resp.put("ahorroTotal", Math.round(ahorroTotal * 100.0) / 100.0);
        resp.put("platoMasPedido", platoMasPedido);
        return resp;
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> obtenerKardexProducto(Long productoId, int page, int size) {
        Producto prod = productos.findById(productoId).orElse(null);
        if (prod == null) {
            return null;
        }
        int paginaSegura = Math.max(0, page);
        int tamanoSeguro = Math.min(50, Math.max(1, size));

        int enCurso = 0;
        int entregadas = 0;
        double recaudado = 0.0;
        int devueltasCanceladas = 0;
        List<java.util.Map<String, Object>> todosMovimientos = new ArrayList<>();

        List<Pedido> pedidosProducto = pedidos.buscarPorProductoId(prod.getId());
        List<Pedido> todosPedidos = (pedidosProducto != null && !pedidosProducto.isEmpty())
                ? pedidosProducto
                : pedidos.buscar(null, null).stream()
                        .sorted((a, b) -> Long.compare(b.getId() != null ? b.getId() : 0L, a.getId() != null ? a.getId() : 0L))
                        .toList();

        for (Pedido ped : todosPedidos) {
            if (ped.getItems() == null) continue;
            for (DetallePedido it : ped.getItems()) {
                boolean coincideId = it.getProductoId() != null && it.getProductoId().equals(prod.getId());
                boolean coincideNombre = it.getNombreProducto() != null && prod.getNombre() != null
                        && it.getNombreProducto().equalsIgnoreCase(prod.getNombre());
                if (coincideId || coincideNombre) {
                    int cant = it.getCantidad() != null ? it.getCantidad() : 0;
                    double sub = it.getSubtotal() != null ? it.getSubtotal() : 0.0;
                    if ("ENTREGADO".equalsIgnoreCase(ped.getEstado())) {
                        entregadas += cant;
                        recaudado += sub;
                    } else if ("CANCELADO".equalsIgnoreCase(ped.getEstado())) {
                        devueltasCanceladas += cant;
                    } else {
                        enCurso += cant;
                    }
                    java.util.Map<String, Object> mov = new java.util.LinkedHashMap<>();
                    mov.put("codigo", ped.getCodigo());
                    mov.put("fecha", ped.getFechaRegistro());
                    mov.put("estado", ped.getEstado());
                    mov.put("cantidad", cant);
                    mov.put("cliente", ped.getNombreCliente() != null ? ped.getNombreCliente()
                            : (ped.getCodigoCliente() != null ? ped.getCodigoCliente() : "Estudiante"));
                    todosMovimientos.add(mov);
                }
            }
        }

        int totalMovimientos = todosMovimientos.size();
        int desde = Math.min(paginaSegura * tamanoSeguro, totalMovimientos);
        int hasta = Math.min(desde + tamanoSeguro, totalMovimientos);
        List<java.util.Map<String, Object>> paginaMovs = todosMovimientos.subList(desde, hasta);

        java.util.Map<String, Object> resp = new java.util.LinkedHashMap<>();
        resp.put("productoId", prod.getId());
        resp.put("nombre", prod.getNombre());
        resp.put("stockActual", prod.getStock());
        resp.put("enCurso", enCurso);
        resp.put("entregadas", entregadas);
        resp.put("recaudado", Math.round(recaudado * 100.0) / 100.0);
        resp.put("devueltasCanceladas", devueltasCanceladas);
        resp.put("totalMovimientos", totalMovimientos);
        resp.put("page", paginaSegura);
        resp.put("size", tamanoSeguro);
        resp.put("hasMore", hasta < totalMovimientos);
        resp.put("movimientos", paginaMovs);
        return resp;
    }

    @Transactional(readOnly = true)
    public Pedido buscarPorId(Long id) {
        return pedidos.buscarPorIdCompleto(id).orElse(null);
    }

    public Pedido crearPedido(SolicitudPedidoDTO solicitud) {
        if (!esCocinaAbierta()) {
            throw new IllegalArgumentException(
                    "La recepción de pedidos en cocina está temporalmente en pausa (" + obtenerMotivoPausaCocina() + ")");
        }
        var cliente = buscarUsuarioConBloqueo(solicitud.getClienteId())
                .orElseThrow(() -> new IllegalArgumentException("El cliente indicado no existe"));
        String metodo = normalizarMetodoPago(solicitud.getMetodoPago());

        String ref = solicitud.getReferenciaPago() != null ? solicitud.getReferenciaPago().trim() : null;
        if (ref != null && !ref.isEmpty() && pedidos.existsByReferenciaPagoIgnoreCase(ref)) {
            throw new IllegalArgumentException(
                    "El código de operación '" + ref + "' ya fue utilizado en otro pedido (validación antifraude)");
        }

        boolean seraPagoDirecto = ref != null
                && ref.toUpperCase(Locale.ROOT).startsWith("UTPPAY-")
                && pasarelaPago.esReferenciaAutorizada(ref);
        if (!seraPagoDirecto) {
            long pendientesActivos = pedidos.buscar(null, cliente.getId()).stream()
                    .filter(p -> ("NUEVO".equalsIgnoreCase(p.getEstado()) || "EN_PREPARACION".equalsIgnoreCase(p.getEstado()))
                            && "PENDIENTE".equalsIgnoreCase(p.getEstadoPago()))
                    .count();
            if (pendientesActivos >= 2) {
                throw new IllegalArgumentException(
                        "Ya tienes 2 pedidos pendientes de verificación de pago en caja. Espera su validación o paga con QR.");
            }
        }

        List<DetallePedido> detalles = resolverItemsYDescontarStock(solicitud.getItems(), true);
        List<CatalogoExtras> extrasValidados = validarYResolverExtras(solicitud.getExtrasIds(), detalles);
        double montoExtras = extrasValidados.stream().mapToDouble(CatalogoExtras::getPrecio).sum();
        double descuentoCombo = calcularDescuentoCombo(detalles);
        double descuentoPuntos = 0.0;
        if (solicitud.getDescuentoPuntos() != null && solicitud.getDescuentoPuntos() > 0) {
            int puntosDisp = calcularPuntosDisponiblesCliente(cliente.getId());
            if (puntosDisp < 100) {
                throw new IllegalArgumentException(
                        "Necesitas al menos 100 Puntos UTP acumulados para canjear el descuento de S/ 2.00");
            }
            descuentoPuntos = 2.0;
        }
        double total = Math.max(0.0,
                detalles.stream().mapToDouble(DetallePedido::getSubtotal).sum() + montoExtras - descuentoCombo - descuentoPuntos);

        Pedido pedido = new Pedido();
        pedido.setCodigo("CAF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase(Locale.ROOT));
        pedido.setCliente(cliente);
        pedido.setMensaje(solicitud.getMensaje());
        pedido.setItems(detalles);
        pedido.setTotal(total);
        pedido.setEstado("NUEVO");
        pedido.setMetodoPago(metodo);
        pedido.setReferenciaPago(ref);
        pedido.setEstadoPago(pasarelaPago.procesar(metodo, ref, total));
        LocalDateTime ahora = LocalDateTime.now();
        pedido.setFechaCreacion(ahora);
        pedido.setFechaRegistro(ahora.format(FECHA));
        pedido.setPinEntrega(String.format("%04d", java.util.concurrent.ThreadLocalRandom.current().nextInt(1000, 10000)));
        String horario = (solicitud.getHorarioRecojo() == null || solicitud.getHorarioRecojo().isBlank())
                ? "INMEDIATO"
                : solicitud.getHorarioRecojo().trim();
        pedido.setHorarioRecojo(horario);
        pedido.setCremasYExtras(construirCremasYExtrasOficial(solicitud.getCremasYExtras(), extrasValidados));
        pedido.setMontoExtras(montoExtras);
        pedido.setDescuentoCombo(descuentoCombo);
        pedido.setDescuentoPuntos(descuentoPuntos);
        Pedido guardado = pedidos.save(pedido);
        publicarEvento("pedido-creado", guardado.getId());
        publicarEvento("productos-cambiados", null);
        return guardado;
    }

    public Pedido actualizar(Long id, SolicitudPedidoDTO solicitud) {
        Pedido pedido = pedidos.buscarPorIdCompleto(id).orElse(null);
        if (pedido == null) return null;
        String estadoActual = pedido.getEstado() == null ? "NUEVO" : pedido.getEstado().toUpperCase(Locale.ROOT);
        if ("ENTREGADO".equals(estadoActual) || "CANCELADO".equals(estadoActual)) {
            throw new IllegalArgumentException(
                    "No se puede editar un pedido que ya está en estado " + estadoActual);
        }
        var cliente = usuarios.findById(solicitud.getClienteId())
                .orElseThrow(() -> new IllegalArgumentException("El cliente indicado no existe"));

        devolverStock(pedido);
        List<DetallePedido> detalles = resolverItemsYDescontarStock(solicitud.getItems(), true);
        double montoExtras = pedido.getMontoExtras() != null ? pedido.getMontoExtras() : 0.0;
        double descuentoCombo = calcularDescuentoCombo(detalles);
        double descuentoPuntos = pedido.getDescuentoPuntos() != null ? pedido.getDescuentoPuntos() : 0.0;
        double nuevoTotal = Math.max(0.0,
                detalles.stream().mapToDouble(DetallePedido::getSubtotal).sum() + montoExtras - descuentoCombo - descuentoPuntos);

        pedido.setCliente(cliente);
        pedido.setMensaje(solicitud.getMensaje());
        pedido.setItems(detalles);
        pedido.setDescuentoCombo(descuentoCombo);
        pedido.setTotal(nuevoTotal);
        Pedido guardado = pedidos.save(pedido);
        publicarEvento("pedido-actualizado", guardado.getId());
        publicarEvento("productos-cambiados", null);
        return guardado;
    }

    public Pedido actualizarEstado(Long id, ActualizarEstadoPedidoDTO dto, boolean esCafeteria, Long usuarioAutenticadoId) {
        return actualizarEstado(id, dto, esCafeteria ? "CAFETERIA" : "ESTUDIANTE", usuarioAutenticadoId);
    }

    public Pedido actualizarEstado(Long id, ActualizarEstadoPedidoDTO dto, String rolRaw, Long usuarioAutenticadoId) {
        Pedido pedido = pedidos.buscarPorIdCompleto(id).orElse(null);
        if (pedido == null) return null;

        String rol = (rolRaw == null || rolRaw.isBlank()) ? "ESTUDIANTE" : rolRaw.trim().toUpperCase(Locale.ROOT);
        boolean esAdmin = "CAFETERIA".equals(rol);
        boolean esCocina = "COCINA".equals(rol);
        boolean esRecepcion = "RECEPCIONISTA".equals(rol);

        if (!esAdmin && !esCocina && !esRecepcion) {
            if (!usuarioAutenticadoId.equals(pedido.getClienteId())) {
                return null;
            }
            String estadoSolicitado = dto.estado() == null ? "" : dto.estado().trim().toUpperCase(Locale.ROOT);
            if (!"CANCELADO".equals(estadoSolicitado)) {
                throw new IllegalArgumentException("El estudiante solo puede cancelar su pedido");
            }
            if (!"NUEVO".equalsIgnoreCase(pedido.getEstado())) {
                throw new IllegalArgumentException("Solo se pueden cancelar pedidos que aún estén en estado NUEVO");
            }
            devolverStock(pedido);
            pedido.setEstado("CANCELADO");
            pedido.setFechaCancelacion(LocalDateTime.now());
            String motivoEst = (dto.motivoCancelacion() != null && !dto.motivoCancelacion().isBlank())
                    ? dto.motivoCancelacion().trim()
                    : "Cancelado por el estudiante";
            pedido.setMotivoCancelacion(motivoEst);
            Pedido canceladoEst = pedidos.save(pedido);
            auditar("PEDIDO", canceladoEst.getId(), "CANCELAR", "Boleto #" + canceladoEst.getCodigo() + " cancelado por estudiante: " + motivoEst);
            publicarEvento("pedido-actualizado", canceladoEst.getId());
            publicarEvento("productos-cambiados", null);
            return canceladoEst;
        }

        if (dto.estadoPago() != null && !dto.estadoPago().isBlank()) {
            if (esCocina) {
                throw new IllegalArgumentException("El rol COCINA no tiene permiso para aprobar o rechazar pagos");
            }
            String nuevoEstadoPago = dto.estadoPago().trim().toUpperCase(Locale.ROOT);
            if (!ESTADOS_PAGO_VALIDOS.contains(nuevoEstadoPago)) {
                throw new IllegalArgumentException("Estado de pago no soportado: PENDIENTE, PAGADO o RECHAZADO");
            }
            if ("CANCELADO".equalsIgnoreCase(pedido.getEstado()) && "PAGADO".equals(nuevoEstadoPago)) {
                throw new IllegalArgumentException("No se puede confirmar el pago de una orden que ya fue CANCELADA");
            }
            pedido.setEstadoPago(nuevoEstadoPago);
            auditar("PEDIDO", pedido.getId(), "PAGO_" + nuevoEstadoPago, "Boleto #" + pedido.getCodigo() + " estado de pago -> " + nuevoEstadoPago);
            if ("RECHAZADO".equals(nuevoEstadoPago)) {
                if (!"CANCELADO".equalsIgnoreCase(pedido.getEstado())) {
                    devolverStock(pedido);
                }
                pedido.setEstado("CANCELADO");
                pedido.setFechaCancelacion(LocalDateTime.now());
                String motivoRechazo = (dto.motivoCancelacion() != null && !dto.motivoCancelacion().isBlank())
                        ? dto.motivoCancelacion().trim()
                        : "Pago rechazado en caja: N° de operación no verificado";
                pedido.setMotivoCancelacion(motivoRechazo);
            }
        }

        if (dto.estado() != null && !dto.estado().isBlank()) {
            String nuevoEstado = validarEstado(dto.estado());
            if (esCocina && !List.of("EN_PREPARACION", "LISTO").contains(nuevoEstado)) {
                throw new IllegalArgumentException(
                        "El rol COCINA solo puede pasar comandas a EN_PREPARACION o LISTO");
            }
            if (esRecepcion && List.of("EN_PREPARACION", "LISTO").contains(nuevoEstado)) {
                throw new IllegalArgumentException(
                        "El rol RECEPCIONISTA no puede preparar comandas en cocina; solo validar pagos, entregar o cancelar");
            }
            String estadoActual = pedido.getEstado() == null ? "NUEVO" : pedido.getEstado().toUpperCase(Locale.ROOT);

            if ("CANCELADO".equals(estadoActual) && !"CANCELADO".equals(nuevoEstado)) {
                throw new IllegalArgumentException(
                        "Un pedido CANCELADO ya devolvió su stock al inventario y no puede reactivarse");
            }
            if ("ENTREGADO".equals(estadoActual) && !"ENTREGADO".equals(nuevoEstado)) {
                throw new IllegalArgumentException(
                        "Un pedido ENTREGADO ya fue cerrado contablemente y no puede cambiar de estado");
            }

            List<String> flujoProgresivo = List.of("NUEVO", "EN_PREPARACION", "LISTO", "ENTREGADO");
            int idxActual = flujoProgresivo.indexOf(estadoActual);
            int idxNuevo = flujoProgresivo.indexOf(nuevoEstado);
            if (idxActual >= 0 && idxNuevo >= 0 && idxNuevo < idxActual) {
                throw new IllegalArgumentException(
                        "Flujo inválido: no se puede retroceder un pedido de " + estadoActual + " a " + nuevoEstado);
            }

            if (List.of("EN_PREPARACION", "LISTO", "ENTREGADO").contains(nuevoEstado)
                    && !"PAGADO".equalsIgnoreCase(pedido.getEstadoPago())) {
                throw new IllegalArgumentException(
                        "Primero debes confirmar el pago del pedido antes de pasarlo a Cocina o Barra");
            }

            if ("CANCELADO".equals(nuevoEstado) && !"CANCELADO".equalsIgnoreCase(estadoActual)) {
                devolverStock(pedido);
            }
            if ("CANCELADO".equals(nuevoEstado)) {
                if (dto.motivoCancelacion() != null && !dto.motivoCancelacion().isBlank()) {
                    pedido.setMotivoCancelacion(dto.motivoCancelacion().trim());
                } else if (pedido.getMotivoCancelacion() == null || pedido.getMotivoCancelacion().isBlank()) {
                    pedido.setMotivoCancelacion("Cancelado en control de Caja/Cocina");
                }
                if (pedido.getFechaCancelacion() == null) {
                    pedido.setFechaCancelacion(LocalDateTime.now());
                }
                auditar("PEDIDO", pedido.getId(), "CANCELAR", "Boleto #" + pedido.getCodigo() + " cancelado: " + pedido.getMotivoCancelacion());
            } else if ("EN_PREPARACION".equals(nuevoEstado) && pedido.getFechaPreparacion() == null) {
                pedido.setFechaPreparacion(LocalDateTime.now());
            } else if ("LISTO".equals(nuevoEstado) && pedido.getFechaListo() == null) {
                pedido.setFechaListo(LocalDateTime.now());
            } else if ("ENTREGADO".equals(nuevoEstado) && pedido.getFechaEntrega() == null) {
                pedido.setFechaEntrega(LocalDateTime.now());
            }
            pedido.setEstado(nuevoEstado);
        }

        Pedido actualizado = pedidos.save(pedido);
        publicarEvento("pedido-actualizado", actualizado.getId());
        if ("CANCELADO".equalsIgnoreCase(actualizado.getEstado())) {
            publicarEvento("productos-cambiados", null);
        }
        return actualizado;
    }

    private String validarEstado(String estadoRaw) {
        String estado = estadoRaw.trim().toUpperCase(Locale.ROOT);
        if (!ESTADOS_VALIDOS.contains(estado)) {
            throw new IllegalArgumentException(
                    "Estado no soportado: NUEVO, EN_PREPARACION, LISTO, ENTREGADO o CANCELADO");
        }
        return estado;
    }

    private void devolverStock(Pedido pedido) {
        if (pedido.getItems() == null) return;
        for (DetallePedido item : pedido.getItems()) {
            Producto prod = item.getProducto();
            if (prod != null && prod.getStock() != null) {
                prod.setStock(prod.getStock() + item.getCantidad());
                if (prod.getStock() > 0) {
                    prod.setDisponible(true);
                }
                productos.save(prod);
            }
        }
    }

    private java.util.Optional<com.utp.cafeteria.model.Usuario> buscarUsuarioConBloqueo(Long id) {
        if (id == null) return java.util.Optional.empty();
        var bloqueado = usuarios.buscarPorIdParaActualizar(id);
        return bloqueado.isPresent() ? bloqueado : usuarios.findById(id);
    }

    private java.util.Optional<Producto> buscarProductoConBloqueo(Long id) {
        if (id == null) return java.util.Optional.empty();
        var bloqueado = productos.buscarPorIdParaActualizar(id);
        return bloqueado.isPresent() ? bloqueado : productos.findById(id);
    }

    private List<DetallePedido> resolverItemsYDescontarStock(List<ItemPedidoDTO> items, boolean descontarStock) {
        if (items == null || items.isEmpty()) throw new IllegalArgumentException("El pedido debe contener al menos un producto");
        java.util.Map<Long, Integer> cantidadesPorProducto = new java.util.LinkedHashMap<>();
        for (ItemPedidoDTO item : items) {
            if (item.productoId() == null || item.cantidad() == null || item.cantidad() < 1)
                throw new IllegalArgumentException("Cada producto requiere productoId y cantidad mayor a cero");
            cantidadesPorProducto.merge(item.productoId(), item.cantidad(), Integer::sum);
        }
        List<DetallePedido> detalles = new ArrayList<>();
        for (var entry : cantidadesPorProducto.entrySet()) {
            Long productoId = entry.getKey();
            int cantidad = entry.getValue();
            if (cantidad > 10)
                throw new IllegalArgumentException("El máximo permitido por plato en un mismo ticket es de 10 unidades");
            var producto = (descontarStock ? buscarProductoConBloqueo(productoId) : productos.findById(productoId))
                    .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado: " + productoId));
            if (!Boolean.TRUE.equals(producto.getDisponible()))
                throw new IllegalArgumentException("Producto no disponible: " + productoId);
            if (descontarStock && producto.getStock() != null) {
                if (producto.getStock() < cantidad) {
                    throw new IllegalArgumentException("Stock insuficiente para " + producto.getNombre()
                            + " (disponible: " + producto.getStock() + ")");
                }
                int nuevoStock = producto.getStock() - cantidad;
                producto.setStock(nuevoStock);
                if (nuevoStock == 0) {
                    producto.setDisponible(false);
                }
                productos.save(producto);
            }
            DetallePedido detalle = new DetallePedido();
            detalle.setProducto(producto);
            detalle.setCantidad(cantidad);
            detalle.setPrecioUnitario(producto.getPrecio());
            detalle.setSubtotal(producto.getPrecio() * cantidad);
            detalles.add(detalle);
        }
        return detalles;
    }

    private String normalizarMetodoPago(String metodo) {
        if (metodo == null) throw new IllegalArgumentException("El método de pago es obligatorio");
        String normalizado = metodo.trim().toUpperCase(Locale.ROOT);
        if (!List.of("TARJETA", "YAPE", "PLIN").contains(normalizado))
            throw new IllegalArgumentException("Método no soportado: TARJETA, YAPE o PLIN");
        return normalizado;
    }

    public boolean eliminar(Long id) {
        Pedido pedido = pedidos.buscarPorIdCompleto(id).orElse(null);
        if (pedido == null) {
            if (!pedidos.existsById(id)) return false;
            pedidos.deleteById(id);
            publicarEvento("pedido-actualizado", id);
            return true;
        }
        if ("ENTREGADO".equalsIgnoreCase(pedido.getEstado())) {
            throw new IllegalArgumentException(
                    "No se puede eliminar un pedido ENTREGADO por trazabilidad contable e ITIL");
        }
        if (!"CANCELADO".equalsIgnoreCase(pedido.getEstado())) {
            devolverStock(pedido);
        }
        pedidos.deleteById(id);
        publicarEvento("pedido-actualizado", id);
        publicarEvento("productos-cambiados", null);
        return true;
    }

    @Transactional(readOnly = true)
    public Double recaudacionPorFecha(String fecha) {
        return pedidos.recaudarPorFecha(fecha);
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> arqueoPorFecha(String fecha) {
        Double totalBase = pedidos.recaudarPorFecha(fecha);
        double totalRecaudado = totalBase != null ? totalBase : 0.0;

        List<Pedido> todos = pedidos.buscar(null, null);
        double totalYape = 0.0;
        double totalPlin = 0.0;
        double totalTarjeta = 0.0;
        int cantidadEntregados = 0;
        java.util.Map<String, int[]> conteoPlatos = new java.util.HashMap<>();
        java.util.Map<String, Double> montoPlatos = new java.util.HashMap<>();

        for (Pedido p : todos) {
            if ("ENTREGADO".equalsIgnoreCase(p.getEstado())
                    && p.getFechaRegistro() != null
                    && p.getFechaRegistro().startsWith(fecha)) {
                cantidadEntregados++;
                double monto = p.getTotal() != null ? p.getTotal() : 0.0;
                if ("YAPE".equalsIgnoreCase(p.getMetodoPago())) {
                    totalYape += monto;
                } else if ("PLIN".equalsIgnoreCase(p.getMetodoPago())) {
                    totalPlin += monto;
                } else if ("TARJETA".equalsIgnoreCase(p.getMetodoPago())) {
                    totalTarjeta += monto;
                }
                if (p.getItems() != null) {
                    for (DetallePedido det : p.getItems()) {
                        String nom = det.getNombreProducto() != null ? det.getNombreProducto() : "Plato";
                        int cant = det.getCantidad() != null ? det.getCantidad() : 0;
                        double sub = det.getSubtotal() != null ? det.getSubtotal() : 0.0;
                        conteoPlatos.computeIfAbsent(nom, k -> new int[]{0})[0] += cant;
                        montoPlatos.put(nom, montoPlatos.getOrDefault(nom, 0.0) + sub);
                    }
                }
            }
        }

        List<java.util.Map<String, Object>> topPlatos = conteoPlatos.entrySet().stream()
                .sorted((a, b) -> Integer.compare(b.getValue()[0], a.getValue()[0]))
                .limit(3)
                .map(e -> java.util.Map.<String, Object>of(
                        "nombre", e.getKey(),
                        "cantidad", e.getValue()[0],
                        "recaudado", montoPlatos.getOrDefault(e.getKey(), 0.0)))
                .toList();

        double sumaCalificaciones = 0.0;
        int totalCalificaciones = 0;
        for (Pedido p : todos) {
            if (p.getCalificacion() != null && p.getCalificacion() >= 1 && p.getCalificacion() <= 5) {
                sumaCalificaciones += p.getCalificacion();
                totalCalificaciones++;
            }
        }
        double promedioCalificacion = totalCalificaciones > 0
                ? Math.round((sumaCalificaciones / totalCalificaciones) * 10.0) / 10.0
                : 0.0;

        java.util.Map<String, Object> resultado = new java.util.LinkedHashMap<>();
        resultado.put("fecha", fecha);
        resultado.put("totalRecaudado", totalRecaudado);
        resultado.put("totalYape", totalYape);
        resultado.put("totalPlin", totalPlin);
        resultado.put("totalTarjeta", totalTarjeta);
        resultado.put("cantidadEntregados", cantidadEntregados);
        resultado.put("topPlatos", topPlatos);
        resultado.put("promedioCalificacion", promedioCalificacion);
        resultado.put("totalCalificaciones", totalCalificaciones);
        return resultado;
    }

    public Pedido calificarPedido(Long id, Integer calificacion, Long usuarioAutenticadoId) {
        if (calificacion == null || calificacion < 1 || calificacion > 5) {
            throw new IllegalArgumentException("La calificación debe estar entre 1 y 5 estrellas");
        }
        Pedido pedido = pedidos.buscarPorIdCompleto(id).orElse(null);
        if (pedido == null) return null;
        if (usuarioAutenticadoId != null && !usuarioAutenticadoId.equals(pedido.getClienteId())) {
            throw new IllegalArgumentException("Solo puedes calificar tus propios pedidos");
        }
        if (!"ENTREGADO".equalsIgnoreCase(pedido.getEstado())) {
            throw new IllegalArgumentException("Solo se pueden calificar pedidos que ya fueron ENTREGADOS");
        }
        if (pedido.getCalificacion() != null) {
            throw new IllegalArgumentException("Este pedido ya fue calificado anteriormente");
        }
        pedido.setCalificacion(calificacion);
        Pedido guardado = pedidos.save(pedido);
        publicarEvento("pedido-actualizado", guardado.getId());
        return guardado;
    }

    private double calcularDescuentoCombo(List<DetallePedido> detalles) {
        boolean tieneSalado = false;
        boolean tieneBebida = false;
        boolean tienePostre = false;
        for (DetallePedido d : detalles) {
            String cat = (d.getProducto() != null && d.getProducto().getCategoria() != null)
                    ? d.getProducto().getCategoria().toUpperCase(Locale.ROOT)
                    : "";
            if ("SANDWICH".equals(cat) || "ANTOJITOS".equals(cat)) tieneSalado = true;
            else if ("BEBIDAS".equals(cat)) tieneBebida = true;
            else if ("ENDULZATE".equals(cat)) tienePostre = true;
        }
        if (tieneSalado && tieneBebida && tienePostre) {
            return 2.0;
        }
        if (tieneSalado && tieneBebida) {
            return 1.0;
        }
        return 0.0;
    }

    private List<CatalogoExtras> validarYResolverExtras(List<String> extrasIds, List<DetallePedido> detalles) {
        if (extrasIds == null || extrasIds.isEmpty()) {
            return List.of();
        }
        Set<String> gruposPresentes = new HashSet<>();
        for (DetallePedido d : detalles) {
            String cat = (d.getProducto() != null && d.getProducto().getCategoria() != null)
                    ? d.getProducto().getCategoria().toUpperCase(Locale.ROOT)
                    : "";
            if ("SANDWICH".equals(cat) || "ANTOJITOS".equals(cat)) {
                gruposPresentes.add("SALADO");
            } else if ("BEBIDAS".equals(cat)) {
                gruposPresentes.add("BEBIDAS");
            } else if ("ENDULZATE".equals(cat)) {
                gruposPresentes.add("ENDULZATE");
            }
        }
        Set<CatalogoExtras> unicos = new LinkedHashSet<>();
        for (String rawId : extrasIds) {
            CatalogoExtras extra = CatalogoExtras.buscarPorId(rawId)
                    .orElseThrow(() -> new IllegalArgumentException("Adicional no válido en el catálogo: " + rawId));
            if (!unicos.add(extra)) {
                throw new IllegalArgumentException("El adicional '" + extra.getNombre() + "' está duplicado en la solicitud");
            }
            if (!gruposPresentes.contains(extra.getGrupo())) {
                throw new IllegalArgumentException("El adicional '" + extra.getNombre()
                        + "' requiere al menos un producto compatible del grupo " + extra.getGrupo() + " en el pedido");
            }
        }
        return new ArrayList<>(unicos);
    }

    private String construirCremasYExtrasOficial(String cremasYExtrasRaw, List<CatalogoExtras> extrasValidados) {
        String parteOpciones = null;
        if (cremasYExtrasRaw != null && !cremasYExtrasRaw.isBlank()) {
            for (String segmento : cremasYExtrasRaw.split("\\|")) {
                String limpio = segmento.trim();
                if (!limpio.isEmpty() && !limpio.toLowerCase(Locale.ROOT).startsWith("adicionales:")) {
                    parteOpciones = (parteOpciones == null) ? limpio : parteOpciones + " | " + limpio;
                }
            }
        }
        String parteExtras = null;
        if (!extrasValidados.isEmpty()) {
            List<String> etiquetas = extrasValidados.stream()
                    .map(e -> String.format(Locale.US, "%s (S/ %.2f)", e.getNombre(), e.getPrecio()))
                    .toList();
            parteExtras = "Adicionales: " + String.join(", ", etiquetas);
        }
        if (parteOpciones != null && parteExtras != null) {
            return parteOpciones + " | " + parteExtras;
        }
        return parteOpciones != null ? parteOpciones : parteExtras;
    }

    private boolean esCocinaAbierta() {
        if (configuracion == null) {
            return true;
        }
        return configuracion.findById(CLAVE_COCINA_ABIERTA)
                .map(c -> Boolean.parseBoolean(c.getValor()))
                .orElse(true);
    }

    private String obtenerMotivoPausaCocina() {
        if (configuracion == null) {
            return MOTIVO_PAUSA_DEFAULT;
        }
        return configuracion.findById(CLAVE_COCINA_MOTIVO)
                .map(ConfiguracionSistema::getValor)
                .filter(v -> !v.isBlank())
                .orElse(MOTIVO_PAUSA_DEFAULT);
    }

    @Transactional(readOnly = true)
    public java.util.Map<String, Object> obtenerEstadoCocina() {
        return java.util.Map.of(
                "cocinaAbierta", esCocinaAbierta(),
                "motivoPausa", obtenerMotivoPausaCocina());
    }

    public java.util.Map<String, Object> cambiarEstadoCocina(boolean abierta, String motivo) {
        String motivoFinal = (motivo != null && !motivo.isBlank()) ? motivo.trim() : obtenerMotivoPausaCocina();
        if (configuracion != null) {
            configuracion.save(new ConfiguracionSistema(CLAVE_COCINA_ABIERTA, Boolean.toString(abierta)));
            configuracion.save(new ConfiguracionSistema(CLAVE_COCINA_MOTIVO, motivoFinal));
        }
        auditar("COCINA", null, abierta ? "REANUDAR_COCINA" : "PAUSAR_COCINA",
                abierta ? "Cocina reanudada para recepción de pedidos" : "Cocina pausada: " + motivoFinal);
        publicarEvento("cocina-cambiada", null);
        return java.util.Map.of(
                "cocinaAbierta", abierta,
                "motivoPausa", motivoFinal);
    }

    public Pedido reportarIncidencia(Long id, String tipo, String detalle, Long usuarioAutenticadoId) {
        if (detalle == null || detalle.isBlank()) {
            throw new IllegalArgumentException("Describe brevemente el detalle de la incidencia");
        }
        Pedido pedido = pedidos.buscarPorIdCompleto(id).orElse(null);
        if (pedido == null) return null;
        if (usuarioAutenticadoId != null && !usuarioAutenticadoId.equals(pedido.getClienteId())) {
            throw new IllegalArgumentException("Solo puedes reportar incidencias sobre tus propios boletos");
        }
        pedido.setIncidenciaTipo(tipo != null && !tipo.isBlank() ? tipo.trim().toUpperCase(Locale.ROOT) : "INCIDENCIA_SERVICIO");
        pedido.setIncidenciaDetalle(detalle.trim());
        pedido.setIncidenciaEstado("ABIERTA");
        pedido.setIncidenciaFecha(LocalDateTime.now().format(FECHA));
        Pedido guardado = pedidos.save(pedido);
        if (incidenciaService != null && pedido.getClienteId() != null) {
            Long repId = usuarioAutenticadoId != null ? usuarioAutenticadoId : pedido.getClienteId();
            incidenciaService.crearTicket(repId, pedido.getId(), "INCIDENTE", pedido.getIncidenciaTipo(),
                    pedido.getIncidenciaDetalle(), "MEDIO", "MEDIA");
        }
        publicarEvento("pedido-actualizado", guardado.getId());
        return guardado;
    }

    public Pedido resolverIncidencia(Long id, String respuesta) {
        if (respuesta == null || respuesta.isBlank()) {
            throw new IllegalArgumentException("Ingresa la acción correctiva o respuesta para cerrar el ticket ITIL");
        }
        Pedido pedido = pedidos.buscarPorIdCompleto(id).orElse(null);
        if (pedido == null) return null;
        pedido.setIncidenciaRespuesta(respuesta.trim());
        pedido.setIncidenciaEstado("RESUELTA");
        Pedido guardado = pedidos.save(pedido);
        publicarEvento("pedido-actualizado", guardado.getId());
        return guardado;
    }

    @Transactional(readOnly = true)
    public int calcularPuntosDisponiblesCliente(Long clienteId) {
        if (clienteId == null) return 0;
        List<Pedido> delCliente = pedidos.buscar(null, clienteId);
        int ganados = 0;
        int gastados = 0;
        for (Pedido p : delCliente) {
            if ("ENTREGADO".equalsIgnoreCase(p.getEstado()) && p.getTotal() != null) {
                ganados += (int) Math.floor(p.getTotal());
            }
            if (!"CANCELADO".equalsIgnoreCase(p.getEstado())
                    && p.getDescuentoPuntos() != null
                    && p.getDescuentoPuntos() > 0) {
                gastados += 100;
            }
        }
        return Math.max(0, ganados - gastados);
    }

    @Transactional(readOnly = true)
    public Pedido verificarBoletoPublicoQr(String codigo, String pin) {
        if (codigo == null || codigo.isBlank()) return null;
        String limpio = codigo.trim().replace("#", "").toUpperCase(Locale.ROOT);
        return pedidos.buscar(null, null).stream()
                .filter(p -> p.getCodigo() != null && p.getCodigo().toUpperCase(Locale.ROOT).equals(limpio))
                .filter(p -> pin == null || pin.isBlank() || p.getPinEntrega() == null || p.getPinEntrega().equalsIgnoreCase(pin.trim()))
                .findFirst()
                .orElse(null);
    }

    public Pedido validarEntregaPorPinOCodigo(String codigoOPin) {
        if (codigoOPin == null || codigoOPin.isBlank()) {
            throw new IllegalArgumentException("Ingresa el código del boleto (#CAF-XXXX) o el PIN de 4 dígitos");
        }
        String limpio = codigoOPin.trim().replace("#", "").toUpperCase(Locale.ROOT);
        List<Pedido> todos = pedidos.buscar(null, null);
        Pedido encontrado = todos.stream()
                .filter(p -> !"CANCELADO".equalsIgnoreCase(p.getEstado())
                        && !"ENTREGADO".equalsIgnoreCase(p.getEstado())
                        && ((p.getCodigo() != null && p.getCodigo().toUpperCase(Locale.ROOT).contains(limpio))
                                || (p.getPinEntrega() != null && p.getPinEntrega().equalsIgnoreCase(limpio))))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException(
                        "No se encontró ningún pedido activo pendiente de entrega con el código/PIN: " + codigoOPin));

        if (!"LISTO".equalsIgnoreCase(encontrado.getEstado())) {
            throw new IllegalArgumentException(
                    "El boleto #" + encontrado.getCodigo() + " está en estado " + encontrado.getEstado()
                            + ". Solo se pueden entregar pedidos que ya estén LISTOS en barra.");
        }

        encontrado.setEstado("ENTREGADO");
        encontrado.setEstadoPago("PAGADO");
        if (encontrado.getFechaEntrega() == null) {
            encontrado.setFechaEntrega(LocalDateTime.now());
        }
        Pedido entregado = pedidos.save(encontrado);
        auditar("PEDIDO", entregado.getId(), "ENTREGAR_PIN", "Entrega validada para boleto #" + entregado.getCodigo());
        publicarEvento("pedido-actualizado", entregado.getId());
        return entregado;
    }
}
