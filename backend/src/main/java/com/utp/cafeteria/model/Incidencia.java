package com.utp.cafeteria.model;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "incidencias")
public class Incidencia {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 30)
    private String codigo;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "pedido_id")
    private Pedido pedido;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reportante_id", nullable = false)
    private Usuario reportante;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "problema_id")
    private ProblemaConocido problema;

    @Column(nullable = false, length = 30)
    private String categoriaTicket; // INCIDENTE | SOLICITUD_SERVICIO

    @Column(nullable = false, length = 60)
    private String tipo;

    @Column(nullable = false, length = 500)
    private String detalle;

    @Column(nullable = false, length = 20)
    private String impacto; // ALTO | MEDIO | BAJO

    @Column(nullable = false, length = 20)
    private String urgencia; // ALTA | MEDIA | BAJA

    @Column(nullable = false, length = 10)
    private String prioridad; // P1 | P2 | P3 | P4

    @Column(nullable = false, length = 30)
    private String estado; // ABIERTA | EN_INVESTIGACION | ESCALADA | RESUELTA | CERRADA

    @Column(length = 500)
    private String respuesta;

    @Column(nullable = false)
    private Integer slaObjetivoMin;

    @Column(nullable = false)
    private LocalDateTime fechaCreacion;

    @Column
    private LocalDateTime fechaResolucion;

    @Column
    private Integer mttrMinutos;

    @Column
    private Boolean slaCumplido;

    public Incidencia() {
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
    public Pedido getPedido() {
        return pedido;
    }

    public void setPedido(Pedido pedido) {
        this.pedido = pedido;
    }

    @JsonProperty("pedidoId")
    public Long getPedidoId() {
        return pedido == null ? null : pedido.getId();
    }

    @JsonProperty("codigoPedido")
    public String getCodigoPedido() {
        return pedido == null ? null : pedido.getCodigo();
    }

    @JsonIgnore
    public Usuario getReportante() {
        return reportante;
    }

    public void setReportante(Usuario reportante) {
        this.reportante = reportante;
    }

    @JsonProperty("reportanteId")
    public Long getReportanteId() {
        return reportante == null ? null : reportante.getId();
    }

    @JsonProperty("nombreReportante")
    public String getNombreReportante() {
        return reportante == null ? null : reportante.getNombreCompleto();
    }

    @JsonProperty("codigoReportante")
    public String getCodigoReportante() {
        return reportante == null ? null : reportante.getCodigo();
    }

    @JsonIgnore
    public ProblemaConocido getProblema() {
        return problema;
    }

    public void setProblema(ProblemaConocido problema) {
        this.problema = problema;
    }

    @JsonProperty("problemaId")
    public Long getProblemaId() {
        return problema == null ? null : problema.getId();
    }

    @JsonProperty("codigoProblema")
    public String getCodigoProblema() {
        return problema == null ? null : problema.getCodigo();
    }

    @JsonProperty("workaroundSugerido")
    public String getWorkaroundSugerido() {
        return problema == null ? null : problema.getWorkaround();
    }

    public String getCategoriaTicket() {
        return categoriaTicket;
    }

    public void setCategoriaTicket(String categoriaTicket) {
        this.categoriaTicket = categoriaTicket;
    }

    public String getTipo() {
        return tipo;
    }

    public void setTipo(String tipo) {
        this.tipo = tipo;
    }

    public String getDetalle() {
        return detalle;
    }

    public void setDetalle(String detalle) {
        this.detalle = detalle;
    }

    public String getImpacto() {
        return impacto;
    }

    public void setImpacto(String impacto) {
        this.impacto = impacto;
    }

    public String getUrgencia() {
        return urgencia;
    }

    public void setUrgencia(String urgencia) {
        this.urgencia = urgencia;
    }

    public String getPrioridad() {
        return prioridad;
    }

    public void setPrioridad(String prioridad) {
        this.prioridad = prioridad;
    }

    public String getEstado() {
        return estado;
    }

    public void setEstado(String estado) {
        this.estado = estado;
    }

    public String getRespuesta() {
        return respuesta;
    }

    public void setRespuesta(String respuesta) {
        this.respuesta = respuesta;
    }

    public Integer getSlaObjetivoMin() {
        return slaObjetivoMin;
    }

    public void setSlaObjetivoMin(Integer slaObjetivoMin) {
        this.slaObjetivoMin = slaObjetivoMin;
    }

    public LocalDateTime getFechaCreacion() {
        return fechaCreacion;
    }

    public void setFechaCreacion(LocalDateTime fechaCreacion) {
        this.fechaCreacion = fechaCreacion;
    }

    public LocalDateTime getFechaResolucion() {
        return fechaResolucion;
    }

    public void setFechaResolucion(LocalDateTime fechaResolucion) {
        this.fechaResolucion = fechaResolucion;
    }

    public Integer getMttrMinutos() {
        return mttrMinutos;
    }

    public void setMttrMinutos(Integer mttrMinutos) {
        this.mttrMinutos = mttrMinutos;
    }

    public Boolean getSlaCumplido() {
        return slaCumplido;
    }

    public void setSlaCumplido(Boolean slaCumplido) {
        this.slaCumplido = slaCumplido;
    }
}
