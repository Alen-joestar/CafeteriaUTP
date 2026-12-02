import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-qr-modales',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <!-- ==================== MODAL VISOR DE QR Y PIN DE ENTREGA EN BARRA ==================== -->
    @if (store.pedidoQrActiva(); as pedQr) {
      <div class="modal-overlay" (click)="store.pedidoQrActiva.set(null)">
        <div class="modal-dome" style="text-align: center;" (click)="$event.stopPropagation()">
          <span class="arch-hero-tag">PASE DE RECOJO EN BARRA · UTP</span>
          <h3 style="margin: 8px 0 4px;">BOLETO #{{ pedQr.codigo }}</h3>
          <p class="font-mono" style="font-size: 0.78rem; color: var(--muted); margin-bottom: 14px;">
            Muestra este QR o dicta tu PIN de 4 dígitos en la barra de entrega
          </p>

          @if (store.obtenerQrBoleto(pedQr); as qrModal) {
            <div
              class="qr-mini-box qr-lg"
              style="margin: 0 auto 14px;"
              [style.grid-template-columns]="'repeat(' + qrModal.size + ', 1fr)'"
              [style.grid-template-rows]="'repeat(' + qrModal.size + ', 1fr)'"
            >
              @for (bit of qrModal.cells; track $index) {
                <span class="qr-cell" [class.filled]="bit"></span>
              }
            </div>
          }

          <div
            class="font-mono"
            style="background: #141413; color: var(--ticket-gold); padding: 10px 18px; font-size: 1.25rem; font-weight: 700; letter-spacing: 0.12em; margin-bottom: 14px;"
          >
            PIN: {{ pedQr.pinEntrega || '2026' }}
          </div>

          <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
            <button
              type="button"
              class="action-pill"
              (click)="store.abrirVistaVerificacionQr(pedQr)"
            >
              <span>Abrir Vista Web de Verificación</span>
            </button>
            @if (store.puedeGestionarCaja() && pedQr.estado === 'LISTO') {
              <button
                type="button"
                class="btn-emitir"
                style="background: var(--green); width: auto;"
                (click)="store.validarEntregaPorPinEnBarra(pedQr.pinEntrega || pedQr.codigo); store.pedidoQrActiva.set(null)"
              >
                CONFIRMAR ENTREGA EN BARRA
              </button>
            }
            <button type="button" class="tab-arc-btn" (click)="store.pedidoQrActiva.set(null)">
              Cerrar Pase
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ==================== MODAL VISTA WEB DE VERIFICACIÓN OFICIAL (AL ESCANEAR QR) ==================== -->
    @if (store.boletoVerificadoQr(); as verif) {
      <div class="modal-overlay" (click)="store.boletoVerificadoQr.set(null)">
        <div class="modal-dome" (click)="$event.stopPropagation()">
          <div style="text-align: center; margin-bottom: 12px;">
            <span class="ready-code" style="background: var(--green); font-size: 0.76rem; padding: 5px 14px;">
              ✓ BOLETO DIGITAL AUTÉNTICO VERIFICADO · CAFETERÍA UTP
            </span>
            <h3 style="margin-top: 10px; font-size: 1.35rem;">ORDEN #{{ verif.codigo }}</h3>
            <div class="font-mono" style="font-size: 0.76rem; color: var(--muted);">
              PIN DE BARRA: <strong>{{ verif.pinEntrega || '2026' }}</strong> · Estado:
              <strong style="color: var(--ink);">{{ verif.estado }}</strong>
            </div>
          </div>

          <div class="boleta-thermal" style="margin-bottom: 14px;">
            <div><strong>ESTUDIANTE:</strong> {{ verif.nombreCliente || 'Estudiante UTP' }} ({{ verif.codigoCliente || 'UTP' }})</div>
            <div><strong>FECHA / HORA:</strong> {{ verif.fechaRegistro }}</div>
            <div><strong>HORARIO RECOJO:</strong> {{ verif.horarioRecojo || 'INMEDIATO' }}</div>
            <div><strong>PAGO:</strong> {{ verif.metodoPago }} ({{ verif.estadoPago }})</div>
            <div style="border-top: 1px dashed var(--ink); margin: 8px 0; padding-top: 8px;">
              @for (it of verif.items; track $index) {
                <div style="display: flex; justify-content: space-between;">
                  <span>{{ it.cantidad }}x {{ it.nombreProducto }}</span>
                  <strong>S/ {{ it.subtotal | number: '1.2-2' }}</strong>
                </div>
              }
            </div>
            <div style="display: flex; justify-content: space-between; font-size: 0.9rem; font-weight: 700;">
              <span>TOTAL VERIFICADO:</span>
              <span>S/ {{ verif.total | number: '1.2-2' }}</span>
            </div>
          </div>

          <div style="display: flex; gap: 10px; justify-content: center;">
            @if (store.puedeGestionarCaja() && verif.estado === 'LISTO') {
              <button
                type="button"
                class="btn-emitir"
                style="background: var(--green);"
                (click)="store.validarEntregaPorPinEnBarra(verif.pinEntrega || verif.codigo); store.boletoVerificadoQr.set(null)"
              >
                ENTREGAR PEDIDO AHORA
              </button>
            }
            <button type="button" class="tab-arc-btn" (click)="store.boletoVerificadoQr.set(null)">
              Cerrar Verificación
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class QrModalesComponent {
  readonly store = inject(CafeteriaStore);
}
