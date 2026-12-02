import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-admin-itil-slm',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div>
      <div
        style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 16px;"
      >
        <div>
          <h3>Gestión de Niveles de Servicio (SLM · ITIL 4)</h3>
          <p style="color: var(--muted); font-size: 0.82rem;">
            Indicadores reales calculados desde timestamps de cocina, entregas, pausas y Mesa de Ayuda.
          </p>
        </div>

        <div style="display: flex; gap: 8px; align-items: center; flex-wrap: wrap;">
          <label class="font-mono" style="font-size: 0.74rem;">
            Desde:
            <input type="date" class="kpi-date-input" [(ngModel)]="store.fechaDesdeSlm" />
          </label>
          <label class="font-mono" style="font-size: 0.74rem;">
            Hasta:
            <input type="date" class="kpi-date-input" [(ngModel)]="store.fechaHastaSlm" />
          </label>
          <button type="button" class="action-pill" (click)="store.cargarMetricasSlm()">
            <span>Actualizar KPIs</span>
          </button>
        </div>
      </div>

      @if (store.cargandoSlm()) {
        <div class="empty-ticket-box">
          <p class="font-mono">Calculando indicadores SLM...</p>
        </div>
      } @else if (store.metricasSlm(); as m) {
        <div class="admin-kpi-row" style="margin-bottom: 16px;">
          <div class="kpi-arch" [class.highlight]="m.slaPreparacionPct < 90">
            <span class="kpi-label">SLA Preparación (≤ {{ m.metaSlaPreparacionMin }}m)</span>
            <strong>{{ m.slaPreparacionPct | number: '1.1-1' }}%</strong>
            <span class="font-mono" style="font-size: 0.72rem; color: var(--muted);">
              Meta ≥ 90% · {{ m.pedidosMedidosSla }} pedidos medidos
            </span>
          </div>

          <div class="kpi-arch">
            <span class="kpi-label">Tiempo Prom. Cocina / Lead Time</span>
            <strong>{{ m.tiempoPromedioCocinaMin | number: '1.1-1' }}m / {{ m.leadTimePromedioMin | number: '1.1-1' }}m</strong>
            <span class="font-mono" style="font-size: 0.72rem; color: var(--muted);">
              Entregados: {{ m.pedidosEntregados }} de {{ m.totalPedidos }}
            </span>
          </div>

          <div class="kpi-arch">
            <span class="kpi-label">MTTR Incidentes / SLA</span>
            <strong>{{ m.mttrPromedioMin | number: '1.1-1' }}m · {{ m.slaIncidentesPct | number: '1.1-1' }}%</strong>
            <span class="font-mono" style="font-size: 0.72rem; color: var(--muted);">
              Resueltos: {{ m.ticketsResueltos }} · Abiertos: {{ m.ticketsAbiertos }}
            </span>
          </div>

          <div class="kpi-arch">
            <span class="kpi-label">Disponibilidad / CSAT</span>
            <strong>{{ m.disponibilidadServicioPct | number: '1.1-1' }}% · {{ m.csatPromedio | number: '1.1-1' }}★</strong>
            <span class="font-mono" style="font-size: 0.72rem; color: var(--muted);">
              Cancelación: {{ m.tasaCancelacionPct | number: '1.1-1' }}% ({{ m.pedidosCancelados }})
            </span>
          </div>
        </div>

        <article class="ticket-order-card">
          <h4 style="margin-bottom: 10px;">Cumplimiento de SLA por Prioridad (Matriz Impacto × Urgencia)</h4>
          <div style="overflow-x: auto;">
            <table class="data-table" style="width: 100%; border-collapse: collapse;">
              <thead>
                <tr style="border-bottom: 1.5px solid var(--border); text-align: left;">
                  <th style="padding: 8px;">Prioridad</th>
                  <th style="padding: 8px;">Objetivo SLA</th>
                  <th style="padding: 8px;">Total Tickets</th>
                  <th style="padding: 8px;">Resueltos</th>
                  <th style="padding: 8px;">Cumplen SLA</th>
                </tr>
              </thead>
              <tbody class="font-mono" style="font-size: 0.8rem;">
                @for (pr of ['P1', 'P2', 'P3', 'P4']; track pr) {
                  <tr style="border-bottom: 1px solid var(--border-soft);">
                    <td style="padding: 8px;">
                      <span
                        class="ready-code"
                        [style.background]="
                          pr === 'P1'
                            ? 'var(--utp-red)'
                            : pr === 'P2'
                              ? 'var(--amber)'
                              : pr === 'P3'
                                ? 'var(--ink)'
                                : 'var(--green)'
                        "
                        [style.color]="pr === 'P3' ? 'var(--surface)' : '#ffffff'"
                      >
                        {{ pr }}
                      </span>
                    </td>
                    <td style="padding: 8px;">
                      {{ pr === 'P1' ? '10 min' : pr === 'P2' ? '20 min' : pr === 'P3' ? '60 min' : '240 min' }}
                    </td>
                    <td style="padding: 8px;">{{ m.ticketsPorPrioridad[pr]?.total || 0 }}</td>
                    <td style="padding: 8px;">{{ m.ticketsPorPrioridad[pr]?.resueltos || 0 }}</td>
                    <td style="padding: 8px;">{{ m.ticketsPorPrioridad[pr]?.cumplenSla || 0 }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </article>
      }
    </div>
  `
})
export class AdminItilSlmComponent {
  readonly store = inject(CafeteriaStore);
}
