import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-ticket-dock',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  host: {
    class: 'ticket-dock',
    '[class.abierto]': 'store.mostrarCarrito()'
  },
  template: `
    <div class="paper-receipt">
      <button
        type="button"
        class="mobile-drawer-close"
        (click)="store.mostrarCarrito.set(false)"
        aria-label="Cerrar panel de ticket"
      >
        <span>▾ Ocultar Ticket</span>
      </button>
      @if (store.esCafeteria()) {
        <div class="receipt-head">
          <h3>
            <svg class="icon-md" viewBox="0 0 24 24">
              <rect width="7" height="9" x="3" y="3" rx="1" />
              <rect width="7" height="5" x="14" y="3" rx="1" />
              <rect width="7" height="9" x="14" y="12" rx="1" />
              <rect width="7" height="5" x="3" y="16" rx="1" />
            </svg>
            <span>
              {{
                store.esCocina()
                  ? 'MODO KDS COCINA'
                  : store.esRecepcionista()
                    ? 'MODO CAJA & BARRA'
                    : 'MODO CAJA & COCINA'
              }}
            </span>
          </h3>
          <small>PANEL OPERATIVO · ROL {{ store.sesion()?.rol || 'CAFETERÍA' }}</small>
        </div>

        <div class="receipt-items">
          <div
            style="background: var(--bg-warm); border: 1.5px dashed var(--ink); padding: 14px; margin-bottom: 12px; font-family: 'Space Mono', monospace; font-size: 0.74rem; line-height: 1.45;"
          >
            <strong>CUENTA OPERATIVA ACTIVA ({{ store.sesion()?.rol }})</strong><br />
            La emisión de tickets de compra está habilitada únicamente para cuentas de <strong>ESTUDIANTE</strong>.
          </div>

          <div class="receipt-row">
            <span>Comandas Nuevas:</span>
            <strong>{{ store.resumenEstados().nuevos }}</strong>
          </div>
          <div class="receipt-row">
            <span>En Preparación (Cocina):</span>
            <strong>{{ store.resumenEstados().preparacion }}</strong>
          </div>
          <div class="receipt-row">
            <span>Listas en Barra:</span>
            <strong style="color: var(--green);">{{ store.resumenEstados().listos }}</strong>
          </div>
          <div class="receipt-row">
            <span>Entregadas Total:</span>
            <strong>{{ store.resumenEstados().entregados }}</strong>
          </div>
          <div class="receipt-row">
            <span>Canceladas (Auditoría):</span>
            <strong style="color: var(--utp-red);">{{ store.resumenEstados().cancelados }}</strong>
          </div>
        </div>

        <div class="receipt-pay-box">
          @if (store.puedeGestionarCaja()) {
            <div
              style="display: flex; justify-content: space-between; align-items: baseline; margin: 8px 0;"
              class="font-mono"
            >
              <span style="font-size: 0.78rem; font-weight: 700;">RECAUDACIÓN DÍA:</span>
              <strong style="font-size: 1.2rem; color: var(--green);">
                S/ {{ store.totalRecaudadoDia() | number: '1.2-2' }}
              </strong>
            </div>
          }

          <button
            type="button"
            class="btn-emitir"
            (click)="store.cambiarVista('ADMIN')"
          >
            <span>IR AL TABLERO DE COMANDAS</span>
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>
          <div class="barcode"></div>
        </div>
      } @else {
        <div class="receipt-head">
          <h3>
            <svg class="icon-md" viewBox="0 0 24 24">
              <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
              <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
              <path d="M12 17.5v-11" />
            </svg>
            <span>TICKET DE ORDEN</span>
          </h3>
          <small>SEDE PIURA · CAJA RÁPIDA</small>

          @if (store.estaAutenticado() && !store.esCafeteria()) {
            <div
              class="font-mono"
              style="background: var(--bg-warm); border: 1.5px solid var(--ink); border-radius: 10px; padding: 6px 10px; margin-top: 8px; text-align: left;"
            >
              <div style="display: flex; justify-content: space-between; align-items: center; font-size: 0.68rem;">
                <strong>★ PUNTOS UTP:</strong>
                <strong style="color: var(--utp-red);">{{ store.puntosUtpDisponibles() }} / 100 pts</strong>
              </div>
              <div style="height: 5px; background: var(--line); border-radius: 99px; overflow: hidden; margin-top: 4px;">
                <div
                  style="height: 100%; background: var(--utp-red); transition: width 0.25s ease;"
                  [style.width.%]="store.puntosUtpDisponibles() > 100 ? 100 : store.puntosUtpDisponibles()"
                ></div>
              </div>
              <div style="font-size: 0.64rem; color: var(--muted); margin-top: 4px; text-align: right;">
                100 pts = -S/ 2.00
              </div>
            </div>
          }
        </div>

        <div class="receipt-items">
          @for (item of store.carrito(); track item.producto.id) {
            <div class="receipt-row">
              <div style="flex: 1;">
                <strong>{{ item.producto.nombre }}</strong><br />
                <small style="color: var(--muted);">
                  S/ {{ item.producto.precio | number: '1.2-2' }} c/u · [{{ item.producto.categoria }}]
                </small>
              </div>
              <div class="qty-stepper">
                <button
                  type="button"
                  class="qty-btn"
                  [attr.aria-label]="'Disminuir cantidad de ' + item.producto.nombre"
                  (click)="store.cambiarCantidadCarrito(item.producto.id, -1)"
                >
                  -
                </button>
                <strong>{{ item.cantidad }}</strong>
                <button
                  type="button"
                  class="qty-btn"
                  [attr.aria-label]="'Aumentar cantidad de ' + item.producto.nombre"
                  (click)="store.cambiarCantidadCarrito(item.producto.id, 1)"
                >
                  +
                </button>
              </div>
              <strong style="min-width: 62px; text-align: right;">
                S/ {{ item.producto.precio * item.cantidad | number: '1.2-2' }}
              </strong>
            </div>
          } @empty {
            <div
              style="text-align: center; padding: 28px 10px; color: var(--muted); font-family: 'Space Mono', monospace; font-size: 0.76rem;"
            >
              [ TICKET VACÍO ]<br />Selecciona platos de la carta
            </div>
          }

          @if (store.carrito().length > 0) {
            <div style="margin-top: 10px; padding-top: 8px; border-top: 1px dashed var(--line);">
              <div class="font-mono" style="font-size: 0.68rem; font-weight: 700; margin-bottom: 4px;">
                {{ store.etiquetaCremasCarrito() }}
              </div>
              <div class="chip-group">
                @for (c of store.cremasDisponibles(); track c) {
                  <button
                    type="button"
                    class="chip-mini"
                    [class.active]="store.cremasSeleccionadas().includes(c)"
                    (click)="store.toggleCrema(c)"
                  >
                    {{ c }}
                  </button>
                }
              </div>

              <div class="font-mono" style="font-size: 0.68rem; font-weight: 700; margin-bottom: 4px;">
                ADICIONALES DISPONIBLES PARA TU PEDIDO:
              </div>
              <div class="chip-group">
                @for (ex of store.extrasDisponibles(); track ex.id) {
                  <button
                    type="button"
                    class="chip-mini"
                    [class.active]="store.extrasSeleccionados().includes(ex.id)"
                    (click)="store.toggleExtra(ex.id)"
                  >
                    {{ ex.nombre }} (S/ {{ ex.precio | number: '1.2-2' }})
                  </button>
                }
              </div>

              @if (store.sugerenciaComboCarrito()) {
                <div
                  class="font-mono"
                  [class.combo-unlocked]="store.descuentoComboCarrito() > 0"
                  [style.background]="store.descuentoComboCarrito() > 0 ? 'var(--green-soft)' : 'var(--amber-soft)'"
                  [style.color]="store.descuentoComboCarrito() > 0 ? 'var(--green-ink)' : 'var(--amber-ink)'"
                  style="font-size: 0.68rem; font-weight: 700; padding: 6px 8px; margin-top: 6px; border: 1px dashed currentColor;"
                >
                  @if (store.descuentoComboCarrito() > 0) {
                    <span>¡Buena elección! </span>
                  }
                  {{ store.sugerenciaComboCarrito() }}
                </div>
              }

              @if (store.estaAutenticado() && !store.esCafeteria() && store.puntosUtpDisponibles() >= 100) {
                <div style="margin-top: 8px; display: flex; justify-content: space-between; align-items: center;">
                  <span class="font-mono" style="font-size: 0.68rem; font-weight: 700;">RECOMPENSA DISPONIBLE:</span>
                  <button
                    type="button"
                    class="chip-mini"
                    [class.active]="store.canjearPuntosUtp()"
                    (click)="store.canjearPuntosUtp.set(!store.canjearPuntosUtp())"
                  >
                    {{ store.canjearPuntosUtp() ? '✓ Canje 100 pts (-S/ 2.00)' : 'Usar 100 pts (-S/ 2.00)' }}
                  </button>
                </div>
              }
            </div>
          }
        </div>

        <div class="receipt-pay-box">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px;">
            <span class="font-mono" style="font-size: 0.7rem; font-weight: 700;">HORARIO DE RECOJO:</span>
            <button
              type="button"
              class="btn-link-clear"
              (click)="store.vaciarCarrito()"
            >
              [Vaciar]
            </button>
          </div>

          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 6px; margin-bottom: 6px;">
            <button
              type="button"
              class="pay-option"
              [class.active]="store.modoHorarioRecojo() === 'INMEDIATO'"
              (click)="store.modoHorarioRecojo.set('INMEDIATO')"
            >
              INMEDIATO (~{{ store.tiempoEstimadoMinutos() }}m)
            </button>
            <button
              type="button"
              class="pay-option"
              [class.active]="store.modoHorarioRecojo() === 'PROGRAMADO'"
              (click)="store.modoHorarioRecojo.set('PROGRAMADO')"
            >
              ELEGIR HORA LIBRE
            </button>
          </div>

          @if (store.modoHorarioRecojo() === 'PROGRAMADO') {
            <div style="background: var(--bg-warm); border: 1px dashed var(--ink); padding: 8px; margin-bottom: 6px;">
              <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
                <span class="font-mono" style="font-size: 0.68rem; font-weight: 700;">Hora exacta (07:00 - 22:00):</span>
                <input
                  type="time"
                  min="07:00"
                  max="22:00"
                  [(ngModel)]="store.horaRecojoPersonalizada"
                  style="border: 1.5px solid var(--ink); padding: 3px 8px; font-family: 'Space Mono', monospace; font-size: 0.75rem; font-weight: 700; background: var(--surface); color: var(--ink);"
                />
              </div>
              <div class="chip-group" style="margin-bottom: 0;">
                @for (hs of store.horasSugeridasUtp; track hs) {
                  <button
                    type="button"
                    class="chip-mini"
                    [class.active]="store.horaRecojoPersonalizada === hs"
                    (click)="store.horaRecojoPersonalizada = hs"
                  >
                    {{ hs }}
                  </button>
                }
              </div>
            </div>
          }

          <div class="pay-selector">
            @for (m of ['YAPE', 'PLIN', 'TARJETA']; track m) {
              <button
                type="button"
                class="pay-option"
                [class.active]="store.metodoPago() === m"
                (click)="store.metodoPago.set(m)"
              >
                {{ m }}
              </button>
            }
          </div>

          <input
            type="text"
            class="receipt-input"
            placeholder="Nota cocina: ej. poca sal, para llevar..."
            [(ngModel)]="store.mensajePedido"
          />

          @if (store.descuentoComboCarrito() > 0) {
            <div
              style="display: flex; justify-content: space-between; align-items: baseline; margin-top: 4px; color: var(--green);"
              class="font-mono"
            >
              <span style="font-size: 0.72rem; font-weight: 700;">DESCUENTO COMBO UTP:</span>
              <strong style="font-size: 0.85rem;">
                -S/ {{ store.descuentoComboCarrito() | number: '1.2-2' }}
              </strong>
            </div>
          }

          @if (store.descuentoPuntosCarrito() > 0) {
            <div
              style="display: flex; justify-content: space-between; align-items: baseline; margin-top: 2px; color: var(--green);"
              class="font-mono"
            >
              <span style="font-size: 0.72rem; font-weight: 700;">CANJE 100 PUNTOS UTP:</span>
              <strong style="font-size: 0.85rem;">
                -S/ {{ store.descuentoPuntosCarrito() | number: '1.2-2' }}
              </strong>
            </div>
          }

          <div
            style="display: flex; justify-content: space-between; align-items: baseline; margin: 8px 0;"
            class="font-mono"
          >
            <span style="font-size: 0.82rem; font-weight: 700;">TOTAL TICKET:</span>
            <strong style="font-size: 1.25rem; color: var(--utp-red);">
              S/ {{ store.totalMontoCarrito() | number: '1.2-2' }}
            </strong>
          </div>

          <button
            type="button"
            class="btn-emitir"
            [disabled]="store.cargando()"
            (click)="store.abrirPasarelaOPedir()"
          >
            @if (store.cargando()) {
              <span>Preparando tu pase...</span>
            } @else {
              <span class="btn-swap-text">
                <span class="swap-default">PAGAR CON UTP PAY</span>
                <span class="swap-hover" aria-hidden="true">
                  {{ store.primerNombreUsuario() ? '¡A disfrutar, ' + store.primerNombreUsuario() + '!' : '¡Vamos por tu pedido!' }}
                </span>
              </span>
            }
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M5 12h14" />
              <path d="m12 5 7 7-7 7" />
            </svg>
          </button>
          <div class="barcode"></div>
        </div>
      }
    </div>
  `
})
export class TicketDockComponent {
  readonly store = inject(CafeteriaStore);
}
