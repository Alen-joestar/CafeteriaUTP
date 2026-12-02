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
      <div
        style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 14px;"
      >
        <div>
          <h3>Mesa de Ayuda ITIL 4 · Incidentes P1–P4 y Solicitudes ({{ store.incidenciasItil().length }})</h3>
          <p style="color: var(--muted); font-size: 0.8rem;">
            Priorización automática por Impacto × Urgencia, control de MTTR/SLA y Base de Errores Conocidos (KEDB).
          </p>
        </div>

        <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
          <select
            class="receipt-input"
            style="width: auto; margin-bottom: 0;"
            [ngModel]="store.filtroCategoriaItil()"
            (ngModelChange)="store.filtroCategoriaItil.set($event); store.cargarIncidenciasItil()"
          >
            <option value="TODOS">Todos los tickets</option>
            <option value="INCIDENTE">Solo Incidentes</option>
            <option value="SOLICITUD_SERVICIO">Solicitudes de Servicio</option>
          </select>

          <select
            class="receipt-input"
            style="width: auto; margin-bottom: 0;"
            [ngModel]="store.filtroPrioridadItil()"
            (ngModelChange)="store.filtroPrioridadItil.set($event); store.cargarIncidenciasItil()"
          >
            <option value="TODOS">Prioridad: Todas</option>
            <option value="P1">P1 (Crítica · 10m)</option>
            <option value="P2">P2 (Alta · 20m)</option>
            <option value="P3">P3 (Media · 60m)</option>
            <option value="P4">P4 (Baja · 240m)</option>
          </select>

          <button
            type="button"
            class="action-pill"
            (click)="store.mostrarPanelKedb.set(!store.mostrarPanelKedb())"
          >
            <span>{{ store.mostrarPanelKedb() ? 'Ocultar KEDB' : 'Ver Problemas / KEDB (' + store.problemasKedb().length + ')' }}</span>
          </button>
        </div>
      </div>

      @if (store.mostrarPanelKedb()) {
        <article class="ticket-order-card" style="margin-bottom: 16px; border-left: 4px solid var(--utp-red);">
          <h4 style="margin-bottom: 8px;">Base de Errores Conocidos (KEDB · Problem Management)</h4>

          @if (store.puedeAdministrarSistema()) {
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 8px; margin-bottom: 10px;">
              <input
                type="text"
                class="receipt-input"
                style="margin-bottom: 0;"
                placeholder="Título del problema recurrente..."
                [(ngModel)]="store.nuevoProblemaTitulo"
              />
              <select class="receipt-input" style="margin-bottom: 0;" [(ngModel)]="store.nuevoProblemaTipo">
                <option value="DEMORA_EN_BARRA">DEMORA_EN_BARRA</option>
                <option value="PEDIDO_INCOMPLETO">PEDIDO_INCOMPLETO</option>
                <option value="ERROR_DE_COBRO">ERROR_DE_COBRO</option>
                <option value="CALIDAD_PRODUCTO">CALIDAD_PRODUCTO</option>
                <option value="INCIDENCIA_SERVICIO">INCIDENCIA_SERVICIO</option>
              </select>
              <input
                type="text"
                class="receipt-input"
                style="margin-bottom: 0;"
                placeholder="Causa raíz identificada..."
                [(ngModel)]="store.nuevoProblemaCausa"
              />
              <input
                type="text"
                class="receipt-input"
                style="margin-bottom: 0;"
                placeholder="Solución temporal (Workaround)..."
                [(ngModel)]="store.nuevoProblemaWorkaround"
              />
            </div>

            <button type="button" class="action-pill green" style="margin-bottom: 12px;" (click)="store.crearProblemaKedbAdmin()">
              <span>Registrar Error Conocido (KEDB)</span>
            </button>
          }

          <div style="display: flex; flex-direction: column; gap: 8px;">
            @for (prb of store.problemasKedb(); track prb.id) {
              <div class="font-mono" style="font-size: 0.76rem; background: var(--bg-warm); padding: 8px 12px;">
                <strong>{{ prb.codigo }} · {{ prb.titulo }}</strong> ({{ prb.tipoIncidenteRelacionado }} · {{ prb.estado }})
                <div><strong>Causa raíz:</strong> {{ prb.causaRaiz }}</div>
                <div><strong>Workaround:</strong> {{ prb.workaround }}</div>
              </div>
            }
          </div>
        </article>
      }

      <div style="display: flex; flex-direction: column; gap: 14px;">
        @for (inc of store.incidenciasItil(); track inc.id) {
          <article class="ticket-order-card">
            <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 8px;">
              <div>
                <strong class="font-mono">
                  {{ inc.codigo }}
                  @if (inc.codigoPedido) {
                    · BOLETO #{{ inc.codigoPedido }}
                  }
                </strong>
                <span class="font-mono" style="font-size: 0.74rem; color: var(--muted); margin-left: 8px;">
                  {{ inc.fechaCreacion | date: 'yyyy-MM-dd HH:mm' }} · {{ inc.nombreReportante }} ({{ inc.codigoReportante }})
                </span>
              </div>

              <div style="display: flex; gap: 6px; flex-wrap: wrap; align-items: center;">
                <span
                  class="ready-code"
                  [style.background]="
                    inc.prioridad === 'P1'
                      ? 'var(--utp-red)'
                      : inc.prioridad === 'P2'
                        ? 'var(--amber)'
                        : inc.prioridad === 'P3'
                          ? 'var(--ink)'
                          : 'var(--green)'
                  "
                  [style.color]="inc.prioridad === 'P3' ? 'var(--surface)' : '#ffffff'"
                >
                  {{ inc.prioridad }} · SLA {{ inc.slaObjetivoMin }}m
                </span>

                <span
                  class="ready-code"
                  [style.background]="
                    inc.estado === 'RESUELTA' || inc.estado === 'CERRADA'
                      ? 'var(--green)'
                      : inc.estado === 'ESCALADA'
                        ? 'var(--utp-red)'
                        : 'var(--amber)'
                  "
                >
                  {{ inc.categoriaTicket }} · {{ inc.estado }}
                </span>
              </div>
            </div>

            <div class="font-mono" style="font-size: 0.74rem; color: var(--muted); margin-bottom: 6px;">
              Tipo: <strong>{{ inc.tipo }}</strong> · Impacto: {{ inc.impacto }} · Urgencia: {{ inc.urgencia }}
              @if (inc.mttrMinutos !== null && inc.mttrMinutos !== undefined) {
                · MTTR: <strong>{{ inc.mttrMinutos }} min</strong> ({{ inc.slaCumplido ? 'SLA OK' : 'SLA EXCEDIDO' }})
              }
            </div>

            <p class="font-mono" style="font-size: 0.78rem; background: var(--bg-warm); color: var(--ink); padding: 8px 12px; margin-bottom: 8px;">
              <strong>Detalle:</strong> "{{ inc.detalle }}"
            </p>

            @if (inc.workaroundSugerido && inc.estado !== 'RESUELTA' && inc.estado !== 'CERRADA') {
              <div
                class="font-mono"
                style="font-size: 0.75rem; background: var(--amber-soft); color: var(--amber-ink); padding: 8px 12px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap;"
              >
                <span><strong>KEDB {{ inc.codigoProblema }}:</strong> {{ inc.workaroundSugerido }}</span>
                <button type="button" class="action-pill" (click)="store.aplicarWorkaroundTicket(inc)">
                  <span>Usar Workaround</span>
                </button>
              </div>
            }

            @if (inc.respuesta) {
              <p class="font-mono" style="font-size: 0.76rem; background: var(--green-soft); color: var(--green-ink); padding: 8px 12px; margin-bottom: 8px;">
                <strong>Acción Correctiva Registrada:</strong> "{{ inc.respuesta }}"
              </p>
            }

            @if (inc.estado !== 'RESUELTA' && inc.estado !== 'CERRADA') {
              <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">
                <input
                  type="text"
                  class="receipt-input"
                  style="flex: 1; min-width: 220px; margin-bottom: 0;"
                  placeholder="Acción correctiva o respuesta al estudiante..."
                  [(ngModel)]="store.respuestasTicketItil[inc.id]"
                />
                @if (inc.estado === 'ABIERTA') {
                  <button
                    type="button"
                    class="action-pill"
                    (click)="store.actualizarTicketItilAdmin(inc, 'EN_INVESTIGACION')"
                  >
                    <span>Investigar</span>
                  </button>
                }
                @if (inc.estado !== 'ESCALADA') {
                  <button
                    type="button"
                    class="action-pill red"
                    (click)="store.actualizarTicketItilAdmin(inc, 'ESCALADA')"
                  >
                    <span>Escalar</span>
                  </button>
                }
                <button
                  type="button"
                  class="action-pill green"
                  (click)="store.actualizarTicketItilAdmin(inc, 'RESUELTA')"
                >
                  <span>Resolver Ticket</span>
                </button>
              </div>
            }
          </article>
        } @empty {
          <div class="empty-ticket-box">
            <h3>No hay tickets ITIL registrados</h3>
            <p style="color: var(--muted); font-size: 0.85rem;">
              Cuando un estudiante reporte un incidente o solicitud de servicio, aparecerá aquí con su prioridad P1–P4 y SLA.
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
