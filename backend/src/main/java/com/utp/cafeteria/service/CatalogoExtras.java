package com.utp.cafeteria.service;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

public enum CatalogoExtras {
    QUESO("SALADO", "+Queso fundido", 1.5),
    HUEVO("SALADO", "+Huevo frito", 1.5),
    PAPAS("SALADO", "+Papas al hilo extra", 2.0),
    SHOT_CAFE("BEBIDAS", "+Shot extra de café", 1.5),
    LECHE_DESL("BEBIDAS", "+Leche deslactosada", 1.0),
    MANJAR_EXT("ENDULZATE", "+Manjar blanco extra", 1.0),
    COMBINADO("ENDULZATE", "+Combinado arroz con leche", 2.0);

    private final String grupo;
    private final String nombre;
    private final double precio;

    CatalogoExtras(String grupo, String nombre, double precio) {
        this.grupo = grupo;
        this.nombre = nombre;
        this.precio = precio;
    }

    public String getGrupo() {
        return grupo;
    }

    public String getNombre() {
        return nombre;
    }

    public double getPrecio() {
        return precio;
    }

    public static Optional<CatalogoExtras> buscarPorId(String id) {
        if (id == null || id.isBlank()) {
            return Optional.empty();
        }
        String normalizado = id.trim().toUpperCase(Locale.ROOT);
        return Arrays.stream(values())
                .filter(e -> e.name().equals(normalizado))
                .findFirst();
    }

    public static List<Map<String, Object>> listarComoMapa() {
        return Arrays.stream(values())
                .map(e -> {
                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("id", e.name());
                    item.put("grupo", e.getGrupo());
                    item.put("nombre", e.getNombre());
                    item.put("precio", e.getPrecio());
                    return item;
                })
                .toList();
    }
}
