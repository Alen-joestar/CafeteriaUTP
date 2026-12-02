import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  ArqueoCajaResponse,
  AuditoriaPaginadaResponse,
  ExtraCatalogo,
  HistorialPaginadoResponse,
  IncidenciaItil,
  KardexProductoResponse,
  LoginResponse,
  MetricasSlmResponse,
  Pedido,
  PreferenciaUsuarioResponse,
  ProblemaKedb,
  Producto,
  ResumenClienteResponse,
  SolicitudPedidoDTO,
  Usuario
} from '../models/cafeteria.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api';

  // Pagos autorizados (firma HMAC en servidor)
  autorizarPago(metodoPago: string, monto: number): Observable<{ referenciaPago: string; metodoPago: string; estado: string }> {
    return this.http.post<{ referenciaPago: string; metodoPago: string; estado: string }>(
      `${this.baseUrl}/pagos/autorizar`,
      { metodoPago, monto }
    );
  }

  // Auth
  login(identificador: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/auth/login`, { identificador, password });
  }

  registrarEstudiante(datos: {
    codigo: string;
    correo: string;
    nombreCompleto: string;
    password: string;
  }): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.baseUrl}/auth/registro`, datos);
  }

  cambiarPasswordPropia(passwordActual: string, passwordNueva: string): Observable<{ mensaje: string }> {
    return this.http.patch<{ mensaje: string }>(`${this.baseUrl}/auth/password`, {
      passwordActual,
      passwordNueva
    });
  }

  // Preferencias por usuario en base de datos
  obtenerMisPreferencias(): Observable<PreferenciaUsuarioResponse> {
    return this.http.get<PreferenciaUsuarioResponse>(`${this.baseUrl}/preferencias/me`);
  }

  actualizarMisPreferencias(cambios: Partial<PreferenciaUsuarioResponse>): Observable<PreferenciaUsuarioResponse> {
    return this.http.put<PreferenciaUsuarioResponse>(`${this.baseUrl}/preferencias/me`, cambios);
  }

  // Productos y Catálogo
  listarExtrasCatalogo(): Observable<ExtraCatalogo[]> {
    return this.http.get<ExtraCatalogo[]>(`${this.baseUrl}/catalogo/extras`);
  }

  listarProductos(categoria?: string, disponible?: boolean): Observable<Producto[]> {
    let params = new HttpParams();
    if (categoria && categoria !== 'TODOS') {
      params = params.set('categoria', categoria);
    }
    if (disponible !== undefined) {
      params = params.set('disponible', disponible);
    }
    return this.http.get<Producto[]>(`${this.baseUrl}/productos`, { params });
  }

  crearProducto(producto: Producto): Observable<Producto> {
    return this.http.post<Producto>(`${this.baseUrl}/productos`, producto);
  }

  actualizarProducto(id: number, producto: Producto): Observable<Producto> {
    return this.http.put<Producto>(`${this.baseUrl}/productos/${id}`, producto);
  }

  eliminarProducto(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/productos/${id}`);
  }

  reabastecerStockCritico(): Observable<Producto[]> {
    return this.http.post<Producto[]>(`${this.baseUrl}/productos/reabastecer-criticos`, {});
  }

  cambiarDisponibilidadProducto(id: number, disponible: boolean): Observable<Producto> {
    return this.http.patch<Producto>(`${this.baseUrl}/productos/${id}/disponibilidad`, { disponible });
  }

  obtenerKardexProducto(productoId: number, page = 0, size = 5): Observable<KardexProductoResponse> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<KardexProductoResponse>(`${this.baseUrl}/productos/${productoId}/kardex`, {
      params
    });
  }

  // Pedidos
  obtenerEstadoCocina(): Observable<{ cocinaAbierta: boolean; motivoPausa: string }> {
    return this.http.get<{ cocinaAbierta: boolean; motivoPausa: string }>(
      `${this.baseUrl}/pedidos/estado-cocina`
    );
  }

  verificarBoletoQr(codigo: string, pin?: string): Observable<Pedido> {
    let params = new HttpParams().set('codigo', codigo);
    if (pin) {
      params = params.set('pin', pin);
    }
    return this.http.get<Pedido>(`${this.baseUrl}/pedidos/verificar-qr`, { params });
  }

  cambiarEstadoCocina(
    cocinaAbierta: boolean,
    motivoPausa?: string
  ): Observable<{ cocinaAbierta: boolean; motivoPausa: string }> {
    return this.http.patch<{ cocinaAbierta: boolean; motivoPausa: string }>(
      `${this.baseUrl}/pedidos/estado-cocina`,
      { cocinaAbierta, motivoPausa }
    );
  }
  listarMonitorBarra(): Observable<
    { id: number; codigo: string; nombreCliente: string; codigoCliente: string; horarioRecojo: string }[]
  > {
    return this.http.get<
      { id: number; codigo: string; nombreCliente: string; codigoCliente: string; horarioRecojo: string }[]
    >(`${this.baseUrl}/pedidos/monitor-barra`);
  }

  listarPedidos(estado?: string, vista?: string): Observable<Pedido[]> {
    let params = new HttpParams();
    if (estado && estado !== 'TODOS') {
      params = params.set('estado', estado);
    }
    if (vista) {
      params = params.set('vista', vista);
    }
    return this.http.get<Pedido[]>(`${this.baseUrl}/pedidos`, { params });
  }

  listarHistorialPaginado(page = 0, size = 10, estado?: string): Observable<HistorialPaginadoResponse> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (estado && estado !== 'TODOS') {
      params = params.set('estado', estado);
    }
    return this.http.get<HistorialPaginadoResponse>(`${this.baseUrl}/pedidos/historial`, { params });
  }

  obtenerResumenCliente(): Observable<ResumenClienteResponse> {
    return this.http.get<ResumenClienteResponse>(`${this.baseUrl}/pedidos/resumen-cliente`);
  }

  crearPedido(dto: SolicitudPedidoDTO): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.baseUrl}/pedidos`, dto);
  }

  cambiarEstadoPedido(
    id: number,
    cambios: { estado?: string; estadoPago?: string; motivoCancelacion?: string }
  ): Observable<Pedido> {
    return this.http.patch<Pedido>(`${this.baseUrl}/pedidos/${id}/estado`, cambios);
  }

  calificarPedido(id: number, calificacion: number): Observable<Pedido> {
    return this.http.patch<Pedido>(`${this.baseUrl}/pedidos/${id}/calificar`, { calificacion });
  }

  reportarIncidencia(id: number, tipo: string, detalle: string): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.baseUrl}/pedidos/${id}/incidencia`, { tipo, detalle });
  }

  resolverIncidencia(id: number, respuesta: string): Observable<Pedido> {
    return this.http.patch<Pedido>(`${this.baseUrl}/pedidos/${id}/incidencia/resolver`, {
      respuesta
    });
  }

  validarEntregaPorPinOCodigo(codigoOPin: string): Observable<Pedido> {
    return this.http.post<Pedido>(`${this.baseUrl}/pedidos/validar-entrega`, { codigoOPin });
  }

  eliminarPedido(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/pedidos/${id}`);
  }

  obtenerRecaudacion(fecha?: string): Observable<ArqueoCajaResponse> {
    let params = new HttpParams();
    if (fecha) {
      params = params.set('fecha', fecha);
    }
    return this.http.get<ArqueoCajaResponse>(
      `${this.baseUrl}/pedidos/recaudacion`,
      { params }
    );
  }

  // Usuarios
  listarUsuarios(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(`${this.baseUrl}/usuarios`);
  }

  crearUsuario(usuario: Usuario): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.baseUrl}/usuarios`, usuario);
  }

  actualizarUsuario(id: number, usuario: Usuario): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.baseUrl}/usuarios/${id}`, usuario);
  }

  eliminarUsuario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/usuarios/${id}`);
  }

  // ITIL 4: SLM, Incidentes P1-P4, Problemas KEDB y Auditoría
  obtenerMetricasItil(desde?: string, hasta?: string): Observable<MetricasSlmResponse> {
    let params = new HttpParams();
    if (desde) params = params.set('desde', desde);
    if (hasta) params = params.set('hasta', hasta);
    return this.http.get<MetricasSlmResponse>(`${this.baseUrl}/itil/metricas`, { params });
  }

  listarIncidenciasItil(filtros?: {
    categoria?: string;
    estado?: string;
    prioridad?: string;
  }): Observable<IncidenciaItil[]> {
    let params = new HttpParams();
    if (filtros?.categoria && filtros.categoria !== 'TODOS') params = params.set('categoria', filtros.categoria);
    if (filtros?.estado && filtros.estado !== 'TODOS') params = params.set('estado', filtros.estado);
    if (filtros?.prioridad && filtros.prioridad !== 'TODOS') params = params.set('prioridad', filtros.prioridad);
    return this.http.get<IncidenciaItil[]>(`${this.baseUrl}/itil/incidencias`, { params });
  }

  crearIncidenciaItil(datos: {
    pedidoId?: number | null;
    categoriaTicket: 'INCIDENTE' | 'SOLICITUD_SERVICIO';
    tipo: string;
    detalle: string;
    impacto: string;
    urgencia: string;
  }): Observable<IncidenciaItil> {
    return this.http.post<IncidenciaItil>(`${this.baseUrl}/itil/incidencias`, datos);
  }

  actualizarIncidenciaItil(
    id: number,
    cambios: { estado?: string; respuesta?: string; problemaId?: number | null }
  ): Observable<IncidenciaItil> {
    return this.http.patch<IncidenciaItil>(`${this.baseUrl}/itil/incidencias/${id}`, cambios);
  }

  listarProblemasKedb(): Observable<ProblemaKedb[]> {
    return this.http.get<ProblemaKedb[]>(`${this.baseUrl}/itil/problemas`);
  }

  crearProblemaKedb(datos: {
    titulo: string;
    tipoIncidenteRelacionado: string;
    causaRaiz: string;
    workaround: string;
  }): Observable<ProblemaKedb> {
    return this.http.post<ProblemaKedb>(`${this.baseUrl}/itil/problemas`, datos);
  }

  actualizarProblemaKedb(
    id: number,
    cambios: { estado?: string; causaRaiz?: string; workaround?: string }
  ): Observable<ProblemaKedb> {
    return this.http.patch<ProblemaKedb>(`${this.baseUrl}/itil/problemas/${id}`, cambios);
  }

  listarAuditoriaItil(page = 0, size = 20, entidad?: string): Observable<AuditoriaPaginadaResponse> {
    let params = new HttpParams().set('page', page).set('size', size);
    if (entidad && entidad !== 'TODOS') params = params.set('entidad', entidad);
    return this.http.get<AuditoriaPaginadaResponse>(`${this.baseUrl}/itil/auditoria`, { params });
  }
}
