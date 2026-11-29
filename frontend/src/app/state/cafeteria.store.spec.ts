import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { Producto } from '../models/cafeteria.models';
import { ApiService } from '../services/api.service';
import { EventosService } from '../services/eventos.service';
import { CafeteriaStore } from './cafeteria.store';

describe('CafeteriaStore', () => {
  let store: CafeteriaStore;

  const mockApi = {
    listarProductos: () => of([]),
    listarExtrasCatalogo: () => of([]),
    listarMonitorBarra: () => of([]),
    obtenerEstadoCocina: () => of({ cocinaAbierta: true, motivoPausa: '' }),
    obtenerMisPreferencias: () =>
      of({ usuarioId: 1, favoritosIds: [], metodoPago: 'YAPE', cremaFavorita: '' }),
    actualizarMisPreferencias: (cambios: unknown) => of(cambios)
  };

  const mockEventos = {
    conectado: () => false,
    conectar: () => {},
    desconectar: () => {}
  };

  const sandwich: Producto = {
    id: 10,
    nombre: 'Pan con chicharrón',
    descripcion: 'Con camote y zarza',
    precio: 8.5,
    categoria: 'SANDWICH',
    disponible: true,
    stock: 3
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        CafeteriaStore,
        { provide: ApiService, useValue: mockApi },
        { provide: EventosService, useValue: mockEventos }
      ]
    });
    store = TestBed.inject(CafeteriaStore);
  });

  it('agrega productos al carrito, respeta el tope de stock y recalcula el total', () => {
    store.agregarAlCarrito(sandwich);
    expect(store.totalItemsCarrito()).toBe(1);
    expect(store.totalMontoCarrito()).toBe(8.5);

    store.agregarAlCarrito(sandwich);
    store.agregarAlCarrito(sandwich);
    expect(store.totalItemsCarrito()).toBe(3);

    // Intento de superar el stock disponible (3)
    store.agregarAlCarrito(sandwich);
    expect(store.totalItemsCarrito()).toBe(3);
    expect(store.notificacion()?.tipo).toBe('error');
  });

  it('permite quitar un plato del ticket y restaurarlo con Deshacer', () => {
    store.agregarAlCarrito(sandwich);
    expect(store.carrito().length).toBe(1);

    store.cambiarCantidadCarrito(sandwich.id, -1);
    expect(store.carrito().length).toBe(0);
    expect(store.notificacion()?.puedeDeshacer).toBe(true);

    store.deshacerEliminacionCarrito();
    expect(store.carrito().length).toBe(1);
    expect(store.carrito()[0].producto.nombre).toBe('Pan con chicharrón');
  });

  it('cierra el modal o panel activo al invocar cerrarModalActivoPorTeclaEscape', () => {
    store.mostrarModalAuth.set(true);
    store.cerrarModalActivoPorTeclaEscape();
    expect(store.mostrarModalAuth()).toBe(false);

    store.mostrarCarrito.set(true);
    store.cerrarModalActivoPorTeclaEscape();
    expect(store.mostrarCarrito()).toBe(false);
  });
});
