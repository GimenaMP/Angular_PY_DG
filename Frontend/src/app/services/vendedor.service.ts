import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { Vendedor, RegistroVisita, AsignacionRuta, ProductoEntregado } from '../models/vendedor.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class VendedorService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/vendedores`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Vendedor[]> {
    return this.http
      .get<VendedorDto[]>(`${this.baseUrl}/`)
      .pipe(map((vendedores) => vendedores.map((v) => this.mapVendedor(v))), catchError((error) => this.handleError(error)));
  }

  getByDpi(dpi: string | number): Observable<Vendedor> {
    const pk = this.encodePk(dpi);
    return this.http
      .get<VendedorDto>(`${this.baseUrl}/${pk}/`)
      .pipe(map((v) => this.mapVendedor(v)), catchError((error) => this.handleError(error)));
  }

  create(vendedor: Vendedor): Observable<Vendedor> {
    return this.http
      .post<VendedorDto>(`${this.baseUrl}/`, this.mapVendedorToPayload(vendedor))
      .pipe(map((created) => this.mapVendedor(created)), catchError((error) => this.handleError(error)));
  }

  update(dpi: string | number, vendedor: Vendedor): Observable<Vendedor> {
    const pk = this.encodePk(dpi);
    return this.http
      .put<VendedorDto>(`${this.baseUrl}/${pk}/`, this.mapVendedorToPayload(vendedor))
      .pipe(map((updated) => this.mapVendedor(updated)), catchError((error) => this.handleError(error)));
  }

  delete(dpi: string | number): Observable<void> {
    const pk = this.encodePk(dpi);
    return this.http
      .delete<void>(`${this.baseUrl}/${pk}/`)
      .pipe(catchError((error) => this.handleError(error)));
  }

  registrarVisita(vendedorId: number, visita: RegistroVisita): Observable<RegistroVisita> {
    return this.http
      .post<RegistroVisitaDto>(`${this.baseUrl}/${vendedorId}/visitas/`, this.mapVisitaToPayload(visita))
      .pipe(map((dto) => this.mapVisita(dto)), catchError((error) => this.handleError(error)));
  }

  getVisitasByVendedor(vendedorId: number): Observable<RegistroVisita[]> {
    return this.http
      .get<RegistroVisitaDto[]>(`${this.baseUrl}/${vendedorId}/visitas/`)
      .pipe(map((visitas) => visitas.map((v) => this.mapVisita(v))), catchError((error) => this.handleError(error)));
  }

  private mapVendedor(dto: VendedorDto): Vendedor {
    const porcentaje = Number(dto.nivel_exito_porcent ?? 0);

    return {
      id: dto.id,
      nombre: dto.nombre,
      dpi: dto.dpi,
      correoElectronico: dto.correo_electronico,
      telefono: dto.telefono,
      nivelExito: this.mapNivelFromPercent(porcentaje),
      sueldo: Number(dto.sueldo),
      nivelExitoPorcentaje: porcentaje,
      historialRutas: dto.historial_rutas?.map((registro) => this.mapAsignacion(registro)) ?? []
    };
  }

  private mapVendedorToPayload(vendedor: Vendedor) {
    return {
      nombre: vendedor.nombre,
      dpi: vendedor.dpi,
      correo_electronico: vendedor.correoElectronico,
      telefono: vendedor.telefono,
      nivel_exito_porcent: vendedor.nivelExitoPorcentaje ?? this.mapNivelToPercent(vendedor.nivelExito),
      sueldo: vendedor.sueldo
    };
  }

  private mapAsignacion(dto: AsignacionRutaDto): AsignacionRuta {
    return {
      id: dto.id,
      rutaId: dto.ruta_id,
      rutaNombre: dto.ruta_nombre,
      fechaAsignacion: new Date(dto.fecha_asignacion),
      fechaFinalizacion: dto.fecha_finalizacion ? new Date(dto.fecha_finalizacion) : undefined,
      nivelExitoAlcanzado: this.mapNivelFromPercent(Number(dto.nivel_exito_porcent ?? 0))
    };
  }

  private mapVisita(dto: RegistroVisitaDto): RegistroVisita {
    return {
      id: dto.id,
      vendedorId: dto.vendedor_id,
      clienteId: dto.cliente_id,
      clienteNombre: dto.cliente_nombre,
      fecha: new Date(dto.fecha),
      resultado: dto.resultado as RegistroVisita['resultado'],
      productosEntregados: dto.productos_entregados?.map((producto) => this.mapProductoEntregado(producto)),
      evidenciaFoto: dto.evidencia_foto ?? undefined,
      notas: dto.notas ?? undefined
    };
  }

  private mapProductoEntregado(dto: ProductoEntregadoDto): ProductoEntregado {
    return {
      productoId: dto.producto_id,
      productoNombre: dto.producto_nombre,
      cantidad: dto.cantidad
    };
  }

  private mapVisitaToPayload(visita: RegistroVisita) {
    return {
      cliente_id: visita.clienteId,
      resultado: visita.resultado,
      fecha: visita.fecha instanceof Date ? visita.fecha.toISOString() : visita.fecha,
      productos_entregados: visita.productosEntregados?.map((producto) => ({
        producto_id: producto.productoId,
        cantidad: producto.cantidad
      })),
      evidencia_foto: visita.evidenciaFoto ?? null,
      notas: visita.notas ?? null
    };
  }

  private mapNivelFromPercent(porcentaje: number): Vendedor['nivelExito'] {
    if (porcentaje >= 70) {
      return 'alto';
    }
    if (porcentaje >= 40) {
      return 'medio';
    }
    return 'bajo';
  }

  private mapNivelToPercent(nivel: Vendedor['nivelExito']): number {
    switch (nivel) {
      case 'alto':
        return 80;
      case 'medio':
        return 55;
      default:
        return 30;
    }
  }

  private encodePk(value: string | number): string {
    return encodeURIComponent(String(value));
  }

  private handleError(error: unknown) {
    let message = 'Error al comunicarse con el módulo de vendedores';

    if (error instanceof HttpErrorResponse) {
      if (error.error?.detail) {
        message = error.error.detail;
      } else if (typeof error.error === 'object' && error.error) {
        const first = Object.values(error.error)[0];
        if (Array.isArray(first) && first.length > 0) {
          message = String(first[0]);
        }
      } else if (typeof error.error === 'string') {
        const raw = error.error.trim();
        const contentType = error.headers?.get('content-type') ?? '';

        if (contentType.includes('text/html') || raw.startsWith('<!DOCTYPE') || raw.startsWith('<html')) {
          if (raw.includes('ProtectedError')) {
            message = 'No se puede eliminar el vendedor porque está asociado a información relacionada.';
          } else {
            message = 'El servidor devolvió un error inesperado.';
          }
        } else {
          message = raw;
        }
      } else if (error.status === 404) {
        message = 'El vendedor no existe o ya fue eliminado.';
      } else if (error.status === 0) {
        message = 'No se pudo conectar con el servidor.';
      }
    }

    return throwError(() => new Error(message));
  }
}

interface VendedorDto {
  id: number;
  nombre: string;
  dpi: string;
  correo_electronico: string;
  telefono: string;
  nivel_exito_porcent?: number | string;
  sueldo: string | number;
  historial_rutas?: AsignacionRutaDto[];
}

interface AsignacionRutaDto {
  id: number;
  ruta_id: number;
  ruta_nombre: string;
  fecha_asignacion: string;
  fecha_finalizacion?: string | null;
  nivel_exito_porcent?: number | string;
}

interface RegistroVisitaDto {
  id: number;
  vendedor_id: number;
  cliente_id: number;
  cliente_nombre: string;
  fecha: string;
  resultado: string;
  productos_entregados?: ProductoEntregadoDto[];
  evidencia_foto?: string | null;
  notas?: string | null;
}

interface ProductoEntregadoDto {
  producto_id: number;
  producto_nombre: string;
  cantidad: number;
}
