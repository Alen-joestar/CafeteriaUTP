package com.utp.cafeteria.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.utp.cafeteria.model.ActualizarEstadoPedidoDTO;
import com.utp.cafeteria.model.Pedido;
import com.utp.cafeteria.model.SolicitudPedidoDTO;
import com.utp.cafeteria.repository.UsuarioRepository;
import com.utp.cafeteria.service.PedidoService;

@RestController
@RequestMapping("/api/pedidos")
public class PedidoController {

    private final PedidoService service;
    private final UsuarioRepository usuarios;

    public PedidoController(PedidoService service, UsuarioRepository usuarios) {
        this.service = service;
        this.usuarios = usuarios;
    }

    @GetMapping
    public List<Pedido> listar(@RequestParam(required = false) String estado,
            @RequestParam(required = false) Long clienteId,
            @RequestParam(required = false) String vista,
            Authentication authentication) {
        String rol = obtenerRol(authentication);
        if ("COCINA".equals(rol)) {
            return service.listar(estado, null, vista).stream()
                    .filter(p -> "PAGADO".equalsIgnoreCase(p.getEstadoPago()))
                    .toList();
        }
        return service.listar(estado, esOperativo(authentication) ? clienteId : usuarioId(authentication), vista);
    }

    @GetMapping("/historial")
    public ResponseEntity<Map<String, Object>> listarHistorialPaginado(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String estado,
            @RequestParam(required = false) Long clienteId,
            Authentication authentication) {
        Long filtroCliente = esCafeteria(authentication) ? clienteId : usuarioId(authentication);
        return ResponseEntity.ok(service.listarHistorialPaginado(filtroCliente, estado, page, size));
    }

    @GetMapping("/resumen-cliente")
    public ResponseEntity<Map<String, Object>> obtenerResumenCliente(Authentication authentication) {
        Long uid = usuarioId(authentication);
        return ResponseEntity.ok(service.obtenerResumenCliente(uid));
    }

    @GetMapping("/monitor-barra")
    public List<Map<String, Object>> monitorBarraPublico() {
        return service.listar("LISTO", null).stream()
                .map(p -> {
                    Map<String, Object> item = new java.util.LinkedHashMap<>();
                    item.put("id", p.getId());
                    item.put("codigo", p.getCodigo());
                    item.put("nombreCliente", p.getNombreCliente() != null ? p.getNombreCliente() : "Estudiante");
                    item.put("codigoCliente", p.getCodigoCliente() != null ? p.getCodigoCliente() : "");
                    item.put("horarioRecojo", p.getHorarioRecojo() != null ? p.getHorarioRecojo() : "INMEDIATO");
                    return item;
                })
                .toList();
    }

    @GetMapping("/estado-cocina")
    public ResponseEntity<Map<String, Object>> obtenerEstadoCocina() {
        return ResponseEntity.ok(service.obtenerEstadoCocina());
    }

    @GetMapping("/verificar-qr")
    public ResponseEntity<Pedido> verificarQrPublico(
            @RequestParam String codigo,
            @RequestParam(required = false) String pin) {
        Pedido verificado = service.verificarBoletoPublicoQr(codigo, pin);
        if (verificado == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(verificado);
    }

    @PatchMapping("/estado-cocina")
    public ResponseEntity<Map<String, Object>> cambiarEstadoCocina(@RequestBody Map<String, Object> body) {
        boolean abierta = Boolean.TRUE.equals(body.get("cocinaAbierta"));
        String motivo = body.get("motivoPausa") != null ? body.get("motivoPausa").toString() : "";
        return ResponseEntity.ok(service.cambiarEstadoCocina(abierta, motivo));
    }

    @GetMapping("/recaudacion")
    public ResponseEntity<Map<String, Object>> recaudacion(
            @RequestParam(required = false) String fecha) {
        String fechaConsulta = (fecha == null || fecha.isBlank()) ? LocalDate.now().toString() : fecha.trim();
        return ResponseEntity.ok(service.arqueoPorFecha(fechaConsulta));
    }

    @PostMapping("/validar-entrega")
    public ResponseEntity<Pedido> validarEntrega(@RequestBody Map<String, String> body) {
        String codigoOPin = body.getOrDefault("codigoOPin", "");
        Pedido entregado = service.validarEntregaPorPinOCodigo(codigoOPin);
        return ResponseEntity.ok(entregado);
    }

    @GetMapping("/{id:[0-9]+}")
    public ResponseEntity<Pedido> buscarPorId(@PathVariable Long id, Authentication authentication) {
        Pedido pedido = service.buscarPorId(id);
        if (pedido == null || (!esOperativo(authentication)
                && !usuarioId(authentication).equals(pedido.getClienteId()))) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(pedido);
    }

    @PostMapping
    public ResponseEntity<?> crear(@RequestBody SolicitudPedidoDTO dto, Authentication authentication) {
        if (!esCafeteria(authentication))
            dto.setClienteId(usuarioId(authentication));
        Pedido creado = service.crearPedido(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @PatchMapping("/{id:[0-9]+}/calificar")
    public ResponseEntity<Pedido> calificar(@PathVariable Long id,
            @RequestBody Map<String, Integer> body, Authentication authentication) {
        Integer estrellas = body.get("calificacion");
        Long uid = esCafeteria(authentication) ? null : usuarioId(authentication);
        Pedido calificado = service.calificarPedido(id, estrellas, uid);
        if (calificado == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(calificado);
    }

    @PostMapping("/{id:[0-9]+}/incidencia")
    public ResponseEntity<Pedido> reportarIncidencia(@PathVariable Long id,
            @RequestBody Map<String, String> body, Authentication authentication) {
        String tipo = body.getOrDefault("tipo", "INCIDENCIA_SERVICIO");
        String detalle = body.getOrDefault("detalle", "");
        Long uid = esCafeteria(authentication) ? null : usuarioId(authentication);
        Pedido actualizado = service.reportarIncidencia(id, tipo, detalle, uid);
        if (actualizado == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(actualizado);
    }

    @PatchMapping("/{id:[0-9]+}/incidencia/resolver")
    public ResponseEntity<Pedido> resolverIncidencia(@PathVariable Long id,
            @RequestBody Map<String, String> body) {
        String respuesta = body.getOrDefault("respuesta", "");
        Pedido resuelto = service.resolverIncidencia(id, respuesta);
        if (resuelto == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(resuelto);
    }

    @PatchMapping("/{id:[0-9]+}/estado")
    public ResponseEntity<Pedido> actualizarEstado(@PathVariable Long id,
            @RequestBody ActualizarEstadoPedidoDTO dto, Authentication authentication) {
        String rol = obtenerRol(authentication);
        Long uid = "ESTUDIANTE".equals(rol) ? usuarioId(authentication) : null;
        Pedido actualizado = service.actualizarEstado(id, dto, rol, uid);
        if (actualizado == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(actualizado);
    }

    private String obtenerRol(Authentication authentication) {
        if (authentication == null) return "ESTUDIANTE";
        for (var authority : authentication.getAuthorities()) {
            String auth = authority.getAuthority();
            if ("ROLE_CAFETERIA".equals(auth)) return "CAFETERIA";
            if ("ROLE_RECEPCIONISTA".equals(auth)) return "RECEPCIONISTA";
            if ("ROLE_COCINA".equals(auth)) return "COCINA";
        }
        return "ESTUDIANTE";
    }

    private boolean esOperativo(Authentication authentication) {
        String rol = obtenerRol(authentication);
        return "CAFETERIA".equals(rol) || "RECEPCIONISTA".equals(rol) || "COCINA".equals(rol);
    }

    private boolean esCafeteria(Authentication authentication) {
        return "CAFETERIA".equals(obtenerRol(authentication));
    }

    private Long usuarioId(Authentication authentication) {
        return usuarios.buscarPorIdentificador(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("El usuario autenticado no existe"))
                .getId();
    }

    @PutMapping("/{id:[0-9]+}")
    public ResponseEntity<?> actualizar(@PathVariable Long id, @RequestBody SolicitudPedidoDTO dto) {
        Pedido actualizado = service.actualizar(id, dto);
        if (actualizado == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(actualizado);
    }

    @DeleteMapping("/{id:[0-9]+}")
    public ResponseEntity<Void> eliminar(@PathVariable Long id) {
        boolean eliminado = service.eliminar(id);
        if (!eliminado) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.noContent().build();
    }
}
