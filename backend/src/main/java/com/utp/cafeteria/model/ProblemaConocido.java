package com.utp.cafeteria.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "problemas_conocidos")
public class ProblemaConocido {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String codigo;

    @Column(nullable = false, length = 140)
    private String titulo;

    @Column(nullable = false, length = 60)
    private String tipoIncidenteRelacionado;

    @Column(length = 500)
    private String causaRaiz;

    @Column(nullable = false, length = 500)
    private String workaround;

    @Column(nullable = false, length = 30)
    private String estado; // ABIERTO, ERROR_CONOCIDO, RESUELTO

    @Column(nullable = false)
    private LocalDateTime fechaCreacion;

    public ProblemaConocido() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }

    public String getTitulo() {
        return titulo;
    }

    public void setTitulo(String titulo) {
        this.titulo = titulo;
    }

    public String getTipoIncidenteRelacionado() {
        return tipoIncidenteRelacionado;
    }

    public void setTipoIncidenteRelacionado(String tipoIncidenteRelacionado) {
        this.tipoIncidenteRelacionado = tipoIncidenteRelacionado;
    }

    public String getCausaRaiz() {
        return causaRaiz;
    }

    public void setCausaRaiz(String causaRaiz) {
        this.causaRaiz = causaRaiz;
    }

    public String getWorkaround() {
        return workaround;
    }

    public void setWorkaround(String workaround) {
        this.workaround = workaround;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public LocalDateTime getFechaCreacion() {
        return fechaCreacion;
    }

    public void setFechaCreacion(LocalDateTime fechaCreacion) {
        this.fechaCreacion = fechaCreacion;
    }
}
