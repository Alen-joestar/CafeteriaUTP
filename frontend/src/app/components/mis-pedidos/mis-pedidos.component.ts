import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-mis-pedidos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <section>
      <div
        style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 22px; flex-wrap: wrap; gap: 12px;"
      >
        <div>
          <h2 style="font-size: 1.7rem;">02 / Boletos Digitales, QR de Barra & Seguimiento</h2>
          <p style="color: var(--muted); font-size: 0.88rem;">
            Tus boletos activos aparecen en "En Curso". Las órdenes entregadas o canceladas se archivan en Historial.
          </p>
        </div>
        <div class="admin-subtabs">
          <button
            type="button"
            class="tab-arc-btn"
            [class.active]="store.subVistaMisPedidos() === 'EN_CURSO'"
            (click)="store.subVistaMisPedidos.set('EN_CURSO')"
          >
            <span>En Curso ({{ store.pedidosEnCurso().length }})</span>
          </button>
          <button
            type="button"
            class="tab-arc-btn"
            [class.active]="store.subVistaMisPedidos() === 'HISTORIAL'"
            (click)="store.subVistaMisPedidos.set('HISTORIAL')"
          >
            <span>Historial y Cancelados ({{ store.totalHistorialCount() }})</span>
          </button>
          <button type="button" class="tab-arc-btn" (click)="store.cargarPedidos(true)">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
              <path d="M3 3v5h5" />
              <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
              <path d="M16 16h5v5" />
            </svg>
            <span>Sincronizar</span>
          </button>
        </div>
      </div>

      <div style="display: flex; flex-direction: column; gap: 18px;">
        @for (ped of store.misPedidosVisibles(); track ped.id) {
          <article class="ticket-order-card">
            <div
              style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;"
            >
              <div style="display: flex; align-items: center; gap: 14px;">
                @if (store.obtenerQrBoleto(ped); as qrBol) {
                  <div
                    class="qr-mini-box"
                    style="cursor: pointer;"
                    title="Clic para ampliar y escanear QR con tu celular"
                    [style.grid-template-columns]="'repeat(' + qrBol.size + ', 1fr)'"
                    [style.grid-template-rows]="'repeat(' + qrBol.size + ', 1fr)'"
                    (click)="store.pedidoQrActiva.set(ped)"
                  >
                    @for (bit of qrBol.cells; track $index) {
                      <span class="qr-cell" [class.filled]="bit"></span>
                    }
                  </div>
                }
                <div>
                  <span class="font-mono" style="font-size: 1.1rem; font-weight: 700;">
                    BOLETO #{{ ped.codigo }}
                  </span>
                  <span
                    class="ready-code"
                    style="background: var(--ticket-gold); color: #141413; margin-left: 8px; font-size: 0.72rem;"
                  >
                    PIN BARRA: {{ ped.pinEntrega || '2026' }}
                  </span>
                  <div class="font-mono" style="font-size: 0.74rem; color: var(--muted); margin-top: 3px;">
                    {{ ped.fechaRegistro }}
                    · Recojo: <strong>{{ ped.horarioRecojo || 'INMEDIATO' }}</strong>
                    @if (ped.nombreCliente) {
                      · {{ ped.nombreCliente }} ({{ ped.codigoCliente }})
                    }
                  </div>
                </div>
              </div>

              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <span class="ready-code" style="background: #141413; color: #FFFDF9;">
                  {{ ped.metodoPago }} · {{ ped.estadoPago }}
                </span>
                <span
                  class="ready-code"
                  [style.background]="ped.estado === 'CANCELADO' ? 'var(--utp-red)' : 'var(--green)'"
                >
                  {{ ped.estado }}
                </span>
              </div>
            </div>

            @if (ped.estado !== 'CANCELADO') {
              <div class="stepper-track">
                <div
                  class="step-node"
                  [class.active]="ped.estado === 'NUEVO'"
                  [class.done]="store.esEtapaCompletada(ped.estado, 'NUEVO')"
                >
                  <svg class="icon-sm" viewBox="0 0 24 24">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                  <span>01 RECIBIDO</span>
                </div>
                <div
                  class="step-node"
                  [class.active]="ped.estado === 'EN_PREPARACION'"
                  [class.done]="store.esEtapaCompletada(ped.estado, 'EN_PREPARACION')"
                >
                  <svg class="icon-sm" viewBox="0 0 24 24">
                    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
                  </svg>
                  <span>02 EN COCINA</span>
                </div>
                <div
                  class="step-node"
                  [class.active]="ped.estado === 'LISTO'"
                  [class.done]="store.esEtapaCompletada(ped.estado, 'LISTO')"
                >
                  <svg class="icon-sm" viewBox="0 0 24 24">
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                  </svg>
                  <span>03 LISTO EN BARRA</span>
                </div>
                <div
                  class="step-node"
                  [class.done]="ped.estado === 'ENTREGADO'"
                >
                  <svg class="icon-sm" viewBox="0 0 24 24">
                    <path d="m16 16 2 2 4-4" />
                    <path d="M21 10V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l2-1.14" />
                    <path d="m7.5 4.27 9 5.15" />
                    <polyline points="3.29 7 12 12 20.71 7" />
                    <line x1="12" y1="22" x2="12" y2="12" />
                  </svg>
                  <span>04 ENTREGADO</span>
                </div>
              </div>
            } @else {
              <p class="font-mono" style="color: var(--utp-red); margin: 14px 0 8px;">
                [ ORDEN CANCELADA ]
                @if (ped.motivoCancelacion) {
                  · Motivo: {{ ped.motivoCancelacion }}
                }
              </p>
            }

            <div style="margin-bottom: 10px;">
              @for (item of ped.items; track $index) {
                <div class="receipt-row">
                  <span><strong>{{ item.cantidad }}x</strong> {{ item.nombreProducto }}</span>
                  <strong>S/ {{ item.subtotal | number: '1.2-2' }}</strong>
                </div>
              }
              @if (ped.montoExtras && ped.montoExtras > 0) {
                <div class="receipt-row" style="color: var(--utp-red);">
                  <span><strong>+ Adicionales / Extras</strong></span>
                  <strong>S/ {{ ped.montoExtras | number: '1.2-2' }}</strong>
                </div>
              }
              @if (ped.descuentoCombo && ped.descuentoCombo > 0) {
                <div class="receipt-row" style="color: var(--green);">
                  <span><strong>- Descuento Combo Universitario UTP</strong></span>
                  <strong>-S/ {{ ped.descuentoCombo | number: '1.2-2' }}</strong>
                </div>
              }
              @if (ped.descuentoPuntos && ped.descuentoPuntos > 0) {
                <div class="receipt-row" style="color: var(--green);">
                  <span><strong>- Canje 100 Puntos UTP</strong></span>
                  <strong>-S/ {{ ped.descuentoPuntos | number: '1.2-2' }}</strong>
                </div>
              }
            </div>

            @if (ped.incidenciaEstado) {
              <div
                class="font-mono"
                [style.background]="ped.incidenciaEstado === 'RESUELTA' ? 'var(--green-soft)' : 'var(--amber-soft)'"
                [style.color]="ped.incidenciaEstado === 'RESUELTA' ? 'var(--green-ink)' : 'var(--amber-ink)'"
                style="font-size: 0.73rem; padding: 8px 12px; margin-bottom: 8px; border: 1px solid currentColor;"
              >
                <strong>TICKET ITIL [{{ ped.incidenciaEstado }}] · {{ ped.incidenciaTipo }}:</strong>
                "{{ ped.incidenciaDetalle }}"
                @if (ped.incidenciaRespuesta) {
                  <br /><strong>Solución Cafetería:</strong> "{{ ped.incidenciaRespuesta }}"
                }
              </div>
            }

            @if (ped.cremasYExtras) {
              <p class="font-mono" style="font-size: 0.74rem; color: var(--ink); background: var(--bg-warm); padding: 6px 10px; margin-bottom: 6px;">
                Personalización: {{ ped.cremasYExtras }}
              </p>
            }

            @if (ped.mensaje) {
              <p class="font-mono" style="font-size: 0.75rem; color: var(--muted); margin-bottom: 10px;">
                Nota cocina: "{{ ped.mensaje }}"
              </p>
            }

            <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 8px; flex-wrap: wrap; gap: 10px;">
              <strong class="font-mono" style="font-size: 1.02rem;">
                TOTAL: S/ {{ ped.total | number: '1.2-2' }}
                @if (ped.referenciaPago) {
                  <small style="color: var(--muted); font-size: 0.72rem; margin-left: 6px;">
                    (Ref: {{ ped.referenciaPago }})
                  </small>
                }
              </strong>

              <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                @if (ped.estado === 'ENTREGADO') {
                  <div style="display: inline-flex; align-items: center; gap: 4px; margin-right: 4px;">
                    <span class="font-mono" style="font-size: 0.7rem; color: var(--muted);">Calificar:</span>
                    @for (st of [1, 2, 3, 4, 5]; track st) {
                      <button
                        type="button"
                        class="star-btn"
                        [class.active]="(ped.calificacion || 0) >= st"
                        (click)="store.calificarPedidoEntregado(ped, st)"
                      >
                        {{ st }}★
                      </button>
                    }
                  </div>
                }

                @if (ped.estado === 'ENTREGADO' || ped.estado === 'CANCELADO') {
                  <button
                    type="button"
                    class="action-pill"
                    (click)="store.repetirPedidoAnterior(ped)"
                  >
                    <span>Volver a Pedir</span>
                  </button>
                }

                <button
                  type="button"
                  class="action-pill"
                  (click)="store.abrirModalIncidencia(ped)"
                >
                  <span>{{ ped.incidenciaEstado ? 'Ver Incidencia' : 'Reportar Incidencia' }}</span>
                </button>

                <button
                  type="button"
                  class="action-pill"
                  (click)="store.pedidoQrActiva.set(ped)"
                >
                  <svg class="icon-sm" viewBox="0 0 24 24">
                    <rect width="5" height="5" x="3" y="3" rx="1" />
                    <rect width="5" height="5" x="16" y="3" rx="1" />
                    <rect width="5" height="5" x="3" y="16" rx="1" />
                    <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                    <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                  </svg>
                  <span>Mostrar QR / PIN</span>
                </button>

                @if (ped.estadoPago === 'PAGADO' && ped.estado !== 'CANCELADO') {
                  <button
                    type="button"
                    class="action-pill"
                    (click)="store.abrirBoletaElectronica(ped)"
                  >
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
                      <path d="M14 8H8" />
                      <path d="M16 12H8" />
                      <path d="M13 16H8" />
                    </svg>
                    <span>Boleta Electrónica</span>
                  </button>
                }

                @if (ped.estado === 'NUEVO') {
                  <button
                    type="button"
                    class="action-pill red"
                    (click)="store.solicitarCancelacionPedido(ped)"
                  >
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="10" />
                      <path d="m15 9-6 6" />
                      <path d="m9 9 6 6" />
                    </svg>
                    <span>Cancelar Orden</span>
                  </button>
                }
              </div>
            </div>
          </article>
        } @empty {
          <div class="empty-ticket-box">
            @if (store.subVistaMisPedidos() === 'EN_CURSO') {
              <h3 style="margin-bottom: 6px;">No tienes boletos en preparación en este momento</h3>
              <p style="color: var(--muted); font-size: 0.86rem; margin-bottom: 14px;">
                Pide tus platos en la Carta del Día o consulta tus órdenes anteriores en la pestaña "Historial y Cancelados".
              </p>
              <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                <button type="button" class="btn-add-dome" (click)="store.cambiarVista('CATALOGO')">
                  Ir a la Carta del Día
                </button>
                @if (store.totalHistorialCount() > 0) {
                  <button type="button" class="tab-arc-btn" (click)="store.subVistaMisPedidos.set('HISTORIAL')">
                    Ver Historial ({{ store.totalHistorialCount() }})
                  </button>
                }
              </div>
            } @else {
              <h3 style="margin-bottom: 6px;">Aún no tienes órdenes en el historial</h3>
              <p style="color: var(--muted); font-size: 0.86rem;">
                Aquí se archivarán tus boletos entregados y cancelados para consulta o descarga de Boleta Electrónica.
              </p>
            }
          </div>
        }

        @if (store.subVistaMisPedidos() === 'HISTORIAL' && store.historialHasMore()) {
          <div style="text-align: center; margin-top: 6px;">
            <button
              type="button"
              class="tab-arc-btn"
              [disabled]="store.cargandoMasHistorial()"
              (click)="store.cargarHistorialPaginado(false)"
            >
              <span>
                {{
                  store.cargandoMasHistorial()
                    ? 'Cargando órdenes anteriores...'
                    : 'Cargar más órdenes del historial (' + store.pedidosHistorial().length + ' de ' + store.totalHistorialCount() + ')'
                }}
              </span>
            </button>
          </div>
        }
      </div>

      <!-- Mesa de Ayuda ITIL 4 del Estudiante: Incidentes P1-P4 y Solicitudes de Servicio -->
      <div style="margin-top: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px;">
          <div>
            <h3>Mesa de Ayuda ITIL · Mis Incidentes y Solicitudes ({{ store.incidenciasItil().length }})</h3>
            <p style="color: var(--muted); font-size: 0.8rem;">
              Registra una solicitud de servicio (boleta/factura, reserva grupal, sugerencia) o reporta un incidente con prioridad automática.
            </p>
          </div>
          <button
            type="button"
            class="action-pill"
            (click)="store.mostrarFormSolicitudServicio.set(!store.mostrarFormSolicitudServicio())"
          >
            <span>{{ store.mostrarFormSolicitudServicio() ? 'Cerrar formulario' : '+ Nuevo Ticket ITIL' }}</span>
          </button>
        </div>

        @if (store.mostrarFormSolicitudServicio()) {
          <article class="ticket-order-card" style="margin-bottom: 14px;">
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 10px; margin-bottom: 10px;">
              <div>
                <label class="font-mono" style="font-size: 0.72rem; display: block; margin-bottom: 4px;">Categoría ITIL</label>
                <select class="receipt-input" style="margin-bottom: 0;" [(ngModel)]="store.formTicketCategoria">
                  <option value="SOLICITUD_SERVICIO">Solicitud de Servicio</option>
                  <option value="INCIDENTE">Incidente (Fallo del Servicio)</option>
                </select>
              </div>
              <div>
                <label class="font-mono" style="font-size: 0.72rem; display: block; margin-bottom: 4px;">Tipo</label>
                <select class="receipt-input" style="margin-bottom: 0;" [(ngModel)]="store.formTicketTipo">
                  @if (store.formTicketCategoria === 'SOLICITUD_SERVICIO') {
                    <option value="SOLICITUD_BOLETA_FACTURA">Boleta / Factura</option>
                    <option value="RESERVA_GRUPAL">Reserva Grupal / Evento</option>
                    <option value="SUGERENCIA_MENU">Sugerencia de Plato</option>
                  } @else {
                    <option value="DEMORA_EN_BARRA">Demora en Barra</option>
                    <option value="PEDIDO_INCOMPLETO">Pedido Incompleto / Cremas</option>
                    <option value="ERROR_DE_COBRO">Error de Cobro / Pago</option>
                    <option value="CALIDAD_PRODUCTO">Calidad del Producto</option>
                  }
                </select>
              </div>
              <div>
                <label class="font-mono" style="font-size: 0.72rem; display: block; margin-bottom: 4px;">Impacto</label>
                <select class="receipt-input" style="margin-bottom: 0;" [(ngModel)]="store.formTicketImpacto">
                  <option value="ALTO">Alto</option>
                  <option value="MEDIO">Medio</option>
                  <option value="BAJO">Bajo</option>
                </select>
              </div>
              <div>
                <label class="font-mono" style="font-size: 0.72rem; display: block; margin-bottom: 4px;">Urgencia</label>
                <select class="receipt-input" style="margin-bottom: 0;" [(ngModel)]="store.formTicketUrgencia">
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Media</option>
                  <option value="BAJA">Baja</option>
                </select>
              </div>
            </div>

            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <input
                type="text"
                class="receipt-input"
                style="flex: 1; min-width: 220px; margin-bottom: 0;"
                placeholder="Describe brevemente tu solicitud o incidente..."
                [(ngModel)]="store.formTicketDetalle"
              />
              <button type="button" class="action-pill green" (click)="store.enviarTicketItilEstudiante()">
                <span>Enviar Ticket</span>
              </button>
            </div>
          </article>
        }

        @if (store.incidenciasItil().length > 0) {
          <div style="display: flex; flex-direction: column; gap: 10px;">
            @for (tk of store.incidenciasItil(); track tk.id) {
              <article class="ticket-order-card">
                <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 6px;">
                  <strong class="font-mono">
                    {{ tk.codigo }} · {{ tk.tipo }}
                    @if (tk.codigoPedido) {
                      (Boleto #{{ tk.codigoPedido }})
                    }
                  </strong>
                  <div style="display: flex; gap: 6px;">
                    <span
                      class="ready-code"
                      [style.background]="tk.prioridad === 'P1' ? 'var(--utp-red)' : tk.prioridad === 'P2' ? 'var(--amber)' : 'var(--ink)'"
                      [style.color]="tk.prioridad === 'P3' || tk.prioridad === 'P4' ? 'var(--surface)' : '#ffffff'"
                    >
                      {{ tk.prioridad }} · SLA {{ tk.slaObjetivoMin }}m
                    </span>
                    <span
                      class="ready-code"
                      [style.background]="tk.estado === 'RESUELTA' || tk.estado === 'CERRADA' ? 'var(--green)' : 'var(--amber)'"
                    >
                      {{ tk.estado }}
                    </span>
                  </div>
                </div>
                <p class="font-mono" style="font-size: 0.78rem; color: var(--ink); margin-bottom: 6px;">
                  "{{ tk.detalle }}"
                </p>
                @if (tk.respuesta) {
                  <p class="font-mono" style="font-size: 0.76rem; background: var(--green-soft); color: var(--green-ink); padding: 6px 10px;">
                    <strong>Respuesta Cafetería:</strong> {{ tk.respuesta }}
                  </p>
                }
              </article>
            }
          </div>
        }
      </div>
    </section>
  `
})
export class MisPedidosComponent {
  readonly store = inject(CafeteriaStore);
}
