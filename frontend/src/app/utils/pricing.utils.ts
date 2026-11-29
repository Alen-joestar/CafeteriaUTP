import { ExtraCatalogo, ItemCarrito, Pedido, Producto } from '../models/cafeteria.models';

export type GrupoCategoria = 'SALADO' | 'BEBIDAS' | 'ENDULZATE';

export function obtenerGruposCategorias(carrito: ItemCarrito[]): Set<GrupoCategoria> {
  const grupos = new Set<GrupoCategoria>();
  for (const item of carrito) {
    const cat = (item.producto.categoria || '').toUpperCase();
    if (cat === 'SANDWICH' || cat === 'ANTOJITOS') {
      grupos.add('SALADO');
    } else if (cat === 'BEBIDAS') {
      grupos.add('BEBIDAS');
    } else if (cat === 'ENDULZATE') {
      grupos.add('ENDULZATE');
    }
  }
  return grupos;
}

export function calcularDescuentoCombo(carrito: ItemCarrito[]): number {
  if (carrito.length === 0) return 0;
  const grupos = obtenerGruposCategorias(carrito);
  if (grupos.has('SALADO') && grupos.has('BEBIDAS') && grupos.has('ENDULZATE')) {
    return 2.0;
  }
  if (grupos.has('SALADO') && grupos.has('BEBIDAS')) {
    return 1.0;
  }
  return 0;
}

export function sugerenciaCombo(carrito: ItemCarrito[]): string {
  if (carrito.length === 0) return '';
  const grupos = obtenerGruposCategorias(carrito);
  if (grupos.has('SALADO') && !grupos.has('BEBIDAS')) {
    return 'Combo UTP: Agrega una Bebida y obtén -S/ 1.00 de descuento';
  }
  if (!grupos.has('SALADO') && grupos.has('BEBIDAS')) {
    return 'Combo UTP: Agrega un Sándwich o Antojito y obtén -S/ 1.00';
  }
  if (grupos.has('SALADO') && grupos.has('BEBIDAS') && !grupos.has('ENDULZATE')) {
    return '¡Combo Dúo activo (-S/ 1.00)! Agrega un Postre para Combo Full (-S/ 2.00)';
  }
  if (grupos.has('SALADO') && grupos.has('BEBIDAS') && grupos.has('ENDULZATE')) {
    return '¡Combo Full Universitario UTP activo (-S/ 2.00)!';
  }
  return '';
}

export function calcularMontoExtras(
  carrito: ItemCarrito[],
  extrasSeleccionados: string[],
  extrasDisponibles: ExtraCatalogo[]
): number {
  if (carrito.length === 0) return 0;
  return extrasDisponibles
    .filter((e) => extrasSeleccionados.includes(e.id))
    .reduce((acc, e) => acc + e.precio, 0);
}

export function calcularTotalCarrito(
  carrito: ItemCarrito[],
  montoExtras: number,
  descuentoCombo: number,
  descuentoPuntos: number
): number {
  const base = carrito.reduce((acc, item) => acc + item.producto.precio * item.cantidad, 0);
  return Math.max(0, base + montoExtras - descuentoCombo - descuentoPuntos);
}

export function calcularSla(
  ped: Pedido,
  ahoraMs: number = Date.now()
): { minutos: number; color: string; fondo: string; etiqueta: string; vencido: boolean } {
  let min = 0;
  if (ped.fechaRegistro) {
    const iso = ped.fechaRegistro.replace(' ', 'T');
    const ts = Date.parse(iso);
    if (!isNaN(ts)) {
      min = Math.max(0, Math.floor((ahoraMs - ts) / 60000));
    }
  }
  if (min < 5) {
    return {
      minutos: min,
      color: 'var(--green-ink)',
      fondo: 'var(--green-soft)',
      etiqueta: `SLA EN TIEMPO · ${min}m`,
      vencido: false
    };
  }
  if (min <= 10) {
    return {
      minutos: min,
      color: 'var(--amber-ink)',
      fondo: 'var(--amber-soft)',
      etiqueta: `SLA POR VENCER · ${min}m`,
      vencido: false
    };
  }
  return {
    minutos: min,
    color: 'var(--utp-red)',
    fondo: 'var(--utp-red-soft)',
    etiqueta: `¡SLA VENCIDO · PRIORIDAD! (${min}m)`,
    vencido: true
  };
}

export function obtenerEtiquetaNutricionalPlato(p: Producto): string {
  const n = (p.nombre || '').toLowerCase();
  if (n.includes('pollo al horno')) return '340 kcal · Alto en proteína · Horneado';
  if (n.includes('pan con pollo')) return '360 kcal · Proteína magra · Contiene gluten';
  if (n.includes('hamburguesa')) return '520 kcal · Carne 100% res · Recién hecho';
  if (n.includes('chicharrón') || n.includes('chicharron')) return '580 kcal · Tradicional · Sin conservantes';
  if (n.includes('papa rellena')) return '410 kcal · Relleno casero · Contiene huevo';
  if (n.includes('empanada')) return '310 kcal · Masa horneada · Contiene gluten';
  if (n.includes('alitas')) return '540 kcal · Proteína crocante · Porción completa';
  if (n.includes('café') || n.includes('cafe')) return '15 kcal · 100% Grano pasado · Antioxidante';
  if (n.includes('refresco')) return '90 kcal · Fruta natural · Vitamina C';
  if (n.includes('alfajor')) return '280 kcal · Contiene lácteos y gluten';
  if (n.includes('mazamorra')) return '240 kcal · Maíz morado natural · Sin lácteos';
  return '290 kcal · Preparación fresca del día';
}
