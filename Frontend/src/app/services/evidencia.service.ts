import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { CrearEvidenciaConArchivoPayload, CrearEvidenciaPayload, Evidencia } from '../models/evidencia.model';

interface EvidenciaDto {
  id: number;
  url: string;
  imagen_url?: string | null;
  descripcion?: string | null;
  cliente?: string | null;
  cliente_nombre?: string | null;
  ruta?: number | null;
  ruta_nombre?: string | null;
  venta?: number | null;
  venta_total?: number | string | null;
  registrada_en: string;
}

@Injectable({ providedIn: 'root' })
export class EvidenciaService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/evidencias`;

  constructor(private http: HttpClient) {}

  listar(filtros?: { nitCliente?: string; rutaId?: number; ventaId?: number }): Observable<Evidencia[]> {
    let params = new HttpParams();

    if (filtros?.nitCliente) {
      params = params.set('nit_cliente', filtros.nitCliente);
    }

    if (filtros?.rutaId != null) {
      params = params.set('id_ruta', String(filtros.rutaId));
    }

    if (filtros?.ventaId != null) {
      params = params.set('id_venta', String(filtros.ventaId));
    }

    return this.http
      .get<EvidenciaDto[]>(`${this.baseUrl}/`, { params })
      .pipe(map((items) => items.map((dto) => this.map(dto))), catchError((error) => this.handleError(error)));
  }

  crear(payload: CrearEvidenciaPayload): Observable<Evidencia> {
    return this.http
      .post<EvidenciaDto>(`${this.baseUrl}/`, payload)
      .pipe(map((dto) => this.map(dto)), catchError((error) => this.handleError(error)));
  }

  subirArchivo(payload: CrearEvidenciaConArchivoPayload): Observable<Evidencia> {
    const formData = new FormData();
    formData.append('archivo', payload.archivo, payload.archivo.name);

    if (payload.descripcion) {
      formData.append('descripcion', payload.descripcion);
    }

    if (payload.cliente) {
      formData.append('cliente', payload.cliente);
    }

    if (payload.ruta != null) {
      formData.append('ruta', String(payload.ruta));
    }

    if (payload.venta != null) {
      formData.append('venta', String(payload.venta));
    }

    if (payload.url) {
      formData.append('url', payload.url);
    }

    return this.http
      .post<EvidenciaDto>(`${this.baseUrl}/subir/`, formData)
      .pipe(map((dto) => this.map(dto)), catchError((error) => this.handleError(error)));
  }

  private map(dto: EvidenciaDto): Evidencia {
    return {
      id: dto.id,
      url: dto.imagen_url ?? dto.url,
      imagenUrl: dto.imagen_url ?? undefined,
      descripcion: dto.descripcion ?? undefined,
      cliente: dto.cliente ?? undefined,
      clienteNombre: dto.cliente_nombre ?? undefined,
      ruta: dto.ruta ?? undefined,
      rutaNombre: dto.ruta_nombre ?? undefined,
      venta: dto.venta ?? undefined,
      ventaTotal: dto.venta_total != null ? Number(dto.venta_total) : undefined,
      registradaEn: new Date(dto.registrada_en)
    };
  }

  private handleError(error: unknown) {
    let message = 'Error al comunicarse con el módulo de evidencias';

    if (error instanceof HttpErrorResponse) {
      if (error.error?.detail) {
        message = error.error.detail;
      } else if (typeof error.error === 'object' && error.error) {
        const first = Object.values(error.error)[0];
        if (Array.isArray(first) && first.length > 0) {
          message = String(first[0]);
        }
      } else if (typeof error.error === 'string') {
        message = error.error;
      } else if (error.status === 0) {
        message = 'No se pudo conectar con el servidor.';
      }
    }

    return throwError(() => new Error(message));
  }
}
