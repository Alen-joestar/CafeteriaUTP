package com.utp.cafeteria.controller;

import com.utp.cafeteria.model.Producto;
import com.utp.cafeteria.service.PedidoService;
import com.utp.cafeteria.service.ProductoService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/productos")
public class ProductoController {

    private final ProductoService service;
    private final PedidoService pedidoService;

    public ProductoController(ProductoService service, PedidoService pedidoService) {
        this.service = service;
        this.pedidoService = pedidoService;
    }

    @GetMapping
    public List<Producto> listar(@RequestParam(required = false) String categoria,
            @RequestParam(required = false) Boolean disponible) {
        return service.listar(categoria, disponible);
    }

    @GetMapping("/{id:[0-9]+}")
    public ResponseEntity<Producto> buscarPorId(@PathVariable Long id) {
        Producto producto = service.buscarPorId(id);
        if (producto == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(producto);
    }

    @GetMapping("/{id:[0-9]+}/kardex")
    public ResponseEntity<Map<String, Object>> obtenerKardex(
            @PathVariable Long id,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "5") int size) {
        Map<String, Object> kardex = pedidoService.obtenerKardexProducto(id, page, size);
        if (kardex == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(kardex);
    }

    @PostMapping
    public ResponseEntity<Producto> crear(@RequestBody Producto producto) {
        Producto creado = service.guardar(producto);
        return ResponseEntity.status(HttpStatus.CREATED).body(creado);
    }

    @PutMapping("/{id:[0-9]+}")
    public ResponseEntity<Producto> actualizar(@PathVariable Long id, @RequestBody Producto datos) {
        Producto actualizado = service.actualizar(id, datos);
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

    @PostMapping("/reabastecer-criticos")
    public ResponseEntity<List<Producto>> reabastecerCriticos() {
        return ResponseEntity.ok(service.reabastecerStockCritico());
    }

    @PatchMapping("/{id:[0-9]+}/disponibilidad")
    public ResponseEntity<Producto> cambiarDisponibilidad(@PathVariable Long id,
            @RequestBody Map<String, Boolean> body) {
        boolean disponible = Boolean.TRUE.equals(body.get("disponible"));
        Producto actualizado = service.cambiarDisponibilidad(id, disponible);
        if (actualizado == null) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(actualizado);
    }
}
