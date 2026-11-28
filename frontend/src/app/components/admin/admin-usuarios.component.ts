import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-admin-usuarios',
  standalone: true,
  imports: [CommonModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <div>
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;">
        <h3>Usuarios del Sistema ({{ store.usuarios().length }})</h3>
        <button type="button" class="btn-add-dome" (click)="store.abrirModalNuevoUsuario()">
          <svg class="icon-sm" viewBox="0 0 24 24">
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <line x1="19" y1="8" x2="19" y2="14" />
            <line x1="22" y1="11" x2="16" y2="11" />
          </svg>
          <span>Nuevo Usuario</span>
        </button>
      </div>

      <div class="ticket-order-card">
        @for (u of store.usuarios(); track u.id) {
          <div class="receipt-row">
            <div>
              <strong>{{ u.codigo }} · {{ u.nombreCompleto }}</strong>
              <small style="color: var(--muted); margin-left: 8px;">
                {{ u.correo }} · ROL: {{ u.rol }}
              </small>
            </div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <button type="button" class="action-pill" (click)="store.abrirModalEditarUsuario(u)">
                Editar
              </button>
              <button
                type="button"
                class="action-pill red"
                [disabled]="u.codigo === 'ADMIN' || u.codigo === store.sesion()?.codigo"
                title="La cuenta administradora activa está protegida"
                (click)="store.eliminarUsuarioAdmin(u)"
              >
                Eliminar
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class AdminUsuariosComponent {
  readonly store = inject(CafeteriaStore);
}
