import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-boleta-modal',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (store.pedidoBoletaActiva(); as bol) {
      <div class="modal-overlay" (click)="store.pedidoBoletaActiva.set(null)">
        <div class="modal-dome" role="dialog" aria-modal="true" aria-label="Boleta de venta electrónica" (click)="$event.stopPropagation()">
          <div class="boleta-thermal">
            <div style="text-align: center; border-bottom: 1px dashed var(--ink); padding-bottom: 10px; margin-bottom: 10px;">
              <strong style="font-size: 0.9rem;">CONCESIONARIO CAFETERÍA UTP S.A.C.</strong><br />
              <span>R.U.C. 20462509236 · SEDE PIURA</span><br />
              <strong>BOLETA DE VENTA ELECTRÓNICA</strong><br />
              <span>SERIE B001 - N° 000{{ bol.id }}</span>
            </div>

            <div style="margin-bottom: 10px; line-height: 1.45;">
              <div><strong>FECHA EMISIÓN:</strong> {{ bol.fechaRegistro }}</div>
              <div><strong>CLIENTE:</strong> {{ bol.nombreCliente || 'ESTUDIANTE UTP' }}</div>
              <div><strong>CÓDIGO / DOC:</strong> {{ bol.codigoCliente || 'U2303001' }}</div>
              <div><strong>BOLETO ORDEN:</strong> #{{ bol.codigo }} (PIN: {{ bol.pinEntrega || '2026' }})</div>
              <div><strong>CANAL DE PAGO:</strong> {{ bol.metodoPago }} ({{ bol.estadoPago }})</div>
              @if (bol.referenciaPago) {
                <div><strong>REF. OPERACIÓN:</strong> {{ bol.referenciaPago }}</div>
              }
            </div>

            <div style="border-top: 1px dashed var(--ink); border-bottom: 1px dashed var(--ink); padding: 8px 0; margin-bottom: 10px;">
              @for (it of bol.items; track $index) {
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                  <span>{{ it.cantidad }}x {{ it.nombreProducto }}</span>
                  <strong>S/ {{ it.subtotal | number: '1.2-2' }}</strong>
                </div>
              }
              @if (bol.montoExtras && bol.montoExtras > 0) {
                <div style="display: flex; justify-content: space-between;">
                  <span>1x Adicionales / Extras</span>
                  <strong>S/ {{ bol.montoExtras | number: '1.2-2' }}</strong>
                </div>
              }
              @if (bol.descuentoCombo && bol.descuentoCombo > 0) {
                <div style="display: flex; justify-content: space-between; color: var(--green);">
                  <span>Descuento Combo Universitario UTP</span>
                  <strong>-S/ {{ bol.descuentoCombo | number: '1.2-2' }}</strong>
                </div>
              }
            </div>

            <div style="line-height: 1.5; margin-bottom: 12px;">
              <div style="display: flex; justify-content: space-between;">
                <span>OP. GRAVADA (S/):</span>
                <span>{{ store.calcularOpGravada(bol.total) | number: '1.2-2' }}</span>
              </div>
              <div style="display: flex; justify-content: space-between;">
                <span>I.G.V. (18%):</span>
                <span>{{ store.calcularIgv(bol.total) | number: '1.2-2' }}</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.92rem; font-weight: 700;">
                <span>IMPORTE TOTAL:</span>
                <span>S/ {{ bol.total | number: '1.2-2' }}</span>
              </div>
            </div>

            <div style="text-align: center;">
              @if (store.obtenerQrBoletaSunat(bol); as qrSunat) {
                <div
                  class="qr-mini-box qr-md"
                  style="margin: 0 auto 6px;"
                  [style.grid-template-columns]="'repeat(' + qrSunat.size + ', 1fr)'"
                  [style.grid-template-rows]="'repeat(' + qrSunat.size + ', 1fr)'"
                >
                  @for (bit of qrSunat.cells; track $index) {
                    <span class="qr-cell" [class.filled]="bit"></span>
                  }
                </div>
              }
              <small>Representación impresa de la Boleta de Venta Electrónica</small>
            </div>
          </div>

          <div style="display: flex; gap: 10px; margin-top: 14px;">
            <button type="button" class="btn-emitir" (click)="store.imprimirBoleta()">
              IMPRIMIR / GUARDAR PDF
            </button>
            <button type="button" class="tab-arc-btn" (click)="store.pedidoBoletaActiva.set(null)">
              Cerrar
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class BoletaModalComponent {
  readonly store = inject(CafeteriaStore);
}
