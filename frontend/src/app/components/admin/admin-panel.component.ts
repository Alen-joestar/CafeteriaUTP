import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';
import { AdminAuditoriaComponent } from './admin-auditoria.component';
import { AdminIncidenciasComponent } from './admin-incidencias.component';
import { AdminItilSlmComponent } from './admin-itil-slm.component';
import { AdminPedidosComponent } from './admin-pedidos.component';
import { AdminProductosComponent } from './admin-productos.component';
import { AdminUsuariosComponent } from './admin-usuarios.component';

@Component({
  selector: 'app-admin-panel',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AdminPedidosComponent,
    AdminProductosComponent,
    AdminUsuariosComponent,
    AdminIncidenciasComponent,
    AdminItilSlmComponent,
    AdminAuditoriaComponent
  ],
  encapsulation: ViewEncapsulation.None,
  template: `
    <section>
      <div
        style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 12px;"
      >
        <div>
          <h2 style="font-size: 1.7rem;">
            {{
              store.esCocina()
                ? '03 / Tablero KDS de Cocina y Disponibilidad'
                : store.esRecepcionista()
                  ? '03 / Control de Caja, Entregas QR/PIN y Mesa de Ayuda'
                  : '03 / Control de Caja, Cocina, Escáner QR y Arqueo'
            }}
          </h2>
          <p style="color: var(--muted); font-size: 0.88rem;">
            {{
              store.esCocina()
                ? 'Gestiona comandas pagadas en preparación, controla el estado de cocina y marca platos agotados.'
                : store.esRecepcionista()
                  ? 'Valida pagos, entrega boletos por PIN/QR, consulta arqueo del día y atiende tickets ITIL.'
                  : 'Valida entregas por PIN/QR, gestiona comandas en tiempo real, KPIs ITIL y cierre de caja.'
            }}
          </p>
        </div>
        <div class="admin-subtabs">
          <button
            type="button"
            class="tab-arc-btn"
            [class.active]="store.subVistaAdmin() === 'PEDIDOS'"
            (click)="store.cambiarSubVistaAdmin('PEDIDOS')"
          >
            <svg class="icon-sm" viewBox="0 0 24 24">
              <rect width="8" height="4" x="8" y="2" rx="1" ry="1" />
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
              <path d="M12 11h4" />
              <path d="M12 16h4" />
              <path d="M8 11h.01" />
              <path d="M8 16h.01" />
            </svg>
            <span>Comandas Activas</span>
          </button>
          @if (store.puedeGestionarCocina()) {
            <button
              type="button"
              class="tab-arc-btn"
              [class.active]="store.subVistaAdmin() === 'PRODUCTOS'"
              (click)="store.cambiarSubVistaAdmin('PRODUCTOS')"
            >
              <svg class="icon-sm" viewBox="0 0 24 24">
                <path d="M16.5 9.4 7.55 4.24" />
                <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                <polyline points="3.29 7 12 12 20.71 7" />
                <line x1="12" y1="22" x2="12" y2="12" />
              </svg>
              <span>{{ store.puedeAdministrarSistema() ? 'CRUD Productos' : 'Platos / Agotados' }}</span>
            </button>
          }
          @if (store.puedeAdministrarSistema()) {
            <button
              type="button"
              class="tab-arc-btn"
              [class.active]="store.subVistaAdmin() === 'USUARIOS'"
              (click)="store.cambiarSubVistaAdmin('USUARIOS')"
            >
              <svg class="icon-sm" viewBox="0 0 24 24">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>CRUD Usuarios</span>
            </button>
          }
          @if (store.puedeGestionarCaja()) {
            <button
              type="button"
              class="tab-arc-btn"
              [class.active]="store.subVistaAdmin() === 'INCIDENCIAS'"
              (click)="store.cambiarSubVistaAdmin('INCIDENCIAS')"
            >
              <span>Incidencias ITIL ({{ store.incidenciasAbiertasCount() }})</span>
            </button>
          }
          @if (store.puedeAdministrarSistema()) {
            <button
              type="button"
              class="tab-arc-btn"
              [class.active]="store.subVistaAdmin() === 'SLM'"
              (click)="store.cambiarSubVistaAdmin('SLM')"
            >
              <span>KPIs ITIL / SLM</span>
            </button>
            <button
              type="button"
              class="tab-arc-btn"
              [class.active]="store.subVistaAdmin() === 'AUDITORIA'"
              (click)="store.cambiarSubVistaAdmin('AUDITORIA')"
            >
              <span>Auditoría</span>
            </button>
          }
        </div>
      </div>

      <!-- 4 KPIs en una sola fila simétrica de 4 columnas -->
      <div class="admin-kpi-row">
        @if (store.puedeGestionarCaja()) {
          <div class="kpi-arch highlight">
            <span class="kpi-label">
              <svg class="icon-sm" viewBox="0 0 24 24">
                <path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1" />
                <path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4" />
              </svg>
              <span>Recaudación</span>
            </span>
            <strong>S/ {{ store.totalRecaudadoDia() | number: '1.2-2' }}</strong>
            <input
              type="date"
              class="kpi-date-input"
              [(ngModel)]="store.fechaRecaudacion"
              (change)="store.consultarRecaudacion()"
            />
          </div>
        } @else {
          <div class="kpi-arch highlight">
            <span class="kpi-label">Estado Cocina</span>
            <strong>{{ store.cocinaAbierta() ? 'ABIERTA' : 'EN PAUSA' }}</strong>
            <span class="font-mono" style="font-size: 0.7rem; color: var(--muted);">Modo KDS · Solo Pagadas</span>
          </div>
        }

        <div class="kpi-arch">
          <span class="kpi-label">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
              <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
            </svg>
            <span>Nuevos</span>
          </span>
          <strong>{{ store.resumenEstados().nuevos }}</strong>
        </div>

        <div class="kpi-arch">
          <span class="kpi-label">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
            </svg>
            <span>En Cocina</span>
          </span>
          <strong>{{ store.resumenEstados().preparacion }}</strong>
        </div>

        <div class="kpi-arch">
          <span class="kpi-label">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
              <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
            </svg>
            <span>Listos en Barra</span>
          </span>
          <strong>{{ store.resumenEstados().listos }}</strong>
        </div>
      </div>

      <!-- Franja de Arqueo de Caja por Canal (Yape/Plin/Tarjeta), Top Platos y Exportación Excel CSV -->
      <div class="arqueo-strip">
        @if (store.puedeGestionarCaja()) {
          <div class="font-mono" style="font-size: 0.75rem; display: flex; gap: 14px; flex-wrap: wrap;">
            <span>
              <strong>YAPE:</strong> S/ {{ store.arqueoDetalle()?.totalYape || 0 | number: '1.2-2' }}
            </span>
            <span>
              <strong>PLIN:</strong> S/ {{ store.arqueoDetalle()?.totalPlin || 0 | number: '1.2-2' }}
            </span>
            <span>
              <strong>TARJETA:</strong> S/ {{ store.arqueoDetalle()?.totalTarjeta || 0 | number: '1.2-2' }}
            </span>
            <span>
              <strong>AUDITORÍA CANCELADAS:</strong> {{ store.resumenEstados().cancelados }}
            </span>
            <span>
              <strong>SATISFACCIÓN TI (CSAT):</strong>
              {{ store.arqueoDetalle()?.promedioCalificacion || '5.0' }} / 5 ★
              ({{ store.arqueoDetalle()?.totalCalificaciones || 0 }} votos)
            </span>
            @if (store.arqueoDetalle()?.topPlatos?.length) {
              <span style="color: var(--utp-red);">
                <strong>TOP VENTAS:</strong>
                @for (tp of store.arqueoDetalle()!.topPlatos!; track tp.nombre) {
                  {{ tp.nombre }} ({{ tp.cantidad }}u)
                }
              </span>
            }
          </div>
        } @else {
          <div class="font-mono" style="font-size: 0.75rem;">
            <strong>TABLERO KDS COCINA:</strong> Solo se muestran comandas con pago verificado.
          </div>
        }

        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
          @if (store.puedeGestionarCocina()) {
            <button
              type="button"
              class="action-pill"
              [class.green]="store.cocinaAbierta()"
              [class.red]="!store.cocinaAbierta()"
              (click)="store.alternarEstadoCocinaAdmin()"
            >
              <span>{{ store.cocinaAbierta() ? 'Cocina ABIERTA (Pausar)' : 'Cocina EN PAUSA (Reanudar)' }}</span>
            </button>
          }

          @if (store.puedeGestionarCaja()) {
            <button type="button" class="action-pill green" (click)="store.exportarArqueoCsv()">
              <svg class="icon-sm" viewBox="0 0 24 24">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              <span>Exportar Arqueo (.CSV / Excel)</span>
            </button>
          }
        </div>
      </div>

      @if (store.subVistaAdmin() === 'PEDIDOS') {
        <app-admin-pedidos />
      }
      @if (store.subVistaAdmin() === 'PRODUCTOS') {
        <app-admin-productos />
      }
      @if (store.subVistaAdmin() === 'USUARIOS') {
        <app-admin-usuarios />
      }
      @if (store.subVistaAdmin() === 'INCIDENCIAS') {
        <app-admin-incidencias />
      }
      @if (store.subVistaAdmin() === 'SLM') {
        <app-admin-itil-slm />
      }
      @if (store.subVistaAdmin() === 'AUDITORIA') {
        <app-admin-auditoria />
      }
    </section>
  `
})
export class AdminPanelComponent {
  readonly store = inject(CafeteriaStore);
}
