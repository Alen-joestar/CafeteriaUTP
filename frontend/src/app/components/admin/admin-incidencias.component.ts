import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-admin-incidencias',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
        <h3>Mesa de Ayuda ITIL · Gestión de Incidencias y Reclamos ({{ store.pedidosConIncidencia().length }})</h3>
      </div>

      <div style="display: flex; flex-direction: column; gap: 14px;">
        @for (inc of store.pedidosConIncidencia(); track inc.id) {
          <article class="ticket-order-card">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 8px;">
              <div>
                <strong class="font-mono">TICKET ITIL #INC-{{ inc.id }} · BOLETO #{{ inc.codigo }}</strong>
                <span class="font-mono" style="font-size: 0.74rem; color: var(--muted); margin-left: 8px;">
                  {{ inc.incidenciaFecha || inc.fechaRegistro }} · {{ inc.nombreCliente }} ({{ inc.codigoCliente }})
                </span>
              </div>
              <span
                class="ready-code"
                [style.background]="inc.incidenciaEstado === 'RESUELTA' ? 'var(--green)' : 'var(--amber)'"
              >
                {{ inc.incidenciaTipo }} · {{ inc.incidenciaEstado }}
              </span>
            </div>

            <p class="font-mono" style="font-size: 0.78rem; background: var(--bg-warm); color: var(--ink); padding: 8px 12px; margin-bottom: 10px;">
              <strong>Reporte del Estudiante:</strong> "{{ inc.incidenciaDetalle }}"
            </p>

            @if (inc.incidenciaRespuesta) {
              <p class="font-mono" style="font-size: 0.76rem; background: var(--green-soft); color: var(--green-ink); padding: 8px 12px; margin-bottom: 8px;">
                <strong>Acción Correctiva Registrada:</strong> "{{ inc.incidenciaRespuesta }}"
              </p>
            }

            @if (inc.incidenciaEstado !== 'RESUELTA') {
              <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                <input
                  type="text"
                  class="receipt-input"
                  style="flex: 1; margin-bottom: 0;"
                  placeholder="Escribe la solución aplicada (ej. Se entregó crema adicional / Se priorizó orden en barra)..."
                  [(ngModel)]="store.respuestasIncidenciaAdmin[inc.id]"
                />
                <button
                  type="button"
                  class="action-pill green"
                  (click)="store.resolverIncidenciaAdmin(inc)"
                >
                  <span>Marcar Incidencia RESUELTA</span>
                </button>
              </div>
            }
          </article>
        } @empty {
          <div class="empty-ticket-box">
            <h3>No hay tickets de incidencia ITIL registrados</h3>
            <p style="color: var(--muted); font-size: 0.85rem;">
              Cuando un estudiante reporte un incidente sobre su pedido, aparecerá aquí para su resolución y control de SLA.
            </p>
          </div>
        }
      </div>
    </div>
  `
})
export class AdminIncidenciasComponent {
  readonly store = inject(CafeteriaStore);
}
