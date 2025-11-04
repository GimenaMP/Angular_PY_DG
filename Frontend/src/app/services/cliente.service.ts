import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { Cliente, Compra, EstatusCredito } from '../models/cliente.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ClienteService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/clientes`;

  constructor(private http: HttpClient) {}

  getAll(params?: { nit?: string }): Observable<Cliente[]> {
    let httpParams = new HttpParams();
    if (params?.nit) {
      httpParams = httpParams.set('nit', params.nit);
    }

    return this.http
      .get<ClienteDto[]>(`${this.baseUrl}/`, { params: httpParams })
      .pipe(map((clientes) => clientes.map((c) => this.mapCliente(c))), catchError((error) => this.handleError(error)));
  }

  getByNit(nit: string): Observable<Cliente> {
    return this.http
      .get<ClienteDto>(`${this.baseUrl}/${encodeURIComponent(nit)}/`)
      .pipe(map((cliente) => this.mapCliente(cliente)), catchError((error) => this.handleError(error)));
  }

  create(cliente: Cliente): Observable<Cliente> {
    return this.http
      .post<ClienteDto>(`${this.baseUrl}/`, this.mapClienteToPayload(cliente))
      .pipe(map((created) => this.mapCliente(created)), catchError((error) => this.handleError(error)));
  }

  update(nit: string, cliente: Cliente): Observable<Cliente> {
    return this.http
      .put<ClienteDto>(`${this.baseUrl}/${encodeURIComponent(nit)}/`, this.mapClienteToPayload(cliente))
      .pipe(map((updated) => this.mapCliente(updated)), catchError((error) => this.handleError(error)));
  }

  delete(nit: string): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/${encodeURIComponent(nit)}/`)
      .pipe(catchError((error) => this.handleError(error)));
  }

  private mapCliente(dto: ClienteDto): Cliente {
    return {
      id: dto.id,
      nit: dto.nit,
      nombre: dto.nombre,
      direccion: dto.direccion,
      correoElectronico: dto.correo_electronico,
      estatusCredito: dto.estatus_credito as EstatusCredito,
      historialCompras: dto.historial_compras?.map((compra) => this.mapCompra(compra)) ?? []
    };
  }

  private mapCompra(dto: CompraDto): Compra {
    return {
      id: dto.id,
      fecha: new Date(dto.fecha),
      total: Number(dto.total),
      productos: dto.productos ?? []
    };
  }

  private mapClienteToPayload(cliente: Cliente) {
    return {
      nit: cliente.nit,
      nombre: cliente.nombre,
      direccion: cliente.direccion,
      correo_electronico: cliente.correoElectronico,
      estatus_credito: cliente.estatusCredito
    };
  }

  private handleError(error: unknown) {
    let message = 'Error al comunicarse con el módulo de clientes';

    if (error instanceof HttpErrorResponse) {
      if (error.error?.detail) {
        message = error.error.detail;
      } else if (typeof error.error === 'object') {
        const first = Object.values(error.error)[0];
        if (Array.isArray(first) && first.length > 0) {
          message = String(first[0]);
        }
      } else if (typeof error.error === 'string') {
        const raw = error.error.trim();
        const contentType = error.headers?.get('content-type') ?? '';

        if (contentType.includes('text/html') || raw.startsWith('<!DOCTYPE') || raw.startsWith('<html')) {
          if (raw.includes('ProtectedError')) {
            message = 'No se puede eliminar el cliente porque tiene información relacionada (ventas, rutas u otros registros).';
          } else {
            message = 'El servidor devolvió un error inesperado.';
          }
        } else {
          message = raw;
        }
      } else if (error.status === 0) {
        message = 'No se pudo conectar con el servidor.';
      }
    }

    return throwError(() => new Error(message));
  }
}

interface ClienteDto {
  id?: number;
  nit: string;
  nombre: string;
  direccion: string;
  correo_electronico: string;
  estatus_credito: string;
  historial_compras?: CompraDto[];
}

interface CompraDto {
  id: number;
  fecha: string;
  total: string | number;
  productos?: string[];
}
