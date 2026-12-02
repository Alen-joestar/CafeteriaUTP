import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  host: { class: 'sidebar' },
  template: `
    <div>
      <div class="brand-box" (click)="store.cambiarVista('CATALOGO')">
        <div class="utp-official-logo">
          <!-- Bloques oficiales UTP: [U] rojo, [T] negro, [P] rojo -->
          <div class="utp-blocks-wrap" aria-label="Logo UTP">
            <div class="utp-block red">
              <svg viewBox="0 0 36 36">
                <path d="M6 6h7v17h10V6h7v18l-6 6H12l-6-6V6z" />
              </svg>
            </div>
            <div class="utp-block black">
              <svg viewBox="0 0 36 36">
                <path d="M5 6h26v7H21.5v17h-7V13H5V6z" />
              </svg>
            </div>
            <div class="utp-block red">
              <svg viewBox="0 0 36 36">
                <path d="M6 6h19l5 5v9l-5 5H13v5H6V6zm7 6v6h9v-6h-9z" />
              </svg>
            </div>
          </div>

          <div class="utp-brand-meta">
            <h1>Cafetería UTP</h1>
            <span>SEDE PIURA · TICKET DIGITAL</span>
          </div>
        </div>
      </div>

      <nav class="nav-list">
        <button
          type="button"
          class="nav-ticket-btn"
          [class.active]="store.vistaActiva() === 'CATALOGO'"
          (click)="store.cambiarVista('CATALOGO')"
        >
          <span class="nav-btn-left">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
              <path d="M7 2v20" />
              <path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
            </svg>
            <span>01 / CARTA DEL DÍA</span>
          </span>
          <span class="nav-count">{{ store.productos().length }}</span>
        </button>

        @if (!store.esCafeteria()) {
          <button
            type="button"
            class="nav-ticket-btn"
            [class.active]="store.vistaActiva() === 'MIS_PEDIDOS'"
            (click)="store.cambiarVista('MIS_PEDIDOS')"
          >
            <span class="nav-btn-left">
              <svg class="icon-sm" viewBox="0 0 24 24">
                <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z" />
                <path d="M13 5v2" />
                <path d="M13 17v2" />
                <path d="M13 11v2" />
              </svg>
              <span>02 / MIS PEDIDOS</span>
            </span>
            <span class="nav-count" title="Boletos activos en curso">{{ store.pedidosEnCurso().length }}</span>
          </button>
        }

        @if (store.esCafeteria()) {
          <button
            type="button"
            class="nav-ticket-btn"
            [class.active]="store.vistaActiva() === 'ADMIN'"
            (click)="store.cambiarVista('ADMIN')"
          >
            <span class="nav-btn-left">
              <svg class="icon-sm" viewBox="0 0 24 24">
                <rect width="7" height="9" x="3" y="3" rx="1" />
                <rect width="7" height="5" x="14" y="3" rx="1" />
                <rect width="7" height="9" x="14" y="12" rx="1" />
                <rect width="7" height="5" x="3" y="16" rx="1" />
              </svg>
              <span>
                {{
                  store.esCocina()
                    ? '02 / PANEL COCINA'
                    : store.esRecepcionista()
                      ? '02 / CAJA & BARRA'
                      : '02 / CAJA & COCINA'
                }}
              </span>
            </span>
            <span class="nav-count">{{ store.pedidosEnCurso().length }}</span>
          </button>
        }
      </nav>
    </div>

    <!-- Tarjeta de Usuario compacta y de alto invariable -->
    <div class="user-pass">
      <div class="user-pass-head">
        <div class="avatar-circle">{{ store.inicialesUsuario() }}</div>
        <div class="user-meta-info">
          <strong>{{ store.sesion()?.nombreCompleto || store.sesion()?.codigo || 'Invitado UTP' }}</strong>
          <div class="user-pass-sub">
            <small>{{ store.sesion()?.codigo || 'SIN SESIÓN' }}</small>
          </div>
        </div>
      </div>

      @if (store.estaAutenticado()) {
        <div class="pass-actions">
          <button type="button" class="btn-mini" (click)="store.abrirModalCambioPassword()">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            <span>Mi Perfil</span>
          </button>
          <button type="button" class="btn-mini" (click)="store.cerrarSesion()">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Salir</span>
          </button>
        </div>
      } @else {
        <div class="pass-actions single-col">
          <button type="button" class="btn-mini" (click)="store.abrirModalLogin()">
            <svg class="icon-sm" viewBox="0 0 24 24">
              <path d="M2 18v3c0 .6.4 1 1 1h4v-3h3v-3h2l1.4-1.4a6.5 6.5 0 1 0-4-4Z" />
              <circle cx="16.5" cy="7.5" r=".5" />
            </svg>
            <span>Ingresar / Registrarse</span>
          </button>
        </div>
      }
    </div>
  `
})
export class SidebarComponent {
  readonly store = inject(CafeteriaStore);
}
