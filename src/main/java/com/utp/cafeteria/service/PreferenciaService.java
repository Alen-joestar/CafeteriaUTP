package com.utp.cafeteria.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.utp.cafeteria.model.PreferenciaUsuario;
import com.utp.cafeteria.repository.PreferenciaRepository;

@Service
@Transactional
public class PreferenciaService {

    private static final List<String> METODOS_VALIDOS = List.of("YAPE", "PLIN", "TARJETA");
    private final PreferenciaRepository repositorio;

    public PreferenciaService(PreferenciaRepository repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional(readOnly = true)
    public Map<String, Object> obtenerPorUsuario(Long usuarioId) {
        PreferenciaUsuario pref = repositorio.findById(usuarioId).orElse(null);
        return aMapa(usuarioId, pref);
    }

    @SuppressWarnings("unchecked")
    public Map<String, Object> actualizarPorUsuario(Long usuarioId, Map<String, Object> cambios) {
        PreferenciaUsuario pref = repositorio.findById(usuarioId)
                .orElseGet(() -> {
                    PreferenciaUsuario nueva = new PreferenciaUsuario();
                    nueva.setUsuarioId(usuarioId);
                    nueva.setMetodoPago("YAPE");
                    nueva.setCremaFavorita("");
                    nueva.setTema("light");
                    nueva.setOnboardingVisto(false);
                    return nueva;
                });

        if (cambios.containsKey("favoritosIds") && cambios.get("favoritosIds") instanceof List<?> rawList) {
            Set<Long> unicos = new LinkedHashSet<>();
            for (Object item : rawList) {
                if (item instanceof Number num && num.longValue() > 0) {
                    unicos.add(num.longValue());
                } else if (item instanceof String str) {
                    try {
                        long id = Long.parseLong(str.trim());
                        if (id > 0) unicos.add(id);
                    } catch (NumberFormatException ignored) {
                    }
                }
            }
            String serializado = unicos.stream()
                    .map(String::valueOf)
                    .collect(Collectors.joining(","));
            pref.setFavoritosIds(serializado);
        }

        if (cambios.containsKey("metodoPago") && cambios.get("metodoPago") != null) {
            String mp = cambios.get("metodoPago").toString().trim().toUpperCase(Locale.ROOT);
            if (!METODOS_VALIDOS.contains(mp)) {
                throw new IllegalArgumentException("Método de pago preferido no válido: usa YAPE, PLIN o TARJETA");
            }
            pref.setMetodoPago(mp);
        }

        if (cambios.containsKey("cremaFavorita")) {
            String cr = cambios.get("cremaFavorita") != null ? cambios.get("cremaFavorita").toString().trim() : "";
            pref.setCremaFavorita(cr);
        }

        if (cambios.containsKey("tema") && cambios.get("tema") != null) {
            String tm = cambios.get("tema").toString().trim().toLowerCase(Locale.ROOT);
            pref.setTema("dark".equals(tm) ? "dark" : "light");
        }

        if (cambios.containsKey("onboardingVisto") && cambios.get("onboardingVisto") != null) {
            pref.setOnboardingVisto(Boolean.TRUE.equals(cambios.get("onboardingVisto")));
        }

        PreferenciaUsuario guardada = repositorio.save(pref);
        return aMapa(usuarioId, guardada);
    }

    private Map<String, Object> aMapa(Long usuarioId, PreferenciaUsuario pref) {
        List<Long> favs = new ArrayList<>();
        if (pref != null && pref.getFavoritosIds() != null && !pref.getFavoritosIds().isBlank()) {
            for (String parte : pref.getFavoritosIds().split(",")) {
                try {
                    long id = Long.parseLong(parte.trim());
                    if (id > 0) favs.add(id);
                } catch (NumberFormatException ignored) {
                }
            }
        }
        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("usuarioId", usuarioId);
        resp.put("favoritosIds", favs);
        resp.put("metodoPago", (pref != null && pref.getMetodoPago() != null && !pref.getMetodoPago().isBlank())
                ? pref.getMetodoPago() : "YAPE");
        resp.put("cremaFavorita", (pref != null && pref.getCremaFavorita() != null)
                ? pref.getCremaFavorita() : "");
        resp.put("tema", (pref != null && pref.getTema() != null && !pref.getTema().isBlank())
                ? pref.getTema() : "light");
        resp.put("onboardingVisto", pref != null && Boolean.TRUE.equals(pref.getOnboardingVisto()));
        return resp;
    }
}
