import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-admin-productos',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; flex-wrap: wrap; gap: 10px;">
        <h3>
          {{ store.puedeAdministrarSistema() ? 'Catálogo de Productos' : 'Disponibilidad de Platos (Cocina)' }}
          ({{ store.productos().length }})
        </h3>
        @if (store.puedeAdministrarSistema()) {
          <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button type="button" class="action-pill amber" (click)="store.reabastecerStockCriticoAdmin()">
              <span>Reabastecer Stock Crítico (a 20 u.)</span>
            </button>
            <button type="button" class="btn-add-dome" (click)="store.abrirModalNuevoProducto()">
              <svg class="icon-sm" viewBox="0 0 24 24">
                <path d="M5 12h14" />
                <path d="M12 5v14" />
              </svg>
              <span>Nuevo Producto</span>
            </button>
          </div>
        }
      </div>

      <div class="ticket-order-card">
        @for (pr of store.productos(); track pr.id) {
          <div class="prod-crud-row">
            <div class="prod-crud-left">
              <img
                [src]="pr.imagenUrl || store.imagenPorDefecto(pr.categoria)"
                [alt]="pr.nombre"
                style="width: 36px; height: 36px; border-radius: 50%; object-fit: cover; border: 1.5px solid var(--ink); flex-shrink: 0;"
              />
              <div style="min-width: 0;">
                <div style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                  <strong>#{{ pr.id }} · {{ pr.nombre }}</strong>
                  @if (pr.stock !== null && pr.stock !== undefined && pr.stock === 0) {
                    <span class="ready-code" style="background: var(--utp-red); font-size: 0.62rem; padding: 1px 6px;">
                      AGOTADO
                    </span>
                  } @else if (pr.stock !== null && pr.stock !== undefined && pr.stock <= 5) {
                    <span class="ready-code" style="background: var(--amber); font-size: 0.62rem; padding: 1px 6px;">
                      STOCK CRÍTICO
                    </span>
                  }
                </div>
                <small style="color: var(--muted); display: block;">
                  [{{ pr.categoria }}] · Stock: {{ pr.stock ?? '∞' }} u.
                </small>
              </div>
            </div>
            <div class="prod-crud-actions">
              <strong style="margin-right: 4px;">S/ {{ pr.precio | number: '1.2-2' }}</strong>
              @if (store.puedeGestionarCocina()) {
                <button
                  type="button"
                  class="action-pill"
                  [class.red]="pr.disponible"
                  [class.green]="!pr.disponible"
                  (click)="store.alternarDisponibilidadProducto(pr)"
                >
                  <span>{{ pr.disponible ? 'Marcar Agotado' : 'Habilitar Plato' }}</span>
                </button>
              }
              @if (store.puedeAdministrarSistema()) {
                <button type="button" class="action-pill" (click)="store.abrirKardexProducto(pr)">
                  <span>Kardex</span>
                </button>
                <button type="button" class="action-pill" (click)="store.sumarStockRapido(pr, 5)">
                  <svg class="icon-sm" viewBox="0 0 24 24">
                    <path d="M5 12h14" />
                    <path d="M12 5v14" />
                  </svg>
                  <span>5 Stock</span>
                </button>
                <button type="button" class="action-pill" (click)="store.abrirModalEditarProducto(pr)">
                  Editar
                </button>
                <button type="button" class="action-pill red" (click)="store.eliminarProductoAdmin(pr)">
                  Eliminar
                </button>
              }
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class AdminProductosComponent {
  readonly store = inject(CafeteriaStore);
}
