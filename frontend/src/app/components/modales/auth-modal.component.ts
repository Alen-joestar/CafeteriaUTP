import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-auth-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    @if (store.mostrarModalAuth()) {
      <div class="modal-overlay" (click)="store.mostrarModalAuth.set(false)">
        <div class="modal-dome" role="dialog" aria-modal="true" aria-label="Acceso Universitario UTP" (click)="$event.stopPropagation()">
          <div class="auth-mode-switch" style="flex-wrap: wrap; justify-content: space-between; align-items: center;">
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button
                type="button"
                class="tab-arc-btn"
                [class.active]="store.modoAuth() === 'LOGIN'"
                (click)="store.modoAuth.set('LOGIN')"
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                class="tab-arc-btn"
                [class.active]="store.modoAuth() === 'REGISTRO'"
                (click)="store.modoAuth.set('REGISTRO')"
              >
                Crear Cuenta Estudiante
              </button>
            </div>
            @if (store.estaAutenticado()) {
              <button
                type="button"
                class="action-pill"
                (click)="store.mostrarModalAuth.set(false); store.abrirModalCambioPassword()"
              >
                <span>← Volver a Mi Perfil</span>
              </button>
            }
          </div>

          @if (store.modoAuth() === 'LOGIN') {
            <form (ngSubmit)="store.iniciarSesion()">
              <h3
                style="margin-bottom: 6px; cursor: pointer;"
                (dblclick)="store.mostrarAccesoRapido.set(!store.mostrarAccesoRapido())"
              >
                Acceso Universitario UTP
              </h3>
              <p style="font-size: 0.82rem; color: var(--muted); margin-bottom: 14px;">
                Ingresa con tu código UTP o correo institucional.
              </p>

              <div class="field-group">
                <label>Código UTP o Correo</label>
                <input
                  type="text"
                  name="loginIdentificador"
                  placeholder="Ej. U2303001 o correo@utp.edu.pe"
                  [(ngModel)]="store.loginIdentificador"
                  required
                />
              </div>

              <div class="field-group">
                <label>Contraseña</label>
                <input
                  type="password"
                  name="loginPassword"
                  placeholder="••••••••"
                  [(ngModel)]="store.loginPassword"
                  required
                />
              </div>

              @if (store.mostrarAccesoRapido()) {
                <div class="demo-access-strip">
                  <span>Perfiles:</span>
                  <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                    <button type="button" class="action-pill" (click)="store.autocompletarEstudiante()">
                      Estudiante (U2303001)
                    </button>
                    <button type="button" class="action-pill" (click)="store.autocompletarRecepcionista()">
                      Recepción (RECEP01)
                    </button>
                    <button type="button" class="action-pill" (click)="store.autocompletarCocina()">
                      Cocina (COCINA01)
                    </button>
                    <button type="button" class="action-pill" (click)="store.autocompletarAdmin()">
                      Admin (CAFETERIA)
                    </button>
                  </div>
                </div>
              }

              <div style="display: flex; gap: 10px; margin-top: 16px;">
                <button type="submit" class="btn-emitir" [disabled]="store.cargando()">
                  INGRESAR
                </button>
                <button type="button" class="tab-arc-btn" (click)="store.mostrarModalAuth.set(false)">
                  Cerrar
                </button>
              </div>
            </form>
          } @else {
            <form (ngSubmit)="store.registrarEstudiante()">
              <h3 style="margin-bottom: 6px;">Registro de Estudiante UTP</h3>
              <p style="font-size: 0.82rem; color: var(--muted); margin-bottom: 14px;">
                Crea tu cuenta con tu código UTP; tu correo institucional se generará automáticamente.
              </p>

              <div class="field-group">
                <label>Código Universitario</label>
                <input
                  type="text"
                  name="regCodigo"
                  placeholder="Ej. U2410500"
                  [ngModel]="store.regCodigo"
                  (ngModelChange)="store.actualizarCodigoRegistro($event)"
                  required
                />
              </div>

              <div class="field-group">
                <label>Nombre Completo</label>
                <input
                  type="text"
                  name="regNombre"
                  placeholder="Ej. María Fernanda López"
                  [(ngModel)]="store.regNombre"
                  required
                />
              </div>

              <div class="field-group">
                <label>Correo Institucional (Autogenerado)</label>
                <input
                  type="email"
                  name="regCorreo"
                  placeholder="u2410500@utp.edu.pe"
                  [(ngModel)]="store.regCorreo"
                  readonly
                  style="background: var(--bg-warm); color: var(--muted);"
                  required
                />
              </div>

              <div class="field-group">
                <label>Contraseña (mín. 8 caracteres)</label>
                <input
                  type="password"
                  name="regPassword"
                  placeholder="Mínimo 8 caracteres"
                  [(ngModel)]="store.regPassword"
                  required
                />
              </div>

              <div style="display: flex; gap: 10px; margin-top: 16px;">
                <button type="submit" class="btn-emitir" [disabled]="store.cargando()">
                  REGISTRARME E INGRESAR
                </button>
                <button type="button" class="tab-arc-btn" (click)="store.mostrarModalAuth.set(false)">
                  Cerrar
                </button>
              </div>
            </form>
          }
        </div>
      </div>
    }
  `
})
export class AuthModalComponent {
  readonly store = inject(CafeteriaStore);
}
