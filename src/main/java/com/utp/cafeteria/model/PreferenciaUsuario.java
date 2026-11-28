package com.utp.cafeteria.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "preferencias_usuario")
public class PreferenciaUsuario {

    @Id
    @Column(name = "usuario_id")
    private Long usuarioId;

    @Column(name = "favoritos_ids", length = 500)
    private String favoritosIds;

    @Column(name = "metodo_pago", length = 20)
    private String metodoPago;

    @Column(name = "crema_favorita", length = 80)
    private String cremaFavorita;

    @Column(name = "tema", length = 20)
    private String tema;

    @Column(name = "onboarding_visto")
    private Boolean onboardingVisto = false;

    public PreferenciaUsuario() {
    }

    public PreferenciaUsuario(Long usuarioId, String favoritosIds, String metodoPago, String cremaFavorita) {
        this.usuarioId = usuarioId;
        this.favoritosIds = favoritosIds;
        this.metodoPago = metodoPago;
        this.cremaFavorita = cremaFavorita;
    }

    public Long getUsuarioId() {
        return usuarioId;
    }

    public void setUsuarioId(Long usuarioId) {
        this.usuarioId = usuarioId;
    }

    public String getFavoritosIds() {
        return favoritosIds;
    }

    public void setFavoritosIds(String favoritosIds) {
        this.favoritosIds = favoritosIds;
    }

    public String getMetodoPago() {
        return metodoPago;
    }

    public void setMetodoPago(String metodoPago) {
        this.metodoPago = metodoPago;
    }

    public String getCremaFavorita() {
        return cremaFavorita;
    }

    public void setCremaFavorita(String cremaFavorita) {
        this.cremaFavorita = cremaFavorita;
    }

    public String getTema() {
        return tema;
    }

    public void setTema(String tema) {
        this.tema = tema;
    }

    public Boolean getOnboardingVisto() {
        return onboardingVisto;
    }

    public void setOnboardingVisto(Boolean onboardingVisto) {
        this.onboardingVisto = onboardingVisto;
    }
}
