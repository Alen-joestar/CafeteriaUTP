package com.utp.cafeteria.service;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@Service
public class EventoService {

    private static final long TIMEOUT_MS = 30 * 60 * 1000L; // 30 minutos
    private final List<SseEmitter> emisores = new CopyOnWriteArrayList<>();

    public SseEmitter suscribir() {
        SseEmitter emisor = new SseEmitter(TIMEOUT_MS);
        emisores.add(emisor);

        emisor.onCompletion(() -> emisores.remove(emisor));
        emisor.onTimeout(() -> {
            emisor.complete();
            emisores.remove(emisor);
        });
        emisor.onError(e -> emisores.remove(emisor));

        try {
            emisor.send(SseEmitter.event()
                    .name("conectado")
                    .data(Map.of("ok", true), MediaType.APPLICATION_JSON));
        } catch (IOException e) {
            emisores.remove(emisor);
        }

        return emisor;
    }

    public void publicar(String tipoEvento, Map<String, Object> payload) {
        if (emisores.isEmpty()) {
            return;
        }
        for (SseEmitter emisor : emisores) {
            try {
                emisor.send(SseEmitter.event()
                        .name(tipoEvento)
                        .data(payload != null ? payload : Map.of(), MediaType.APPLICATION_JSON));
            } catch (Exception e) {
                emisores.remove(emisor);
            }
        }
    }

    public int cantidadSuscriptores() {
        return emisores.size();
    }
}
