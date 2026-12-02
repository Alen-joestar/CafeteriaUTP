import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-admin-auditoria',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div>
      <div
        style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 14px;"
      >
        <div>
          <h3>Registro de Auditoría y Cambios (Change Enablement · ITIL 4)</h3>
          <p style="color: var(--muted); font-size: 0.82rem;">
            Trazabilidad automática de cambios en precios, stock, cocina, pagos, usuarios e incidencias.
          </p>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <select
            class="receipt-input"
            style="width: auto; margin-bottom: 0;"
            [ngModel]="store.auditoriaEntidadFiltro()"
            (ngModelChange)="store.auditoriaEntidadFiltro.set($event); store.cargarAuditoria(true)"
          >
            <option value="TODOS">Todas las entidades</option>
            <option value="PRODUCTO">PRODUCTO</option>
            <option value="PEDIDO">PEDIDO</option>
            <option value="COCINA">COCINA</option>
            <option value="USUARIO">USUARIO</option>
            <option value="INCIDENCIA">INCIDENCIA</option>
            <option value="PROBLEMA_KEDB">PROBLEMA_KEDB</option>
          </select>

          <button type="button" class="action-pill" (click)="store.cargarAuditoria(true)">
            <span>Refrescar</span>
          </button>

          <button type="button" class="action-pill green" (click)="store.exportarAuditoriaCsv()">
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      <article class="ticket-order-card" style="overflow-x: auto;">
        <table class="data-table" style="width: 100%; border-collapse: collapse;">
          <thead>
            <tr style="border-bottom: 1.5px solid var(--border); text-align: left;">
              <th style="padding: 8px;">Fecha</th>
              <th style="padding: 8px;">Usuario</th>
              <th style="padding: 8px;">Entidad</th>
              <th style="padding: 8px;">Acción</th>
              <th style="padding: 8px;">Detalle</th>
            </tr>
          </thead>
          <tbody class="font-mono" style="font-size: 0.78rem;">
            @for (ev of store.auditoriaEventos(); track ev.id) {
              <tr style="border-bottom: 1px solid var(--border-soft);">
                <td style="padding: 8px; white-space: nowrap;">{{ ev.fecha | date: 'yyyy-MM-dd HH:mm:ss' }}</td>
                <td style="padding: 8px; font-weight: 700;">{{ ev.usuarioCodigo }}</td>
                <td style="padding: 8px;">{{ ev.entidad }}@if (ev.entidadId) { #{{ ev.entidadId }} }</td>
                <td style="padding: 8px;">{{ ev.accion }}</td>
                <td style="padding: 8px;">{{ ev.detalle }}</td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" style="padding: 16px; text-align: center; color: var(--muted);">
                  No hay eventos de auditoría registrados para este filtro.
                </td>
              </tr>
            }
          </tbody>
        </table>

        @if (store.auditoriaHasMore()) {
          <div style="text-align: center; margin-top: 12px;">
            <button
              type="button"
              class="action-pill"
              [disabled]="store.cargandoAuditoria()"
              (click)="store.cargarAuditoria(false)"
            >
              <span>Cargar más registros</span>
            </button>
          </div>
        }
      </article>
    </div>
  `
})
export class AdminAuditoriaComponent {
  readonly store = inject(CafeteriaStore);
}
