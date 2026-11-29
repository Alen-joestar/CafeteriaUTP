import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-barra-monitor',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div class="barra-monitor">
      <div class="barra-label">
        <span class="pulse-dot"></span>
        <svg class="icon-sm" viewBox="0 0 24 24">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
          <path d="M4 2C2.8 3.7 2 5.7 2 8" />
          <path d="M22 8c0-2.3-.8-4.3-2-6" />
        </svg>
        <span>LISTOS EN BARRA PARA RECOGER (EN VIVO):</span>
      </div>
      <div class="ready-pills" style="align-items: center;">
        @for (listo of store.pedidosListosEnBarra(); track listo.id) {
          <span class="ready-code" (click)="store.pedidoQrActiva.set(listo)" style="cursor: pointer;" title="Ver QR de recojo">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <path d="m9 11 3 3L22 4" />
            </svg>
            <span>
              {{ listo.codigo }} ({{ listo.nombreCliente || listo.codigoCliente || 'Cliente' }})
              @if (listo.pinEntrega) {
                · PIN {{ listo.pinEntrega }}
              }
            </span>
          </span>
        } @empty {
          <span class="font-mono" style="font-size: 0.74rem; color: var(--muted);">
            Ningún pedido pendiente en barra
          </span>
        }
        <button
          type="button"
          class="chip-mini"
          [class.active]="store.alertasSonorasActivas()"
          (click)="store.alertasSonorasActivas.set(!store.alertasSonorasActivas()); store.reproducirCampanaSonora('listo')"
          title="Activar/Desactivar alerta sonora de barra"
        >
          {{ store.alertasSonorasActivas() ? 'Campana ON' : 'Campana OFF' }}
        </button>
      </div>
    </div>
  `
})
export class BarraMonitorComponent {
  readonly store = inject(CafeteriaStore);
}
