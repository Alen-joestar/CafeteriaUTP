package com.utp.cafeteria.model;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

@Entity
@Table(name = "pedidos")
public class Pedido {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, unique = true, length = 30)
    private String codigo;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "cliente_id", nullable = false)
    private Usuario cliente;
    private String mensaje;
    @Column(nullable = false)
    private Double total;
    @Column(nullable = false, length = 30)
    private String estado;
    @Column(nullable = false)
    private String fechaRegistro;
    @OneToMany(mappedBy = "pedido", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<DetallePedido> items = new ArrayList<>();
    @Column(nullable = false, length = 30)
    private String metodoPago;
    @Column(nullable = false, length = 30)
    private String estadoPago;
    @Column(length = 120)
    private String referenciaPago;
    @Column(length = 10)
    private String pinEntrega;
    @Column(length = 40)
    private String horarioRecojo;
    @Column(length = 255)
    private String cremasYExtras;
    private Double montoExtras;
    @Column(length = 180)
    private String motivoCancelacion;
    private Integer calificacion;
    private Double descuentoCombo;
    private Double descuentoPuntos;
    @Column(length = 60)
    private String incidenciaTipo;
    @Column(length = 255)
    private String incidenciaDetalle;
    @Column(length = 30)
    private String incidenciaEstado;
    @Column(length = 255)
    private String incidenciaRespuesta;
    @Column(length = 40)
    private String incidenciaFecha;
    @Column
    private LocalDateTime fechaCreacion;
    @Column
    private LocalDateTime fechaPreparacion;
    @Column
    private LocalDateTime fechaListo;
    @Column
    private LocalDateTime fechaEntrega;
    @Column
    private LocalDateTime fechaCancelacion;

    public Pedido() {
    }

    public Pedido(Long id, String codigo, Long clienteId, String mensaje, Double total, String estado,
            String fechaRegistro, List<DetallePedido> items) {
        this.id = id;
        this.codigo = codigo;
        this.cliente = clienteId == null ? null : new Usuario(clienteId, null, null, null, null, null);
        this.mensaje = mensaje;
        this.total = total;
        this.estado = estado;
        this.fechaRegistro = fechaRegistro;
        this.items = items;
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

    @JsonIgnore
    public Usuario getCliente() {
        return cliente;
    }

    public void setCliente(Usuario cliente) {
        this.cliente = cliente;
    }

    @JsonProperty("clienteId")
    public Long getClienteId() {
        return cliente == null ? null : cliente.getId();
    }

    public void setClienteId(Long clienteId) {
        this.cliente = clienteId == null ? null : new Usuario(clienteId, null, null, null, null, null);
    }

    @JsonProperty(value = "nombreCliente", access = JsonProperty.Access.READ_ONLY)
    public String getNombreCliente() {
        return cliente == null ? null : cliente.getNombreCompleto();
    }

    @JsonProperty(value = "codigoCliente", access = JsonProperty.Access.READ_ONLY)
    public String getCodigoCliente() {
        return cliente == null ? null : cliente.getCodigo();
    }

    public String getMensaje() {
        return mensaje;
    }

    public void setMensaje(String mensaje) {
        this.mensaje = mensaje;
    }

    public Double getTotal() {
        return total;
    }

    public void setTotal(Double total) {
        this.total = total;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getFechaRegistro() {
        return fechaRegistro;
    }

    public void setFechaRegistro(String fechaRegistro) {
        this.fechaRegistro = fechaRegistro;
    }

    public List<DetallePedido> getItems() {
        return items;
    }

    public void setItems(List<DetallePedido> items) {
        if (this.items == null)
            this.items = new ArrayList<>();
        this.items.clear();
        if (items != null) {
            this.items.addAll(items);
            this.items.forEach(item -> item.setPedido(this));
        }
    }

    public String getMetodoPago() {
        return metodoPago;
    }

    public void setMetodoPago(String metodoPago) {
        this.metodoPago = metodoPago;
    }

    public String getEstadoPago() {
        return estadoPago;
    }

    public void setEstadoPago(String estadoPago) {
        this.estadoPago = estadoPago;
    }

    public String getReferenciaPago() {
        return referenciaPago;
    }

    public void setReferenciaPago(String referenciaPago) {
        this.referenciaPago = referenciaPago;
    }

    public String getPinEntrega() {
        return pinEntrega;
    }

    public void setPinEntrega(String pinEntrega) {
        this.pinEntrega = pinEntrega;
    }

    public String getHorarioRecojo() {
        return horarioRecojo;
    }

    public void setHorarioRecojo(String horarioRecojo) {
        this.horarioRecojo = horarioRecojo;
    }

    public String getCremasYExtras() {
        return cremasYExtras;
    }

    public void setCremasYExtras(String cremasYExtras) {
        this.cremasYExtras = cremasYExtras;
    }

    public Double getMontoExtras() {
        return montoExtras;
    }

    public void setMontoExtras(Double montoExtras) {
        this.montoExtras = montoExtras;
    }

    public String getMotivoCancelacion() {
        return motivoCancelacion;
    }

    public void setMotivoCancelacion(String motivoCancelacion) {
        this.motivoCancelacion = motivoCancelacion;
    }

    public Integer getCalificacion() {
        return calificacion;
    }

    public void setCalificacion(Integer calificacion) {
        this.calificacion = calificacion;
    }

    public Double getDescuentoCombo() {
        return descuentoCombo;
    }

    public void setDescuentoCombo(Double descuentoCombo) {
        this.descuentoCombo = descuentoCombo;
    }

    public Double getDescuentoPuntos() {
        return descuentoPuntos;
    }

    public void setDescuentoPuntos(Double descuentoPuntos) {
        this.descuentoPuntos = descuentoPuntos;
    }

    public String getIncidenciaTipo() {
        return incidenciaTipo;
    }

    public void setIncidenciaTipo(String incidenciaTipo) {
        this.incidenciaTipo = incidenciaTipo;
    }

    public String getIncidenciaDetalle() {
        return incidenciaDetalle;
    }

    public void setIncidenciaDetalle(String incidenciaDetalle) {
        this.incidenciaDetalle = incidenciaDetalle;
    }

    public String getIncidenciaEstado() {
        return incidenciaEstado;
    }

    public void setIncidenciaEstado(String incidenciaEstado) {
        this.incidenciaEstado = incidenciaEstado;
    }

    public String getIncidenciaRespuesta() {
        return incidenciaRespuesta;
    }

    public void setIncidenciaRespuesta(String incidenciaRespuesta) {
        this.incidenciaRespuesta = incidenciaRespuesta;
    }

    public String getIncidenciaFecha() {
        return incidenciaFecha;
    }

    public void setIncidenciaFecha(String incidenciaFecha) {
        this.incidenciaFecha = incidenciaFecha;
    }

    public LocalDateTime getFechaCreacion() {
        return fechaCreacion;
    }

    public void setFechaCreacion(LocalDateTime fechaCreacion) {
        this.fechaCreacion = fechaCreacion;
    }

    public LocalDateTime getFechaPreparacion() {
        return fechaPreparacion;
    }

    public void setFechaPreparacion(LocalDateTime fechaPreparacion) {
        this.fechaPreparacion = fechaPreparacion;
    }

    public LocalDateTime getFechaListo() {
        return fechaListo;
    }

    public void setFechaListo(LocalDateTime fechaListo) {
        this.fechaListo = fechaListo;
    }

    public LocalDateTime getFechaEntrega() {
        return fechaEntrega;
    }

    public void setFechaEntrega(LocalDateTime fechaEntrega) {
        this.fechaEntrega = fechaEntrega;
    }

    public LocalDateTime getFechaCancelacion() {
        return fechaCancelacion;
    }

    public void setFechaCancelacion(LocalDateTime fechaCancelacion) {
        this.fechaCancelacion = fechaCancelacion;
    }
}
