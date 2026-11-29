package com.utp.cafeteria.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.utp.cafeteria.repository.UsuarioRepository;
import com.utp.cafeteria.service.PreferenciaService;

@RestController
@RequestMapping("/api/preferencias")
public class PreferenciaController {

    private final PreferenciaService service;
    private final UsuarioRepository usuarios;

    public PreferenciaController(PreferenciaService service, UsuarioRepository usuarios) {
        this.service = service;
        this.usuarios = usuarios;
    }

    @GetMapping("/me")
    public ResponseEntity<Map<String, Object>> obtenerMisPreferencias(Authentication authentication) {
        Long uid = usuarioId(authentication);
        return ResponseEntity.ok(service.obtenerPorUsuario(uid));
    }

    @PutMapping("/me")
    public ResponseEntity<Map<String, Object>> actualizarMisPreferencias(
            @RequestBody Map<String, Object> body,
            Authentication authentication) {
        Long uid = usuarioId(authentication);
        return ResponseEntity.ok(service.actualizarPorUsuario(uid, body));
    }

    private Long usuarioId(Authentication authentication) {
        return usuarios.buscarPorIdentificador(authentication.getName())
                .orElseThrow(() -> new IllegalArgumentException("El usuario autenticado no existe"))
                .getId();
    }
}
