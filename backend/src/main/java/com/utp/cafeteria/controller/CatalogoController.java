package com.utp.cafeteria.controller;

import java.util.List;
import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.utp.cafeteria.service.CatalogoExtras;

@RestController
@RequestMapping("/api/catalogo")
public class CatalogoController {

    @GetMapping("/extras")
    public List<Map<String, Object>> listarExtras() {
        return CatalogoExtras.listarComoMapa();
    }
}
