import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-pasarela-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (store.mostrarModalPasarela()) {
      <div class="modal-overlay" (click)="store.mostrarModalPasarela.set(false)">
        <div class="modal-dome" role="dialog" aria-modal="true" aria-label="Pasarela de pago UTP Pay" (click)="$event.stopPropagation()">
          <span class="arch-hero-tag" style="margin-bottom: 8px;">
            PASARELA SEGURA · UTP PAY ({{ store.metodoPago() }})
          </span>
          <h3 style="margin-bottom: 6px;">
            Total a Pagar: S/ {{ store.totalMontoCarrito() | number: '1.2-2' }}
          </h3>
          <p style="font-size: 0.8rem; color: var(--muted); margin-bottom: 14px;">
            Horario de recojo: <strong>{{ store.horarioRecojoFinal() }}</strong>
            @if (store.resumenCremasYExtras()) {
              <br />{{ store.resumenCremasYExtras() }}
            }
          </p>

          @if (store.metodoPago() === 'YAPE' || store.metodoPago() === 'PLIN') {
            <div
              style="background: var(--bg-warm); border: 1.5px dashed var(--ink); padding: 16px; text-align: center; margin-bottom: 14px;"
            >
              <div class="font-mono" style="font-size: 0.74rem; font-weight: 700; margin-bottom: 8px;">
                QR DINÁMICO {{ store.metodoPago() }} · CAFETERÍA UTP S.A.C.
              </div>
              @if (store.obtenerQrPasarela(); as qrPay) {
                <div
                  class="qr-mini-box qr-lg"
                  style="margin: 0 auto 10px;"
                  [style.grid-template-columns]="'repeat(' + qrPay.size + ', 1fr)'"
                  [style.grid-template-rows]="'repeat(' + qrPay.size + ', 1fr)'"
                >
                  @for (bit of qrPay.cells; track $index) {
                    <span class="qr-cell" [class.filled]="bit"></span>
                  }
                </div>
              }
              <div style="margin-top: 8px;">
                <button
                  type="button"
                  class="btn-emitir"
                  style="background: var(--green); margin-bottom: 8px;"
                  [disabled]="store.cargando()"
                  (click)="store.procesarPagoInstantaneoUtpPay()"
                >
                  <span>CONFIRMAR PAGO CON QR {{ store.metodoPago() }}</span>
                </button>
              </div>
            </div>

            <div class="field-group">
              <label>O ingresa N° de Operación manual (Validación Antifraude):</label>
              <input
                type="text"
                placeholder="Ej. 948201 (Código único de operación)"
                [(ngModel)]="store.referenciaPago"
              />
            </div>

            <div style="display: flex; gap: 10px; margin-top: 12px;">
              <button
                type="button"
                class="btn-emitir"
                [disabled]="store.cargando()"
                (click)="store.confirmarPedidoConReferenciaManual()"
              >
                EMITIR CON N° DE OPERACIÓN
              </button>
              <button type="button" class="tab-arc-btn" (click)="store.mostrarModalPasarela.set(false)">
                Cancelar
              </button>
            </div>
          } @else {
            <!-- Pago con Tarjeta Visa / Mastercard -->
            <div class="field-group">
              <label>Número de Tarjeta</label>
              <input type="text" [(ngModel)]="store.tarjetaNumero" />
            </div>
            <div class="field-group">
              <label>Titular de la Tarjeta</label>
              <input type="text" [(ngModel)]="store.tarjetaTitular" />
            </div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <div class="field-group">
                <label>Vencimiento</label>
                <input type="text" [(ngModel)]="store.tarjetaExp" />
              </div>
              <div class="field-group">
                <label>CVV</label>
                <input type="password" [(ngModel)]="store.tarjetaCvv" />
              </div>
            </div>
            <div style="display: flex; gap: 10px; margin-top: 14px;">
              <button
                type="button"
                class="btn-emitir"
                style="background: var(--green);"
                [disabled]="store.cargando()"
                (click)="store.procesarPagoInstantaneoUtpPay()"
              >
                PAGAR S/ {{ store.totalMontoCarrito() | number: '1.2-2' }} CON TARJETA
              </button>
              <button type="button" class="tab-arc-btn" (click)="store.mostrarModalPasarela.set(false)">
                Cancelar
              </button>
            </div>
          }
        </div>
      </div>
    }
  `
})
export class PasarelaModalComponent {
  readonly store = inject(CafeteriaStore);
}
