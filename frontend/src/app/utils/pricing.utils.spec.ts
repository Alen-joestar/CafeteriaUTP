import { describe, expect, it } from 'vitest';
import { ExtraCatalogo, ItemCarrito, Pedido, Producto } from '../models/cafeteria.models';
import {
  calcularDescuentoCombo,
  calcularMontoExtras,
  calcularSla,
  calcularTotalCarrito,
  obtenerEtiquetaNutricionalPlato,
  obtenerGruposCategorias,
  sugerenciaCombo
} from './pricing.utils';

const prodSandwich: Producto = {
  id: 1,
  nombre: 'Pan con pollo',
  descripcion: 'Pollo deshilachado',
  precio: 5.0,
  categoria: 'SANDWICH',
  disponible: true,
  stock: 20
};

const prodBebida: Producto = {
  id: 2,
  nombre: 'Café pasado',
  descripcion: 'Grano tostado',
  precio: 3.0,
  categoria: 'BEBIDAS',
  disponible: true,
  stock: 20
};

const prodPostre: Producto = {
  id: 3,
  nombre: 'Alfajor artesanal',
  descripcion: 'Con manjar',
  precio: 2.5,
  categoria: 'ENDULZATE',
  disponible: true,
  stock: 15
};

describe('pricing.utils', () => {
  it('identifica grupos de categorías y calcula Combo Dúo (-S/ 1.00) y Combo Full (-S/ 2.00)', () => {
    const carritoSoloSalado: ItemCarrito[] = [{ producto: prodSandwich, cantidad: 1 }];
    expect(obtenerGruposCategorias(carritoSoloSalado).has('SALADO')).toBe(true);
    expect(calcularDescuentoCombo(carritoSoloSalado)).toBe(0);
    expect(sugerenciaCombo(carritoSoloSalado)).toContain('Agrega una Bebida');

    const carritoDuo: ItemCarrito[] = [
      { producto: prodSandwich, cantidad: 1 },
      { producto: prodBebida, cantidad: 1 }
    ];
    expect(calcularDescuentoCombo(carritoDuo)).toBe(1.0);
    expect(sugerenciaCombo(carritoDuo)).toContain('Combo Dúo activo');

    const carritoFull: ItemCarrito[] = [
      { producto: prodSandwich, cantidad: 1 },
      { producto: prodBebida, cantidad: 1 },
      { producto: prodPostre, cantidad: 1 }
    ];
    expect(calcularDescuentoCombo(carritoFull)).toBe(2.0);
    expect(sugerenciaCombo(carritoFull)).toContain('Combo Full Universitario UTP activo');
  });

  it('calcula monto de adicionales filtrando solo los disponibles y garantiza total >= 0', () => {
    const carrito: ItemCarrito[] = [{ producto: prodSandwich, cantidad: 2 }]; // base = 10.0
    const extrasDisponibles: ExtraCatalogo[] = [
      { id: 'QUESO', grupo: 'SALADO', nombre: '+Queso fundido', precio: 1.5 },
      { id: 'HUEVO', grupo: 'SALADO', nombre: '+Huevo frito', precio: 1.5 }
    ];

    const montoExtras = calcularMontoExtras(carrito, ['QUESO', 'SHOT_CAFE'], extrasDisponibles);
    expect(montoExtras).toBe(1.5);

    const total = calcularTotalCarrito(carrito, montoExtras, 1.0, 2.0);
    expect(total).toBe(8.5); // 10 + 1.5 - 1.0 - 2.0

    // Si los descuentos superan la base, nunca devuelve negativo
    expect(calcularTotalCarrito([], 0, 2.0, 2.0)).toBe(0);
  });

  it('clasifica el semáforo SLA en verde (<5m), ámbar (5-10m) y rojo (>10m)', () => {
    const baseMs = Date.parse('2026-11-28T14:00:00');
    const ped = { id: 1, codigo: 'CAF-01', fechaRegistro: '2026-11-28 14:00' } as Pedido;

    const slaVerde = calcularSla(ped, baseMs + 3 * 60000);
    expect(slaVerde.minutos).toBe(3);
    expect(slaVerde.vencido).toBe(false);
    expect(slaVerde.etiqueta).toContain('SLA EN TIEMPO');

    const slaAmbar = calcularSla(ped, baseMs + 8 * 60000);
    expect(slaAmbar.minutos).toBe(8);
    expect(slaAmbar.vencido).toBe(false);
    expect(slaAmbar.etiqueta).toContain('SLA POR VENCER');

    const slaRojo = calcularSla(ped, baseMs + 15 * 60000);
    expect(slaRojo.minutos).toBe(15);
    expect(slaRojo.vencido).toBe(true);
    expect(slaRojo.etiqueta).toContain('SLA VENCIDO');
  });

  it('devuelve etiquetas nutricionales acordes al nombre del plato', () => {
    expect(obtenerEtiquetaNutricionalPlato(prodSandwich)).toContain('360 kcal');
    expect(obtenerEtiquetaNutricionalPlato(prodBebida)).toContain('15 kcal');
  });
});
