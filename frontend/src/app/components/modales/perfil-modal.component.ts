import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-perfil-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (store.mostrarModalPassword()) {
      <div class="modal-overlay" (click)="store.mostrarModalPassword.set(false)">
        <div class="modal-dome" role="dialog" aria-modal="true" aria-label="Mi Perfil Universitario" (click)="$event.stopPropagation()">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;">
            <span class="arch-hero-tag">MI PERFIL UNIVERSITARIO · UTP</span>
            <button
              type="button"
              class="action-pill"
              (click)="store.alternarTema()"
              aria-label="Cambiar entre modo claro y modo oscuro"
            >
              <span>{{ store.temaActual() === 'dark' ? '☀ Modo Claro' : '☾ Modo Oscuro' }}</span>
            </button>
          </div>

          <div style="margin: 8px 0 12px; padding-bottom: 10px; border-bottom: 1px dashed var(--line);">
            <h3 style="margin-bottom: 2px;">{{ store.sesion()?.nombreCompleto || store.sesion()?.codigo }}</h3>
            <small class="font-mono" style="color: var(--muted);">
              Código: <strong>{{ store.sesion()?.codigo }}</strong> · Correo: {{ store.sesion()?.correo || 'Institucional' }}
            </small>
          </div>

          @if (!store.esCafeteria()) {
            <!-- Vista de Perfil Estudiante: Puntos UTP, Resumen de Ahorro, Favoritos y Preferencias -->
            <div
              class="font-mono"
              style="background: var(--bg-warm); border: 1.5px solid var(--ink); border-radius: 12px; padding: 9px 12px; margin-bottom: 10px;"
            >
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.78rem; margin-bottom: 5px;">
                <strong>★ Puntos UTP Acumulados:</strong>
                <strong style="color: var(--utp-red);">{{ store.puntosUtpDisponibles() }} / 100 pts</strong>
              </div>
              <div style="height: 6px; background: var(--line); border-radius: 99px; overflow: hidden; margin-bottom: 4px;">
                <div
                  style="height: 100%; background: var(--utp-red);"
                  [style.width.%]="store.puntosUtpDisponibles() > 100 ? 100 : store.puntosUtpDisponibles()"
                ></div>
              </div>
              <small style="color: var(--muted); font-size: 0.67rem;">
                1 sol entregado = 1 pto · Al juntar 100 pts canjeas -S/ 2.00 en tu ticket.
              </small>
            </div>

            <!-- 3 Mini-Tarjetas de Actividad y Ahorro Universitario -->
            @if (store.resumenPerfilEstudiante(); as resEst) {
              <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px;">
                <div class="font-mono" style="background: var(--surface); border: 1px solid var(--ink); border-radius: 10px; padding: 7px 8px;">
                  <small style="color: var(--muted); font-size: 0.62rem; display: block;">ÓRDENES ENTREGADAS</small>
                  <strong style="font-size: 0.95rem;">{{ resEst.entregados }}</strong>
                </div>
                <div class="font-mono" style="background: var(--green-soft); border: 1px solid var(--green-ink); border-radius: 10px; padding: 7px 8px;">
                  <small style="color: var(--green-ink); font-size: 0.62rem; display: block;">AHORRO UTP TOTAL</small>
                  <strong style="font-size: 0.95rem; color: var(--green-ink);">S/ {{ resEst.ahorroTotal | number: '1.2-2' }}</strong>
                </div>
                <div class="font-mono" style="background: var(--surface); border: 1px solid var(--ink); border-radius: 10px; padding: 7px 8px;">
                  <small style="color: var(--muted); font-size: 0.62rem; display: block;">FAVORITOS (★)</small>
                  <strong style="font-size: 0.95rem;">{{ resEst.favoritos.length }} platos</strong>
                </div>
              </div>

              @if (resEst.platoMasPedido; as topPlato) {
                <div
                  class="font-mono"
                  style="background: var(--surface); border: 1px dashed var(--ink); border-radius: 10px; padding: 7px 10px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: center; gap: 8px; font-size: 0.73rem;"
                >
                  <div>
                    <span style="color: var(--muted);">Tu plato más pedido ({{ topPlato.cantidad }}x):</span><br />
                    <strong>{{ topPlato.nombre }}</strong>
                  </div>
                  @if (topPlato.producto && topPlato.producto.disponible) {
                    <button
                      type="button"
                      class="action-pill"
                      (click)="store.agregarDesdePerfil(topPlato.producto)"
                    >
                      + Al Ticket
                    </button>
                  }
                </div>
              }

              @if (resEst.favoritos.length > 0) {
                <div style="margin-bottom: 10px;">
                  <small class="font-mono" style="color: var(--muted); font-size: 0.68rem; display: block; margin-bottom: 4px;">
                    <strong>★ MIS PLATOS FAVORITOS (1 CLIC AL TICKET):</strong>
                  </small>
                  <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    @for (fav of resEst.favoritos; track fav.id) {
                      <button
                        type="button"
                        class="action-pill"
                        (click)="store.agregarDesdePerfil(fav)"
                        title="Agregar al ticket"
                      >
                        <span>★ {{ fav.nombre }} · S/ {{ fav.precio | number: '1.2-2' }}</span>
                      </button>
                    }
                  </div>
                </div>
              }
            }

            <!-- Preferencias Rápidas de Pedido (Pago y Crema) -->
            <div
              class="font-mono"
              style="background: var(--bg-warm); border: 1px dashed var(--ink); border-radius: 10px; padding: 8px 10px; margin-bottom: 12px; font-size: 0.7rem;"
            >
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-bottom: 6px;">
                <strong>Pago predeterminado:</strong>
                <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                  @for (mp of ['YAPE', 'PLIN', 'TARJETA']; track mp) {
                    <button
                      type="button"
                      class="action-pill"
                      style="padding: 2px 7px; font-size: 0.65rem;"
                      [class.active-filter]="store.metodoPagoPreferidoPerfil() === mp"
                      (click)="store.guardarPreferenciaPagoPerfil(mp)"
                    >
                      {{ mp }}
                    </button>
                  }
                </div>
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px;">
                <strong>Crema favorita:</strong>
                <div style="display: flex; gap: 4px; flex-wrap: wrap;">
                  @for (cr of ['Mayonesa', 'Ají de la casa', 'Kétchup', 'Salsa criolla']; track cr) {
                    <button
                      type="button"
                      class="action-pill"
                      style="padding: 2px 7px; font-size: 0.65rem;"
                      [class.active-filter]="store.cremaPreferidaPerfil() === cr"
                      (click)="store.guardarPreferenciaCremaPerfil(cr)"
                    >
                      {{ cr }}
                    </button>
                  }
                </div>
              </div>
            </div>
          } @else {
            <!-- Vista de Perfil Operativo (adaptada por rol SoD) -->
            <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; margin-bottom: 10px;">
              @if (store.puedeGestionarCaja()) {
                <div class="font-mono" style="background: var(--bg-warm); border: 1.5px solid var(--ink); border-radius: 10px; padding: 8px 10px;">
                  <small style="color: var(--muted); font-size: 0.63rem; display: block;">RECAUDACIÓN DEL DÍA</small>
                  <strong style="font-size: 1rem; color: var(--green-ink);">S/ {{ store.totalRecaudadoDia() | number: '1.2-2' }}</strong>
                </div>
              }
              <div class="font-mono" style="background: var(--bg-warm); border: 1.5px solid var(--ink); border-radius: 10px; padding: 8px 10px;">
                <small style="color: var(--muted); font-size: 0.63rem; display: block;">COMANDAS EN CURSO</small>
                <strong style="font-size: 1rem;">{{ store.pedidosEnCurso().length }} activas</strong>
              </div>
              <div class="font-mono" style="background: var(--surface); border: 1px solid var(--ink); border-radius: 10px; padding: 8px 10px;">
                <small style="color: var(--muted); font-size: 0.63rem; display: block;">STOCK CRÍTICO (≤ 5)</small>
                <strong style="font-size: 0.92rem;" [style.color]="store.productosStockCriticoCount() > 0 ? 'var(--utp-red)' : 'var(--ink)'">
                  {{ store.productosStockCriticoCount() }} insumos
                </strong>
              </div>
              @if (store.puedeGestionarCaja()) {
                <div class="font-mono" style="background: var(--surface); border: 1px solid var(--ink); border-radius: 10px; padding: 8px 10px;">
                  <small style="color: var(--muted); font-size: 0.63rem; display: block;">TICKETS ITIL ABIERTOS</small>
                  <strong style="font-size: 0.92rem;" [style.color]="store.incidenciasAbiertasCount() > 0 ? 'var(--utp-red)' : 'var(--ink)'">
                    {{ store.incidenciasAbiertasCount() }} pendientes
                  </strong>
                </div>
              }
            </div>

            <div
              style="background: var(--bg-warm); border: 1px dashed var(--ink); border-radius: 10px; padding: 9px 10px; margin-bottom: 12px; display: flex; gap: 6px; flex-wrap: wrap; align-items: center; justify-content: space-between;"
            >
              <span class="font-mono" style="font-size: 0.72rem;">
                <strong>Recepción Cocina:</strong>
                <span [style.color]="store.cocinaAbierta() ? 'var(--green-ink)' : 'var(--utp-red)'">
                  {{ store.cocinaAbierta() ? '● ABIERTA' : '● EN PAUSA' }}
                </span>
              </span>
              <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                @if (store.puedeGestionarCocina()) {
                  <button type="button" class="action-pill" (click)="store.alternarEstadoCocinaAdmin()">
                    {{ store.cocinaAbierta() ? 'Pausar Cocina' : 'Reabrir Cocina' }}
                  </button>
                }
                @if (store.puedeAdministrarSistema() && store.productosStockCriticoCount() > 0) {
                  <button type="button" class="action-pill" (click)="store.reabastecerStockCriticoAdmin()">
                    Reabastecer Stock (20 u.)
                  </button>
                }
                @if (store.puedeGestionarCaja()) {
                  <button type="button" class="action-pill" (click)="store.exportarArqueoCsv()">
                    Exportar Arqueo .CSV
                  </button>
                }
              </div>
            </div>
          }

          <!-- Opciones rápidas de Perfil: Cambiar contraseña (desplegable compacto) o Cambiar de usuario -->
          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px;">
            <button
              type="button"
              class="action-pill"
              [class.active-filter]="store.expandirCambioPassword()"
              (click)="store.expandirCambioPassword.set(!store.expandirCambioPassword())"
            >
              <span>{{ store.expandirCambioPassword() ? '▾ Ocultar cambio de contraseña' : '▸ Cambiar mi contraseña' }}</span>
            </button>

            <button
              type="button"
              class="action-pill"
              (click)="store.mostrarModalPassword.set(false); store.abrirModalLogin()"
            >
              <span>Cambiar de Usuario</span>
            </button>
          </div>

          @if (store.expandirCambioPassword()) {
            <form
              (ngSubmit)="store.guardarCambioPassword()"
              style="background: var(--bg-warm); border: 1px dashed var(--ink); padding: 12px; margin-bottom: 12px;"
            >
              <div class="field-group">
                <label>Contraseña Actual</label>
                <input
                  type="password"
                  name="passActual"
                  placeholder="Ingresa tu contraseña actual"
                  [(ngModel)]="store.passActual"
                  required
                />
              </div>
              <div class="field-group" style="margin-bottom: 10px;">
                <label>Nueva Contraseña (mín. 8 caracteres)</label>
                <input
                  type="password"
                  name="passNueva"
                  placeholder="Mínimo 8 caracteres"
                  [(ngModel)]="store.passNueva"
                  required
                />
              </div>
              <button type="submit" class="btn-emitir" style="padding: 9px;" [disabled]="store.cargando()">
                GUARDAR NUEVA CONTRASEÑA
              </button>
            </form>
          }

          <div style="display: flex; justify-content: flex-end; margin-top: 6px;">
            <button type="button" class="tab-arc-btn" (click)="store.mostrarModalPassword.set(false)">
              Cerrar Perfil
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class PerfilModalComponent {
  readonly store = inject(CafeteriaStore);
}
