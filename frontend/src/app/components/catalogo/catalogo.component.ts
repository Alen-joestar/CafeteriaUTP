import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-catalogo',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <section>
      @if (!store.cocinaAbierta()) {
        <div
          style="background: var(--utp-red); color: #fff; border-radius: 18px; padding: 12px 20px; margin-bottom: 18px; font-family: 'Space Mono', monospace; font-size: 0.78rem; font-weight: 700;"
        >
          AVISO OPERATIVO: La recepción de órdenes en cocina se encuentra en pausa temporal ({{ store.motivoPausaCocina() }}).
        </div>
      }

      @if (store.mostrarGuiaOnboarding() && store.estaAutenticado() && !store.esCafeteria()) {
        <div class="onboarding-banner" role="region" aria-label="Guía rápida de primer uso">
          <div>
            <strong style="font-size: 0.88rem; display: block; margin-bottom: 6px;">
              ¡Bienvenido(a) a tu Cafetería Digital UTP! Pide sin hacer cola en 3 pasos:
            </strong>
            <div class="onboarding-steps">
              <span class="onboarding-step-pill"><strong>1.</strong> Elige tus platos y arma tu Combo UTP</span>
              <span class="onboarding-step-pill"><strong>2.</strong> Paga al instante con QR UTP Pay</span>
              <span class="onboarding-step-pill"><strong>3.</strong> Recoge en barra con tu QR o PIN de 4 dígitos</span>
            </div>
          </div>
          <button
            type="button"
            class="action-pill"
            (click)="store.cerrarGuiaOnboarding()"
          >
            <span>Entendido ✓</span>
          </button>
        </div>
      }

      <div class="arch-hero">
        <div>
          <span class="arch-hero-tag">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
            <span>ATENCIÓN UNIVERSITARIA SIN COLAS · UTP PAY & QR</span>
          </span>
          @if (!store.esCafeteria()) {
            <h2>{{ store.saludoHorario() }}</h2>
            <p>
              Platos recién hechos directo a tu ticket digital. Personaliza tus cremas y recoge en barra con QR o PIN.
            </p>
          } @else {
            <h2>Carta del Día · Vista Operativa</h2>
            <p>
              Consulta los platos disponibles del turno y gestiona su estado en tiempo real.
            </p>
          }
        </div>
        <div class="hero-circle-stat" title="Calculado en vivo según la cola actual en cocina">
          <strong>~{{ store.tiempoEstimadoMinutos() }}m</strong>
          <span>TIEMPO EN BARRA</span>
        </div>
      </div>

      <!-- Barra de filtros equilibrada: Botón Todos + Desplegable de Categorías + Buscador -->
      <div class="filter-toolbar">
        <button
          type="button"
          class="btn-all-reset"
          [class.active]="store.categoriaSeleccionada() === 'TODOS' && !store.busquedaProducto()"
          (click)="store.resetearFiltroTodos()"
        >
          <svg class="icon-sm" viewBox="0 0 24 24">
            <rect width="7" height="7" x="3" y="3" rx="1" />
            <rect width="7" height="7" x="14" y="3" rx="1" />
            <rect width="7" height="7" x="14" y="14" rx="1" />
            <rect width="7" height="7" x="3" y="14" rx="1" />
          </svg>
          <span>Todos</span>
        </button>

        <div class="select-category-wrap">
          <svg class="icon-sm" viewBox="0 0 24 24">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <select
            [ngModel]="store.categoriaSeleccionada()"
            (ngModelChange)="store.cambiarCategoriaSelect($event)"
          >
            <option value="TODOS">Categoría: Todas</option>
            <option value="FAVORITOS">★ Mis Favoritos ({{ store.favoritosIds().length }})</option>
            <option value="SANDWICH">Sándwiches</option>
            <option value="ANTOJITOS">Antojitos</option>
            <option value="BEBIDAS">Bebidas</option>
            <option value="ENDULZATE">Endúlzate (Postres)</option>
          </select>
          <svg class="icon-sm select-chevron" viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </div>

        <div class="search-box-balanced">
          <svg class="icon-sm" viewBox="0 0 24 24">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            type="text"
            placeholder="Buscar plato o bebida (ej. chicharrón, café, alitas)..."
            [ngModel]="store.busquedaProducto()"
            (ngModelChange)="store.busquedaProducto.set($event)"
          />
        </div>
      </div>

      <!-- Grilla de Platos Circulares Flotantes sobre Cúpula/Arco (3 columnas fijas) -->
      @if (store.cargandoProductos() && store.productos().length === 0) {
        <div class="dome-grid" aria-busy="true" aria-label="Cargando platos de la carta">
          @for (sk of [1, 2, 3, 4, 5, 6]; track sk) {
            <article class="dome-card skeleton-card">
              <div class="skeleton-circle"></div>
              <div class="skeleton-line" style="width: 45%;"></div>
              <div class="skeleton-line" style="width: 75%; height: 16px;"></div>
              <div class="skeleton-line" style="width: 85%;"></div>
              <div class="skeleton-line" style="width: 60%; margin-bottom: 16px;"></div>
            </article>
          }
        </div>
      } @else {
        <div class="dome-grid">
          @for (p of store.productosFiltrados(); track p.id) {
            <article
              class="dome-card"
              [class.agotado]="!p.disponible || (p.stock !== null && p.stock !== undefined && p.stock <= 0)"
            >
              <button
                type="button"
                class="fav-orb"
                [class.active]="store.esFavorito(p.id)"
                title="Marcar/desmarcar plato favorito"
                [attr.aria-label]="'Marcar o desmarcar favorito ' + p.nombre"
                (click)="store.toggleFavorito(p.id, $event)"
              >
                ★
              </button>

            <span
              class="stock-orb"
              [class.out]="!p.disponible || (p.stock !== null && p.stock !== undefined && p.stock <= 0)"
              [class.low]="p.disponible && p.stock !== null && p.stock !== undefined && p.stock > 0 && p.stock <= 5"
            >
              @if (!p.disponible || (p.stock !== null && p.stock !== undefined && p.stock <= 0)) {
                AGOTADO
              } @else if (p.stock !== null && p.stock !== undefined && p.stock <= 5) {
                ¡ÚLTIMOS {{ p.stock }}!
              } @else {
                STOCK {{ p.stock ?? '∞' }}
              }
            </span>

            <div class="floating-plate">
              <img
                [src]="p.imagenUrl || store.imagenPorDefecto(p.categoria)"
                [alt]="p.nombre"
                loading="lazy"
              />
            </div>

            <span class="cat-mini-label">{{ p.categoria }}</span>
            <h3>{{ p.nombre }}</h3>
            <p style="margin-bottom: 6px;">{{ p.descripcion || 'Preparado al instante en cafetería.' }}</p>
            <div
              class="font-mono"
              style="font-size: 0.65rem; color: var(--muted); background: var(--bg-warm); padding: 3px 8px; border-radius: 99px; margin: 0 auto 12px; width: fit-content;"
            >
              {{ store.obtenerEtiquetaNutricional(p) }}
            </div>

            <div class="dome-footer">
              <span class="price-mono">S/ {{ p.precio | number: '1.2-2' }}</span>
              @if (store.puedeAdministrarSistema()) {
                <button
                  type="button"
                  class="btn-add-dome"
                  (click)="store.abrirModalEditarProducto(p)"
                >
                  <span>Editar Plato</span>
                </button>
              } @else if (store.esCocina()) {
                <button
                  type="button"
                  class="action-pill"
                  [class.red]="p.disponible"
                  [class.green]="!p.disponible"
                  (click)="store.alternarDisponibilidadProducto(p)"
                >
                  <span>{{ p.disponible ? 'Marcar Agotado' : 'Habilitar' }}</span>
                </button>
              } @else if (store.esRecepcionista()) {
                <span
                  class="ready-code"
                  [style.background]="p.disponible && (p.stock === null || p.stock === undefined || p.stock > 0) ? 'var(--green)' : 'var(--utp-red)'"
                >
                  {{ p.disponible && (p.stock === null || p.stock === undefined || p.stock > 0) ? 'Disponible' : 'Agotado' }}
                </span>
              } @else {
                <button
                  type="button"
                  class="btn-add-dome"
                  [class.added-pulse]="store.ultimoProductoAgregadoId() === p.id"
                  [disabled]="!p.disponible || (p.stock !== null && p.stock !== undefined && p.stock <= 0)"
                  (click)="store.agregarAlCarrito(p)"
                >
                  @if (store.ultimoProductoAgregadoId() === p.id) {
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    <span>¡Agregado!</span>
                  } @else if (!p.disponible || (p.stock !== null && p.stock !== undefined && p.stock <= 0)) {
                    <span>Sin Stock</span>
                  } @else {
                    <svg class="icon-sm" viewBox="0 0 24 24">
                      <path d="M5 12h14" />
                      <path d="M12 5v14" />
                    </svg>
                    <span class="btn-swap-text">
                      <span class="swap-default">Al Ticket</span>
                      <span class="swap-hover" aria-hidden="true">¡Lo quiero!</span>
                    </span>
                  }
                </button>
              }
            </div>
          </article>
        } @empty {
          <div class="empty-ticket-box">
            <h3 style="margin-bottom: 6px;">No encontramos platos con ese filtro</h3>
            <p style="color: var(--muted); font-size: 0.86rem; margin-bottom: 14px;">
              Prueba seleccionando otra categoría o restableciendo el buscador.
            </p>
            <button type="button" class="btn-add-dome" (click)="store.resetearFiltroTodos()">
              Ver toda la carta
            </button>
          </div>
        }
        </div>
      }
    </section>
  `
})
export class CatalogoComponent {
  readonly store = inject(CafeteriaStore);
}
