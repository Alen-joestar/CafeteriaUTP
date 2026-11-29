import { HttpRequest, HttpResponse } from '@angular/common/http';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { authInterceptor } from './auth.interceptor';

describe('authInterceptor', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('no adjunta cabecera Authorization en rutas públicas (login, productos, catálogo, eventos)', () => {
    localStorage.setItem('cafeteria_session', JSON.stringify({ token: 'jwt-secreto-123' }));

    const urlsPublicas = [
      'http://localhost:8080/api/auth/login',
      'http://localhost:8080/api/productos',
      'http://localhost:8080/api/catalogo/extras',
      'http://localhost:8080/api/eventos',
      'http://localhost:8080/api/pedidos/monitor-barra'
    ];

    for (const url of urlsPublicas) {
      let reqCapturada: HttpRequest<unknown> | null = null;
      const req = new HttpRequest('GET', url);
      authInterceptor(req, (forwarded) => {
        reqCapturada = forwarded;
        return of(new HttpResponse({ status: 200 }));
      }).subscribe();

      expect(reqCapturada!.headers.has('Authorization')).toBe(false);
    }
  });

  it('adjunta cabecera Authorization Bearer en rutas protegidas (/api/pedidos, /api/preferencias/me, /api/productos/1/kardex)', () => {
    localStorage.setItem('cafeteria_session', JSON.stringify({ token: 'jwt-estudiante-456' }));

    const urlsProtegidas = [
      'http://localhost:8080/api/pedidos',
      'http://localhost:8080/api/preferencias/me',
      'http://localhost:8080/api/productos/1/kardex'
    ];

    for (const url of urlsProtegidas) {
      let reqCapturada: HttpRequest<unknown> | null = null;
      const req = new HttpRequest('GET', url);
      authInterceptor(req, (forwarded) => {
        reqCapturada = forwarded;
        return of(new HttpResponse({ status: 200 }));
      }).subscribe();

      expect(reqCapturada!.headers.get('Authorization')).toBe('Bearer jwt-estudiante-456');
    }
  });
});
