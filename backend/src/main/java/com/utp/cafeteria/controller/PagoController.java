package com.utp.cafeteria.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.utp.cafeteria.service.PasarelaPago;

@RestController
@RequestMapping("/api/pagos")
public class PagoController {

    private final PasarelaPago pasarelaPago;

    public PagoController(PasarelaPago pasarelaPago) {
        this.pasarelaPago = pasarelaPago;
    }

    @PostMapping("/autorizar")
    public ResponseEntity<Map<String, Object>> autorizarPago(@RequestBody Map<String, Object> body) {
        String metodo = body.get("metodoPago") != null ? body.get("metodoPago").toString() : "YAPE";
        double monto = 0.0;
        if (body.get("monto") instanceof Number n) {
            monto = n.doubleValue();
        }
        String referencia = pasarelaPago.autorizarReferencia(metodo, monto);
        return ResponseEntity.ok(Map.of(
                "referenciaPago", referencia,
                "metodoPago", metodo.toUpperCase(java.util.Locale.ROOT),
                "estado", "AUTORIZADO"));
    }
}
