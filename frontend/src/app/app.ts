import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, ViewEncapsulation, inject } from '@angular/core';
import { AdminPanelComponent } from './components/admin/admin-panel.component';
import { BarraMonitorComponent } from './components/barra-monitor/barra-monitor.component';
import { CatalogoComponent } from './components/catalogo/catalogo.component';
import { MisPedidosComponent } from './components/mis-pedidos/mis-pedidos.component';
import { AuthModalComponent } from './components/modales/auth-modal.component';
import { BoletaModalComponent } from './components/modales/boleta-modal.component';
import { ConfirmacionModalesComponent } from './components/modales/confirmacion-modales.component';
import { PasarelaModalComponent } from './components/modales/pasarela-modal.component';
import { PerfilModalComponent } from './components/modales/perfil-modal.component';
import { QrModalesComponent } from './components/modales/qr-modales.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { TicketDockComponent } from './components/ticket-dock/ticket-dock.component';
import { CafeteriaStore } from './state/cafeteria.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    SidebarComponent,
    BarraMonitorComponent,
    CatalogoComponent,
    MisPedidosComponent,
    AdminPanelComponent,
    TicketDockComponent,
    PasarelaModalComponent,
    QrModalesComponent,
    BoletaModalComponent,
    PerfilModalComponent,
    AuthModalComponent,
    ConfirmacionModalesComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
  encapsulation: ViewEncapsulation.None,
  host: {
    '(document:keydown.escape)': 'store.cerrarModalActivoPorTeclaEscape()'
  }
})
export class App implements OnInit, OnDestroy {
  readonly store = inject(CafeteriaStore);

  ngOnInit(): void {
    this.store.inicializarApp();
  }

  ngOnDestroy(): void {
    this.store.detenerApp();
  }
}
