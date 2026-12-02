package com.utp.cafeteria.service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class PasarelaPagoPendiente implements PasarelaPago {

    private static final String DEFAULT_SECRET = "Cafeteria_UTP_2026_aplicacion_web_miaPiuraCafe";
    private final String secret;

    public PasarelaPagoPendiente() {
        this(DEFAULT_SECRET);
    }

    @org.springframework.beans.factory.annotation.Autowired
    public PasarelaPagoPendiente(@Value("${app.jwt.secret:" + DEFAULT_SECRET + "}") String secret) {
        this.secret = (secret == null || secret.isBlank()) ? DEFAULT_SECRET : secret;
    }

    @Override
    public String autorizarReferencia(String metodo, double monto) {
        String metodoNorm = metodo == null ? "YAPE" : metodo.trim().toUpperCase(Locale.ROOT);
        String nonce = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase(Locale.ROOT);
        long ts = System.currentTimeMillis();
        String payload = metodoNorm + "-" + ts + "-" + nonce;
        String firma = firmar(payload);
        return "UTPPAY-" + payload + "-" + firma;
    }

    @Override
    public boolean esReferenciaAutorizada(String referencia) {
        if (referencia == null) return false;
        String limpio = referencia.trim().toUpperCase(Locale.ROOT);
        if (!limpio.startsWith("UTPPAY-")) return false;
        String resto = limpio.substring("UTPPAY-".length());
        int ultimoGuion = resto.lastIndexOf('-');
        if (ultimoGuion <= 0 || ultimoGuion >= resto.length() - 1) return false;
        String payload = resto.substring(0, ultimoGuion);
        String firmaRecibida = resto.substring(ultimoGuion + 1);
        String firmaEsperada = firmar(payload);
        return MessageDigest.isEqual(
                firmaRecibida.getBytes(StandardCharsets.UTF_8),
                firmaEsperada.getBytes(StandardCharsets.UTF_8));
    }

    @Override
    public String procesar(String metodo, String referencia, double monto) {
        if (esReferenciaAutorizada(referencia)) {
            return "PAGADO";
        }
        return "PENDIENTE";
    }

    private String firmar(String payload) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] hash = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash).substring(0, 12).toUpperCase(Locale.ROOT);
        } catch (Exception e) {
            throw new IllegalStateException("No se pudo firmar la referencia de pago", e);
        }
    }
}
