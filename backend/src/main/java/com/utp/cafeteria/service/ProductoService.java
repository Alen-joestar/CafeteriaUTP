package com.utp.cafeteria.service;

import com.utp.cafeteria.model.Producto;
import com.utp.cafeteria.repository.ProductoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;

@Service
@Transactional
public class ProductoService {

    private final ProductoRepository repository;
    private final EventoService eventos;

    public ProductoService(ProductoRepository repository) {
        this(repository, null);
    }

    @Autowired
    public ProductoService(ProductoRepository repository, EventoService eventos) {
        this.repository = repository;
        this.eventos = eventos;
    }

    private void notificarCambioProductos() {
        if (eventos != null) {
            eventos.publicar("productos-cambiados", Map.of("ts", System.currentTimeMillis()));
        }
    }

    public Producto buscarPorId(Long id) {
        return repository.findById(id).orElse(null);
    }

    public List<Producto> listar(String categoria, Boolean disponible) {
        return repository.buscar(categoria, disponible);
    }

    public Producto guardar(Producto producto) {
        validar(producto);
        producto.setId(null);
        if (producto.getDisponible() == null) {
            producto.setDisponible(producto.getStock() == null || producto.getStock() > 0);
        }
        if (producto.getStock() != null && producto.getStock() == 0) {
            producto.setDisponible(false);
        }
        Producto guardado = repository.save(producto);
        notificarCambioProductos();
        return guardado;
    }

    public Producto actualizar(Long id, Producto datos) {
        Producto existente = buscarPorId(id);
        if (existente == null) {
            return null;
        }
        validar(datos);
        existente.setNombre(datos.getNombre());
        existente.setDescripcion(datos.getDescripcion());
        existente.setPrecio(datos.getPrecio());
        existente.setCategoria(datos.getCategoria());
        if (datos.getImagenUrl() != null) {
            existente.setImagenUrl(datos.getImagenUrl());
        }
        Integer stockAnterior = existente.getStock();
        if (datos.getStock() != null) {
            existente.setStock(datos.getStock());
        }
        if (datos.getDisponible() != null) {
            existente.setDisponible(datos.getDisponible());
        }
        if (stockAnterior != null && stockAnterior <= 0 && existente.getStock() != null && existente.getStock() > 0) {
            existente.setDisponible(true);
        }
        if (existente.getStock() != null && existente.getStock() == 0) {
            existente.setDisponible(false);
        }
        Producto actualizado = repository.save(existente);
        notificarCambioProductos();
        return actualizado;
    }

    public boolean eliminar(Long id) {
        if (!repository.existsById(id)) return false;
        repository.deleteById(id);
        notificarCambioProductos();
        return true;
    }

    public List<Producto> reabastecerStockCritico() {
        List<Producto> todos = repository.findAll();
        for (Producto p : todos) {
            if (p.getStock() == null || p.getStock() <= 5 || !Boolean.TRUE.equals(p.getDisponible())) {
                p.setStock(20);
                p.setDisponible(true);
                repository.save(p);
            }
        }
        notificarCambioProductos();
        return repository.findAll();
    }

    private void validar(Producto producto) {
        if (producto.getNombre() == null || producto.getNombre().isBlank()) throw new IllegalArgumentException("El nombre es obligatorio");
        if (producto.getCategoria() == null || producto.getCategoria().isBlank()) throw new IllegalArgumentException("La categoría es obligatoria");
        if (producto.getPrecio() == null || producto.getPrecio() <= 0) throw new IllegalArgumentException("El precio debe ser mayor a cero");
        if (producto.getStock() != null && producto.getStock() < 0) throw new IllegalArgumentException("El stock no puede ser negativo");
    }
}
