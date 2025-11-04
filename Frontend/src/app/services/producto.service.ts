import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { Producto, Presentacion } from '../models/producto.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ProductoService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/productos`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Producto[]> {
    return this.http
      .get<ProductoDto[]>(`${this.baseUrl}/`)
      .pipe(map((productos) => productos.map((p) => this.mapProducto(p))), catchError((error) => this.handleError(error)));
  }

  getByCodigo(codigo: string | number): Observable<Producto> {
    const pk = this.encodePk(codigo);
    return this.http
      .get<ProductoDto>(`${this.baseUrl}/${pk}/`)
      .pipe(map((producto) => this.mapProducto(producto)), catchError((error) => this.handleError(error)));
  }

  create(producto: Producto): Observable<Producto> {
    return this.http
      .post<ProductoDto>(`${this.baseUrl}/`, this.mapProductoToPayload(producto))
      .pipe(map((created) => this.mapProducto(created)), catchError((error) => this.handleError(error)));
  }

  update(codigo: string | number, producto: Producto): Observable<Producto> {
    const pk = this.encodePk(codigo);
    return this.http
      .put<ProductoDto>(`${this.baseUrl}/${pk}/`, this.mapProductoToPayload(producto))
      .pipe(map((updated) => this.mapProducto(updated)), catchError((error) => this.handleError(error)));
  }

  delete(codigo: string | number): Observable<void> {
    const pk = this.encodePk(codigo);
    return this.http
      .delete<void>(`${this.baseUrl}/${pk}/`)
      .pipe(catchError((error) => this.handleError(error)));
  }

  private mapProducto(dto: ProductoDto): Producto {
    return {
      id: dto.id,
      codigo: dto.codigo,
      descripcion: dto.descripcion,
      color: dto.color,
      precioUnitario: Number(dto.precio_unitario),
      presentacion: this.mapPresentacionFromDto(dto.presentacion_id ?? dto.presentacion)
    };
  }

  private mapProductoToPayload(producto: Producto) {
    return {
      codigo: producto.codigo,
      descripcion: producto.descripcion,
      color: producto.color,
      precio_unitario: producto.precioUnitario,
      presentacion_id: this.mapPresentacionToDto(producto.presentacion)
    };
  }

  private mapPresentacionFromDto(value?: string): Presentacion {
    switch ((value ?? '').toUpperCase()) {
      case 'DOCENA':
        return 'docena';
      default:
        return 'individual';
    }
  }

  private mapPresentacionToDto(presentacion: Presentacion): 'DOCENA' | 'INDIVIDUAL' {
    return presentacion === 'docena' ? 'DOCENA' : 'INDIVIDUAL';
  }

  private encodePk(value: string | number): string {
    return encodeURIComponent(String(value));
  }

  private handleError(error: unknown) {
    let message = 'Error al comunicarse con el módulo de productos';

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
            message = 'No se puede eliminar el producto porque está asociado a otros registros (ventas, rutas u operaciones).';
          } else {
            message = 'El servidor devolvió un error inesperado.';
          }
        } else {
          message = raw;
        }
      } else if (error.status === 404) {
        message = 'El producto no existe o ya fue eliminado.';
      } else if (error.status === 0) {
        message = 'No se pudo conectar con el servidor.';
      }
    }

    return throwError(() => new Error(message));
  }
}

interface ProductoDto {
  id: number;
  codigo: string;
  descripcion: string;
  color: string;
  precio_unitario: string | number;
  presentacion_id?: string;
  presentacion?: string;
}
