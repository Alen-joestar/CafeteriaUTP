package com.utp.cafeteria.service;

public interface PasarelaPago {
    String procesar(String metodo, String referencia, double monto);

    default String autorizarReferencia(String metodo, double monto) {
        return "UTPPAY-" + System.currentTimeMillis();
    }

    default boolean esReferenciaAutorizada(String referencia) {
        return referencia != null && referencia.trim().toUpperCase(java.util.Locale.ROOT).startsWith("UTPPAY-");
    }
}
