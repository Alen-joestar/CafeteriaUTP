import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

export type TipoEventoSse =
  | 'conectado'
  | 'pedido-creado'
  | 'pedido-actualizado'
  | 'cocina-cambiada'
  | 'productos-cambiados'
  | 'incidencia-actualizada';

export interface EventoSse {
  tipo: TipoEventoSse;
  datos: Record<string, unknown>;
}

@Injectable({ providedIn: 'root' })
export class EventosService {
  private readonly streamUrl = '/api/eventos';
  private eventSource: EventSource | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  readonly conectado = signal(false);
  readonly eventos$ = new Subject<EventoSse>();

  conectar(): void {
    if (typeof EventSource === 'undefined' || this.eventSource) {
      return;
    }
    try {
      const es = new EventSource(this.streamUrl);
      this.eventSource = es;

      es.onopen = () => {
        this.conectado.set(true);
      };

      const tipos: TipoEventoSse[] = [
        'conectado',
        'pedido-creado',
        'pedido-actualizado',
        'cocina-cambiada',
        'productos-cambiados',
        'incidencia-actualizada'
      ];

      for (const tipo of tipos) {
        es.addEventListener(tipo, (ev: MessageEvent) => {
          this.conectado.set(true);
          let parsed: Record<string, unknown> = {};
          if (ev.data) {
            try {
              parsed = JSON.parse(ev.data);
            } catch {
              parsed = {};
            }
          }
          this.eventos$.next({ tipo, datos: parsed });
        });
      }

      es.onerror = () => {
        this.conectado.set(false);
        this.cerrarEventSource();
        this.programarReconexion();
      };
    } catch {
      this.conectado.set(false);
      this.programarReconexion();
    }
  }

  desconectar(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.cerrarEventSource();
    this.conectado.set(false);
  }

  private cerrarEventSource(): void {
    if (this.eventSource) {
      try {
        this.eventSource.close();
      } catch {
        // ignore
      }
      this.eventSource = null;
    }
  }

  private programarReconexion(): void {
    if (this.reconnectTimer) {
      return;
    }
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.conectar();
    }, 5000);
  }
}
