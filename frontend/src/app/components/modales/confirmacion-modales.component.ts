import { CommonModule } from '@angular/common';
import { Component, ViewEncapsulation, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CafeteriaStore } from '../../state/cafeteria.store';

@Component({
  selector: 'app-confirmacion-modales',
  standalone: true,
  imports: [CommonModule, FormsModule],
  encapsulation: ViewEncapsulation.None,
  template: `
    <!-- ==================== MODAL KARDEX / AUDITORÍA DE STOCK POR PLATO ==================== -->
    @if (store.productoKardexModal(); as prodK) {
      <div class="modal-overlay" (click)="store.productoKardexModal.set(null)">
        <div class="modal-dome" (click)="$event.stopPropagation()">
          <span class="arch-hero-tag">KARDEX E INVENTARIO · AUDITORÍA TI</span>
          <h3 style="margin: 8px 0 4px;">{{ prodK.nombre }} (#{{ prodK.id }})</h3>
          <p class="font-mono" style="font-size: 0.74rem; color: var(--muted); margin-bottom: 12px;">
            Categoría: {{ prodK.categoria }} · Precio Unitario: S/ {{ prodK.precio | number: '1.2-2' }}
          </p>

          @if (store.resumenKardexProducto(); as kdx) {
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px;" class="font-mono">
              <div style="background: var(--bg-warm); border: 1px solid var(--ink); padding: 10px;">
                <small style="color: var(--muted);">STOCK DISPONIBLE</small><br />
                <strong style="font-size: 1.15rem;">{{ prodK.stock ?? '∞' }} u.</strong>
              </div>
              <div style="background: var(--amber-soft); border: 1px solid var(--amber-ink); padding: 10px; color: var(--amber-ink);">
                <small>EN COCINA / BARRA</small><br />
                <strong style="font-size: 1.15rem;">{{ kdx.enCurso }} u.</strong>
              </div>
              <div style="background: var(--green-soft); border: 1px solid var(--green-ink); padding: 10px; color: var(--green-ink);">
                <small>ENTREGADAS (VENTA)</small><br />
                <strong style="font-size: 1.05rem;">{{ kdx.entregadas }} u. (S/ {{ kdx.recaudado | number: '1.2-2' }})</strong>
              </div>
              <div style="background: var(--utp-red-soft); border: 1px solid var(--utp-red); padding: 10px; color: var(--utp-red);">
                <small>DEVUELTAS (CANCELADAS)</small><br />
                <strong style="font-size: 1.15rem;">{{ kdx.devueltasCanceladas }} u.</strong>
              </div>
            </div>

            <div class="font-mono" style="font-size: 0.72rem; margin-bottom: 12px;">
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <strong>MOVIMIENTOS RECIENTES ({{ kdx.movimientos.length }}):</strong>
                <span style="color: var(--muted);">Total registros: {{ kdx.totalMovimientos }}</span>
              </div>
              <div class="kardex-scroll-list">
                @for (m of kdx.movimientos; track $index) {
                  <div class="receipt-row">
                    <span>#{{ m.codigo }} · {{ m.cliente }} ({{ m.cantidad }}u)</span>
                    <strong>{{ m.estado }}</strong>
                  </div>
                } @empty {
                  <div style="color: var(--muted); padding: 8px 0;">Sin movimientos registrados en las órdenes actuales.</div>
                }
              </div>
              @if (kdx.hasMore) {
                <div style="text-align: center; margin-top: 6px;">
                  <button type="button" class="action-pill" (click)="store.cargarMasMovimientosKardex()">
                    <span>Cargar más movimientos ({{ kdx.movimientos.length }} de {{ kdx.totalMovimientos }})</span>
                  </button>
                </div>
              }
            </div>
          }

          <div style="display: flex; gap: 10px;">
            <button
              type="button"
              class="btn-emitir"
              (click)="store.sumarStockRapido(prodK, 10); store.productoKardexModal.set(null)"
            >
              +10 UNIDADES AL STOCK
            </button>
            <button type="button" class="tab-arc-btn" (click)="store.productoKardexModal.set(null)">
              Cerrar Kardex
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ==================== MODAL MESA DE AYUDA / INCIDENCIA ITIL ==================== -->
    @if (store.pedidoIncidenciaModal(); as pedInc) {
      <div class="modal-overlay" (click)="store.pedidoIncidenciaModal.set(null)">
        <div class="modal-dome" (click)="$event.stopPropagation()">
          <span class="arch-hero-tag">MESA DE AYUDA · GESTIÓN DE INCIDENCIAS ITIL</span>
          <h3 style="margin: 8px 0 6px;">Reporte sobre Boleto #{{ pedInc.codigo }}</h3>
          <form (ngSubmit)="store.enviarIncidenciaEstudiante()">
            <div class="field-group">
              <label>Categoría del Incidente</label>
              <select name="incTipo" [(ngModel)]="store.incidenciaTipoForm">
                <option value="DEMORA_EN_BARRA">Demora en preparación o entrega en barra</option>
                <option value="PEDIDO_INCOMPLETO">Faltó crema, adicional o ítem del pedido</option>
                <option value="PROBLEMA_PAGO">Consulta sobre validación de pago</option>
                <option value="CALIDAD_PRODUCTO">Observación sobre temperatura o presentación</option>
              </select>
            </div>
            <div class="field-group">
              <label>Descripción del Incidente</label>
              <input
                type="text"
                name="incDet"
                placeholder="Describe brevemente lo ocurrido..."
                [(ngModel)]="store.incidenciaDetalleForm"
                required
              />
            </div>
            @if (pedInc.incidenciaRespuesta) {
              <div class="font-mono" style="background: var(--green-soft); color: var(--green-ink); padding: 10px; font-size: 0.75rem; margin-bottom: 10px;">
                <strong>Respuesta de Cafetería:</strong> "{{ pedInc.incidenciaRespuesta }}"
              </div>
            }
            <div style="display: flex; gap: 10px; margin-top: 16px;">
              <button type="submit" class="btn-emitir">
                REGISTRAR TICKET ITIL
              </button>
              <button type="button" class="tab-arc-btn" (click)="store.pedidoIncidenciaModal.set(null)">
                Cerrar
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- ==================== MODAL CONFIRMACIÓN DE ELIMINACIÓN (PRODUCTO / USUARIO) ==================== -->
    @if (store.registroPorEliminar(); as regElim) {
      <div class="modal-overlay" (click)="store.registroPorEliminar.set(null)">
        <div class="modal-dome" (click)="$event.stopPropagation()">
          <span class="arch-hero-tag">CONFIRMACIÓN DE SEGURIDAD</span>
          <h3 style="margin: 8px 0 6px;">¿Eliminar {{ regElim.etiqueta }}?</h3>
          <p style="font-size: 0.84rem; color: var(--muted); margin-bottom: 14px; line-height: 1.45;">
            Esta acción eliminará el registro de la base de datos MySQL si no posee comandas
            contables asociadas.
          </p>

          <div style="display: flex; gap: 10px; margin-top: 16px;">
            <button
              type="button"
              class="btn-emitir"
              (click)="store.confirmarEliminacionRegistro()"
            >
              CONFIRMAR ELIMINACIÓN
            </button>
            <button
              type="button"
              class="tab-arc-btn"
              (click)="store.registroPorEliminar.set(null)"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ==================== MODAL CONFIRMACIÓN DE CANCELACIÓN (AUDITORÍA) ==================== -->
    @if (store.pedidoPorCancelar(); as pedCanc) {
      <div class="modal-overlay" (click)="store.pedidoPorCancelar.set(null)">
        <div class="modal-dome" (click)="$event.stopPropagation()">
          <span class="arch-hero-tag">CONTROL Y AUDITORÍA DE INVENTARIO</span>
          <h3 style="margin: 8px 0 6px;">¿Cancelar la Orden #{{ pedCanc.codigo }}?</h3>
          <p style="font-size: 0.84rem; color: var(--muted); margin-bottom: 12px; line-height: 1.45;">
            Al confirmar la cancelación, las unidades se <strong>devolverán automáticamente al stock</strong> y la orden quedará archivada en <strong>Historial / Auditoría</strong>.
          </p>

          <div class="field-group">
            <label>Motivo de Cancelación (Registro de Auditoría)</label>
            <select [(ngModel)]="store.motivoCancelacionSeleccionado">
              @for (mot of (store.esCafeteria() ? store.motivosCancelacionAdmin : store.motivosCancelacionEstudiante); track mot) {
                <option [value]="mot">{{ mot }}</option>
              }
            </select>
          </div>

          <div style="display: flex; gap: 10px; margin-top: 16px;">
            <button
              type="button"
              class="btn-emitir"
              (click)="store.confirmarCancelacionPedido()"
            >
              CONFIRMAR CANCELACIÓN
            </button>
            <button
              type="button"
              class="tab-arc-btn"
              (click)="store.pedidoPorCancelar.set(null)"
            >
              Mantener Orden
            </button>
          </div>
        </div>
      </div>
    }

    <!-- ==================== MODAL ADMIN: PRODUCTO ==================== -->
    @if (store.mostrarModalProducto()) {
      <div class="modal-overlay" (click)="store.mostrarModalProducto.set(false)">
        <div class="modal-dome" (click)="$event.stopPropagation()">
          <h3 style="margin-bottom: 14px;">
            {{ store.productoEditandoId() ? 'Editar Plato de la Carta' : 'Agregar Plato a la Carta' }}
          </h3>
          <form (ngSubmit)="store.guardarProductoAdmin()">
            <div class="field-group">
              <label>Nombre del Plato</label>
              <input
                type="text"
                name="prodNombre"
                placeholder="Ej. Triple Especial"
                [(ngModel)]="store.formProducto.nombre"
                required
              />
            </div>

            <div class="field-group">
              <label>Categoría</label>
              <select name="prodCat" [(ngModel)]="store.formProducto.categoria">
                <option value="SANDWICH">SANDWICH</option>
                <option value="ANTOJITOS">ANTOJITOS</option>
                <option value="BEBIDAS">BEBIDAS</option>
                <option value="ENDULZATE">ENDULZATE</option>
              </select>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
              <div class="field-group">
                <label>Precio (S/)</label>
                <input
                  type="number"
                  step="0.50"
                  name="prodPrecio"
                  [(ngModel)]="store.formProducto.precio"
                  required
                />
              </div>
              <div class="field-group">
                <label>Stock</label>
                <input type="number" name="prodStock" [(ngModel)]="store.formProducto.stock" />
              </div>
            </div>

            <div class="field-group">
              <label>Descripción</label>
              <input
                type="text"
                name="prodDesc"
                placeholder="Preparado al instante..."
                [(ngModel)]="store.formProducto.descripcion"
              />
            </div>

            <div class="field-group">
              <label>URL de Imagen (opcional)</label>
              <input
                type="text"
                name="prodImg"
                placeholder="https://images.unsplash.com/..."
                [(ngModel)]="store.formProducto.imagenUrl"
              />
            </div>

            <label
              style="display: flex; align-items: center; gap: 8px; font-family: 'Space Mono', monospace; font-size: 0.74rem; font-weight: 700; margin-top: 6px;"
            >
              <input type="checkbox" name="prodDisp" [(ngModel)]="store.formProducto.disponible" />
              <span>PLATO DISPONIBLE EN CARTA</span>
            </label>

            <div style="display: flex; gap: 10px; margin-top: 16px;">
              <button type="submit" class="btn-emitir">GUARDAR PLATO</button>
              <button type="button" class="tab-arc-btn" (click)="store.mostrarModalProducto.set(false)">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    }

    <!-- ==================== MODAL ADMIN: USUARIO ==================== -->
    @if (store.mostrarModalUsuario()) {
      <div class="modal-overlay" (click)="store.mostrarModalUsuario.set(false)">
        <div class="modal-dome" (click)="$event.stopPropagation()">
          <h3 style="margin-bottom: 14px;">
            {{ store.usuarioEditandoId() ? 'Editar Usuario' : 'Registrar Nuevo Usuario' }}
          </h3>
          <form (ngSubmit)="store.guardarUsuarioAdmin()">
            <div class="field-group">
              <label>Código</label>
              <input type="text" name="usrCod" [(ngModel)]="store.formUsuario.codigo" required />
            </div>

            <div class="field-group">
              <label>Nombre Completo</label>
              <input type="text" name="usrNom" [(ngModel)]="store.formUsuario.nombreCompleto" required />
            </div>

            <div class="field-group">
              <label>Correo Institucional</label>
              <input type="email" name="usrCor" [(ngModel)]="store.formUsuario.correo" required />
            </div>

            <div class="field-group">
              <label>Rol</label>
              <select name="usrRol" [(ngModel)]="store.formUsuario.rol">
                <option value="ESTUDIANTE">ESTUDIANTE</option>
                <option value="RECEPCIONISTA">RECEPCIONISTA (Caja / Barra)</option>
                <option value="COCINA">COCINA (KDS)</option>
                <option value="CAFETERIA">CAFETERIA (Admin)</option>
              </select>
            </div>

            <div class="field-group">
              <label>
                Contraseña {{ store.usuarioEditandoId() ? '(dejar vacío para mantener)' : '(mín. 8 caracteres)' }}
              </label>
              <input type="password" name="usrPass" [(ngModel)]="store.formUsuario.password" />
            </div>

            <div style="display: flex; gap: 10px; margin-top: 16px;">
              <button type="submit" class="btn-emitir">GUARDAR USUARIO</button>
              <button type="button" class="tab-arc-btn" (click)="store.mostrarModalUsuario.set(false)">
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `
})
export class ConfirmacionModalesComponent {
  readonly store = inject(CafeteriaStore);
}
