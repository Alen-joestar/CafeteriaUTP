import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-admin-pedidos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div>
      @if (store.puedeGestionarCaja()) {
        <div class="scanner-bar">
          <div class="font-mono" style="font-size: 0.75rem; font-weight: 700; display: flex; align-items: center; gap: 8px;">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <rect width="5" height="5" x="3" y="3" rx="1" />
              <rect width="5" height="5" x="16" y="3" rx="1" />
              <rect width="5" height="5" x="3" y="16" rx="1" />
              <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
            </svg>
            <span>ENTREGA RÁPIDA EN BARRA (ESCÁNER QR / PIN):</span>
          </div>
          <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
            <input
              type="text"
              class="scanner-input"
              placeholder="Ingresa PIN (4 dígitos) o #CAF-XXXX..."
              [(ngModel)]="store.inputPinBarra"
              (keyup.enter)="store.validarEntregaPorPinEnBarra()"
            />
            <button
              type="button"
              class="action-pill green"
              (click)="store.validarEntregaPorPinEnBarra()"
            >
              <svg class="icon-sm" viewBox="0 0 24 24">
                <path d="M20 6 9 17l-5-5" />
              </svg>
              <span>Validar y Entregar</span>
            </button>
          </div>
        </div>
      }

      <div
        style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 10px;"
      >
        <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
          <h3 style="font-size: 1.15rem;">
            Tablero de Comandas ({{ store.pedidosFiltrados().length }})
          </h3>
          <input
            type="text"
            placeholder="Filtrar por alumno, código U23... o #CAF..."
            [ngModel]="store.busquedaComandaAdmin()"
            (ngModelChange)="store.busquedaComandaAdmin.set($event)"
            style="border: 1.5px solid var(--ink); border-radius: 99px; padding: 5px 14px; font-family: 'Space Mono', monospace; font-size: 0.73rem; background: var(--surface); min-width: 255px; outline: none;"
          />
        </div>
        <div style="display: flex; gap: 6px; flex-wrap: wrap;">
          <button
            type="button"
            class="action-pill"
            [class.active-filter]="store.filtroEstadoPedido() === 'EN_CURSO'"
            (click)="store.filtroEstadoPedido.set('EN_CURSO')"
          >
            En Curso ({{ store.pedidosEnCurso().length }})
          </button>
          <button
            type="button"
            class="action-pill"
            [class.active-filter]="store.filtroEstadoPedido() === 'NUEVO'"
            (click)="store.filtroEstadoPedido.set('NUEVO')"
          >
            Nuevas ({{ store.resumenEstados().nuevos }})
          </button>
          <button
            type="button"
            class="action-pill"
            [class.active-filter]="store.filtroEstadoPedido() === 'EN_PREPARACION'"
            (click)="store.filtroEstadoPedido.set('EN_PREPARACION')"
          >
            En Cocina ({{ store.resumenEstados().preparacion }})
          </button>
          <button
            type="button"
            class="action-pill"
            [class.active-filter]="store.filtroEstadoPedido() === 'LISTO'"
            (click)="store.filtroEstadoPedido.set('LISTO')"
          >
            Listas en Barra ({{ store.resumenEstados().listos }})
          </button>
          <button
            type="button"
            class="action-pill"
            [class.active-filter]="store.filtroEstadoPedido() === 'ENTREGADO'"
            (click)="store.filtroEstadoPedido.set('ENTREGADO')"
          >
            Entregadas ({{ store.resumenEstados().entregados }})
          </button>
          <button
            type="button"
            class="action-pill"
            [class.active-filter]="store.filtroEstadoPedido() === 'CANCELADO'"
            (click)="store.filtroEstadoPedido.set('CANCELADO')"
          >
            Canceladas · Auditoría ({{ store.resumenEstados().cancelados }})
          </button>
          <button
            type="button"
            class="action-pill"
            [class.active-filter]="store.filtroEstadoPedido() === 'TODOS'"
            (click)="store.filtroEstadoPedido.set('TODOS')"
          >
            Todas
          </button>
        </div>
      </div>

      <div class="comandas-grid">
        @for (ped of store.pedidosFiltrados(); track ped.id) {
          <article class="comanda-card">
            <div>
              <div
                style="display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; margin-bottom: 10px; border-bottom: 1px dashed var(--line); padding-bottom: 10px;"
              >
                <div>
                  <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                    <strong class="font-mono" style="font-size: 1.02rem;">#{{ ped.codigo }}</strong>
                    <span
                      class="ready-code"
                      style="background: var(--ticket-gold); color: #141413; font-size: 0.66rem; padding: 2px 8px;"
                    >
                      PIN: {{ ped.pinEntrega || '2026' }}
                    </span>
                    @if (ped.estadoPago === 'PAGADO' && ped.estado !== 'CANCELADO') {
                      <button
                        type="button"
                        class="chip-mini"
                        (click)="store.abrirBoletaElectronica(ped)"
                        title="Ver Boleta Electrónica SUNAT"
                      >
                        Boleta
                      </button>
                    }
                  </div>
                  <div style="font-size: 0.84rem; font-weight: 700; margin-top: 2px;">
                    {{ ped.nombreCliente || 'Cliente #' + ped.clienteId }}
                    ({{ ped.codigoCliente || 'ID: ' + ped.clienteId }})
                  </div>
                  <small class="font-mono" style="color: var(--muted); font-size: 0.7rem;">
                    {{ ped.fechaRegistro }} · Recojo: <strong>{{ ped.horarioRecojo || 'INMEDIATO' }}</strong>
                    @if (ped.referenciaPago) {
                      · Ref: {{ ped.referenciaPago }}
                    }
                  </small>
                  @if (ped.estado === 'NUEVO' || ped.estado === 'EN_PREPARACION') {
                    @if (store.calcularSlaComanda(ped); as sla) {
                      <div
                        class="font-mono"
                        [style.background]="sla.fondo"
                        [style.color]="sla.color"
                        style="font-size: 0.66rem; font-weight: 700; padding: 2px 8px; border-radius: 99px; margin-top: 4px; width: fit-content; border: 1px solid currentColor;"
                      >
                        {{ sla.etiqueta }}
                      </div>
                    }
                  }
                </div>
                <div style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px;">
                  <span
                    class="ready-code"
                    [style.background]="ped.estado === 'CANCELADO' ? 'var(--utp-red)' : 'var(--green)'"
                  >
                    {{ ped.estado }}
                  </span>
                  <span class="ready-code" style="background: var(--ink); font-size: 0.68rem;">
                    {{ ped.metodoPago }} · {{ ped.estadoPago }}
                  </span>
                </div>
              </div>

              <div style="margin-bottom: 10px;">
                @for (item of ped.items; track $index) {
                  <div class="receipt-row">
                    <span><strong>{{ item.cantidad }}x</strong> {{ item.nombreProducto }}</span>
                    <strong>S/ {{ item.subtotal | number: '1.2-2' }}</strong>
                  </div>
                }
                @if (ped.montoExtras && ped.montoExtras > 0) {
                  <div class="receipt-row" style="color: var(--utp-red);">
                    <span><strong>+ Extras pagados</strong></span>
                    <strong>S/ {{ ped.montoExtras | number: '1.2-2' }}</strong>
                  </div>
                }
              </div>

              @if (ped.cremasYExtras) {
                <div
                  class="font-mono"
                  style="font-size: 0.71rem; color: var(--ink); background: var(--bg-warm); padding: 5px 9px; margin-bottom: 6px;"
                >
                  {{ ped.cremasYExtras }}
                </div>
              }

              @if (ped.mensaje) {
                <div
                  class="font-mono"
                  style="font-size: 0.72rem; color: var(--muted); background: var(--bg-warm); padding: 6px 10px; margin-bottom: 6px;"
                >
                  Nota: "{{ ped.mensaje }}"
                </div>
              }

              @if (ped.motivoCancelacion) {
                <div
                  class="font-mono"
                  style="font-size: 0.71rem; color: var(--utp-red); background: var(--utp-red-soft); padding: 6px 10px; margin-bottom: 8px;"
                >
                  Auditoría Cancelación: {{ ped.motivoCancelacion }}
                </div>
              }

              @if (ped.calificacion) {
                <div
                  class="font-mono"
                  style="font-size: 0.71rem; color: var(--green-ink); background: var(--green-soft); padding: 4px 10px; margin-bottom: 8px;"
                >
                  Calificación del Estudiante: {{ ped.calificacion }} / 5 ★
                </div>
              }
            </div>

            <div>
              <div class="comanda-pay-row">
                <strong class="font-mono" style="font-size: 0.95rem;">
                  Total: S/ {{ ped.total | number: '1.2-2' }}
                </strong>
                @if (ped.estado === 'CANCELADO') {
                  <span
                    class="action-pill"
                    style="min-width: 138px; justify-content: center; background: var(--utp-red-soft); color: var(--utp-red); border-color: var(--utp-red); cursor: default;"
                  >
                    <span>{{ ped.estadoPago === 'RECHAZADO' ? 'Pago Rechazado' : 'Orden Anulada' }}</span>
                  </span>
                } @else if (ped.estadoPago !== 'PAGADO') {
                  @if (store.puedeGestionarCaja()) {
                    <div style="display: flex; gap: 6px;">
                      <button
                        type="button"
                        class="action-pill green"
                        (click)="store.actualizarEstadoPedido(ped, { estadoPago: 'PAGADO' })"
                      >
                        <span>Confirmar Pago</span>
                      </button>
                      <button
                        type="button"
                        class="action-pill red"
                        title="Rechazar N° de operación inválido y devolver stock"
                        (click)="store.rechazarPagoPedidoAdmin(ped)"
                      >
                        <span>Rechazar Pago</span>
                      </button>
                    </div>
                  } @else {
                    <span class="action-pill amber" style="cursor: default;">Pendiente en Caja</span>
                  }
                } @else {
                  <span
                    class="action-pill"
                    style="min-width: 138px; justify-content: center; background: var(--green-soft); color: var(--green-ink); border-color: var(--green); cursor: default;"
                  >
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <path d="m9 11 3 3L22 4" />
                    </svg>
                    <span>Pago Verificado</span>
                  </span>
                }
              </div>

              <div class="comanda-actions-grid">
                @if (store.puedeGestionarCocina()) {
                  <button
                    type="button"
                    class="action-pill"
                    [disabled]="ped.estado !== 'NUEVO' || ped.estadoPago !== 'PAGADO'"
                    title="Requiere pago verificado para pasar a Cocina"
                    (click)="store.actualizarEstadoPedido(ped, { estado: 'EN_PREPARACION' })"
                  >
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                    </svg>
                    <span>Cocina</span>
                  </button>

                  <button
                    type="button"
                    class="action-pill amber"
                    [disabled]="ped.estado !== 'EN_PREPARACION'"
                    title="Solo disponible cuando el pedido está en Cocina"
                    (click)="store.actualizarEstadoPedido(ped, { estado: 'LISTO' })"
                  >
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                    </svg>
                    <span>Listo</span>
                  </button>
                }

                @if (store.puedeGestionarCaja()) {
                  <button
                    type="button"
                    class="action-pill green"
                    [disabled]="ped.estado !== 'LISTO'"
                    title="Solo se puede entregar cuando el pedido está LISTO en barra"
                    (click)="store.actualizarEstadoPedido(ped, { estado: 'ENTREGADO', estadoPago: 'PAGADO' })"
                  >
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    <span>Entregar</span>
                  </button>

                  <button
                    type="button"
                    class="action-pill red"
                    style="padding: 6px 10px;"
                    title="Cancelar orden"
                    [disabled]="ped.estado === 'ENTREGADO' || ped.estado === 'CANCELADO'"
                    (click)="store.solicitarCancelacionPedido(ped)"
                  >
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </button>
                }
              </div>
            </div>
          </article>
        } @empty {
          <div class="empty-ticket-box">
            <h3>No hay comandas registradas en este estado</h3>
          </div>
        }
      </div>
    </div>
  `
})
export class AdminPedidosComponent {
  readonly store = inject(CafeteriaStore);
}
