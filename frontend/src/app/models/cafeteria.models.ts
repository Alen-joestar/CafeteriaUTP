export interface Producto {
  id?: number;
  nombre: string;
  descripcion: string;
  precio: number;
  categoria: string;
  disponible: boolean;
  imagenUrl?: string;
  stock?: number | null;
}

export interface Usuario {
  id?: number;
  codigo: string;
  correo: string;
  nombreCompleto: string;
  password?: string;
  rol: 'ESTUDIANTE' | 'RECEPCIONISTA' | 'COCINA' | 'CAFETERIA' | string;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  usuarioId: number;
  codigo: string;
  correo: string;
  nombreCompleto: string;
  rol: 'ESTUDIANTE' | 'RECEPCIONISTA' | 'COCINA' | 'CAFETERIA' | string;
}

export interface DetallePedido {
  id?: number;
  productoId: number;
  nombreProducto: string;
  cantidad: number;
  precioUnitario: number;
  subtotal: number;
}

export interface Pedido {
  id: number;
  codigo: string;
  clienteId: number;
  nombreCliente?: string;
  codigoCliente?: string;
  mensaje?: string;
  total: number;
  estado: 'NUEVO' | 'EN_PREPARACION' | 'LISTO' | 'ENTREGADO' | 'CANCELADO' | string;
  fechaRegistro: string;
  metodoPago: 'YAPE' | 'PLIN' | 'TARJETA' | string;
  estadoPago: 'PENDIENTE' | 'PAGADO' | 'RECHAZADO' | string;
  referenciaPago?: string;
  pinEntrega?: string;
  horarioRecojo?: string;
  cremasYExtras?: string;
  montoExtras?: number;
  descuentoCombo?: number;
  descuentoPuntos?: number;
  motivoCancelacion?: string;
  calificacion?: number;
  incidenciaTipo?: string;
  incidenciaDetalle?: string;
  incidenciaEstado?: 'ABIERTA' | 'RESUELTA' | string;
  incidenciaRespuesta?: string;
  incidenciaFecha?: string;
  items: DetallePedido[];
}

export interface ExtraCatalogo {
  id: string;
  grupo: 'SALADO' | 'BEBIDAS' | 'ENDULZATE';
  nombre: string;
  precio: number;
}

export interface SolicitudPedidoDTO {
  clienteId?: number;
  mensaje?: string;
  metodoPago: string;
  referenciaPago?: string;
  estado?: string;
  horarioRecojo?: string;
  cremasYExtras?: string;
  extrasIds?: string[];
  montoExtras?: number;
  descuentoCombo?: number;
  descuentoPuntos?: number;
  items: { productoId: number; cantidad: number }[];
}

export interface ItemCarrito {
  producto: Producto;
  cantidad: number;
}

export interface PreferenciaUsuarioResponse {
  usuarioId: number;
  favoritosIds: number[];
  metodoPago: string;
  cremaFavorita: string;
  tema?: string;
  onboardingVisto?: boolean;
}

export interface HistorialPaginadoResponse {
  content: Pedido[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasMore: boolean;
}

export interface ResumenClienteResponse {
  puntosDisponibles: number;
  entregados: number;
  ahorroTotal: number;
  platoMasPedido: { nombre: string; cantidad: number; productoId?: number } | null;
}

export interface KardexMovimiento {
  codigo: string;
  fecha: string;
  estado: string;
  cantidad: number;
  cliente: string;
}

export interface KardexProductoResponse {
  productoId: number;
  nombre: string;
  stockActual?: number | null;
  enCurso: number;
  entregadas: number;
  recaudado: number;
  devueltasCanceladas: number;
  totalMovimientos: number;
  page: number;
  size: number;
  hasMore: boolean;
  movimientos: KardexMovimiento[];
}

export interface ArqueoCajaResponse {
  fecha: string;
  totalRecaudado: number;
  totalYape?: number;
  totalPlin?: number;
  totalTarjeta?: number;
  cantidadEntregados?: number;
  promedioCalificacion?: number;
  totalCalificaciones?: number;
  topPlatos?: { nombre: string; cantidad: number; recaudado: number }[];
}

export interface IncidenciaItil {
  id: number;
  codigo: string;
  pedidoId?: number | null;
  codigoPedido?: string | null;
  reportanteId: number;
  nombreReportante?: string;
  codigoReportante?: string;
  problemaId?: number | null;
  codigoProblema?: string | null;
  workaroundSugerido?: string | null;
  categoriaTicket: 'INCIDENTE' | 'SOLICITUD_SERVICIO' | string;
  tipo: string;
  detalle: string;
  impacto: 'ALTO' | 'MEDIO' | 'BAJO' | string;
  urgencia: 'ALTA' | 'MEDIA' | 'BAJA' | string;
  prioridad: 'P1' | 'P2' | 'P3' | 'P4' | string;
  estado: 'ABIERTA' | 'EN_INVESTIGACION' | 'ESCALADA' | 'RESUELTA' | 'CERRADA' | string;
  respuesta?: string | null;
  slaObjetivoMin: number;
  fechaCreacion: string;
  fechaResolucion?: string | null;
  mttrMinutos?: number | null;
  slaCumplido?: boolean | null;
}

export interface ProblemaKedb {
  id: number;
  codigo: string;
  titulo: string;
  tipoIncidenteRelacionado: string;
  causaRaiz?: string;
  workaround: string;
  estado: 'ABIERTO' | 'ERROR_CONOCIDO' | 'RESUELTO' | string;
  fechaCreacion: string;
}

export interface MetricasSlmResponse {
  desde: string;
  hasta: string;
  metaSlaPreparacionMin: number;
  totalPedidos: number;
  pedidosEntregados: number;
  pedidosCancelados: number;
  pedidosMedidosSla: number;
  slaPreparacionPct: number;
  tiempoPromedioCocinaMin: number;
  leadTimePromedioMin: number;
  tasaCancelacionPct: number;
  csatPromedio: number;
  totalCalificaciones: number;
  disponibilidadServicioPct: number;
  totalTickets: number;
  ticketsAbiertos: number;
  ticketsResueltos: number;
  mttrPromedioMin: number;
  slaIncidentesPct: number;
  ticketsPorPrioridad: Record<string, { total: number; resueltos: number; cumplenSla: number }>;
}

export interface AuditoriaEventoItem {
  id: number;
  fecha: string;
  usuarioCodigo: string;
  entidad: string;
  entidadId?: number | null;
  accion: string;
  detalle?: string;
}

export interface AuditoriaPaginadaResponse {
  content: AuditoriaEventoItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasMore: boolean;
}
