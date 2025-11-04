import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { Ruta, RecorridoReal, ComparacionTiempos, ClienteRuta } from '../models/ruta.model';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RutaService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/rutas`;

  constructor(private http: HttpClient) {}

  getAll(): Observable<Ruta[]> {
    return this.http
      .get<RutaDto[]>(`${this.baseUrl}/`)
      .pipe(map((rutas) => rutas.map((ruta) => this.mapRuta(ruta))), catchError((error) => this.handleError(error)));
  }

  getById(id: number): Observable<Ruta> {
    return this.http
      .get<RutaDto>(`${this.baseUrl}/${id}/`)
      .pipe(map((ruta) => this.mapRuta(ruta)), catchError((error) => this.handleError(error)));
  }

  create(ruta: Ruta): Observable<Ruta> {
    return this.http
      .post<RutaDto>(`${this.baseUrl}/`, this.mapRutaToPayload(ruta))
      .pipe(map((created) => this.mapRuta(created)), catchError((error) => this.handleError(error)));
  }

  update(id: number, ruta: Ruta): Observable<Ruta> {
    return this.http
      .put<RutaDto>(`${this.baseUrl}/${id}/`, this.mapRutaToPayload(ruta))
      .pipe(map((updated) => this.mapRuta(updated)), catchError((error) => this.handleError(error)));
  }

  delete(id: number): Observable<void> {
    return this.http
      .delete<void>(`${this.baseUrl}/${id}/`)
      .pipe(catchError((error) => this.handleError(error)));
  }

  registrarRecorrido(rutaId: number, payload: CrearRecorridoRequest): Observable<RecorridoReal> {
    return this.http
      .post<RecorridoDto>(`${this.baseUrl}/${rutaId}/recorridos/`, payload)
      .pipe(map((dto) => this.mapRecorrido(dto)), catchError((error) => this.handleError(error)));
  }

  getRecorridosByRuta(rutaId: number): Observable<RecorridoReal[]> {
    return this.http
      .get<RecorridoDto[]>(`${this.baseUrl}/${rutaId}/recorridos/`)
      .pipe(map((items) => items.map((dto) => this.mapRecorrido(dto))), catchError((error) => this.handleError(error)));
  }

  getComparacionTiempos(rutaId: number): Observable<ComparacionTiempos[]> {
    return this.http
      .get<ComparacionDto[]>(`${this.baseUrl}/${rutaId}/comparacion_tiempos/`)
      .pipe(map((items) => items.map((dto) => this.mapComparacion(dto))), catchError((error) => this.handleError(error)));
  }

  private mapRuta(dto: RutaDto): Ruta {
    return {
  id: this.toNumber(dto.id ?? dto.id_ruta ?? dto.ruta_id ?? dto.pk),
      nombre: dto.nombre ?? dto.nombre_ruta ?? dto.titulo ?? 'Ruta sin nombre',
      descripcion: dto.descripcion ?? dto.detalle ?? '',
      distanciaTotal: dto.distancia_total != null ? Number(dto.distancia_total) : undefined,
      tiempoTotalPlanificado:
        dto.tiempo_total_planificado != null ? Number(dto.tiempo_total_planificado) : undefined,
      fechaCreacion: dto.fecha_creacion ? new Date(dto.fecha_creacion) : new Date(),
  clientesOrdenados: dto.clienterutas?.map((cliente) => this.mapClienteRuta(cliente)) ?? [],
  dpiVendedor: dto.dpi_vendedor ?? dto.vendedor?.dpi ?? undefined,
  fecha: dto.fecha ?? dto.fecha_programada ?? dto.fecha_creacion?.split('T')?.[0],
  kilometrosEstimados: dto.kilometros_estimados != null ? Number(dto.kilometros_estimados) : undefined,
      tiempoPlanificadoMin:
        dto.tiempo_planificado_min != null ? Number(dto.tiempo_planificado_min) : undefined,
  tiempoRealMin: dto.tiempo_real_min != null ? Number(dto.tiempo_real_min) : undefined,
  resultadoGlobal: dto.resultado_global != null ? String(dto.resultado_global) : undefined
    };
  }

  private mapClienteRuta(dto: ClienteRutaDto): ClienteRuta {
    const nit = dto.cliente?.nit ?? dto.cliente_nit ?? undefined;

    return {
      orden: dto.orden,
      clienteId: dto.cliente?.id ?? dto.cliente_id ?? undefined,
      clienteNit: nit,
  clienteNombre: dto.cliente?.nombre ?? dto.cliente_nombre ?? nit ?? '',
  distanciaAlSiguiente: dto.distancia_al_siguiente != null ? Number(dto.distancia_al_siguiente) : undefined,
  tiempoEstimadoVisita: Number(dto.tiempo_estimado_visita)
    };
  }

  private mapRutaToPayload(ruta: Ruta) {
    return {
      nombre: ruta.nombre,
      descripcion: ruta.descripcion,
      distancia_total: ruta.distanciaTotal ?? null,
      dpi_vendedor: ruta.dpiVendedor,
      fecha: ruta.fecha,
      kilometros_estimados: ruta.kilometrosEstimados ?? null,
      tiempo_planificado_min: ruta.tiempoPlanificadoMin ?? null,
      tiempo_real_min: ruta.tiempoRealMin ?? null,
      resultado_global: ruta.resultadoGlobal ?? null,
      id: ruta.id ?? null,
      clienterutas: ruta.clientesOrdenados.map((cliente) => ({
        orden: cliente.orden,
        cliente_nit: cliente.clienteNit,
        cliente_id: cliente.clienteId,
        distancia_al_siguiente: cliente.distanciaAlSiguiente ?? null,
        tiempo_estimado_visita: cliente.tiempoEstimadoVisita
      }))
    };
  }

  private toNumber(value: unknown): number | undefined {
    const asNumber = Number(value);
    return Number.isFinite(asNumber) ? asNumber : undefined;
  }

  private mapRecorrido(dto: RecorridoDto): RecorridoReal {
    return {
      id: dto.id,
      rutaId: dto.ruta_id,
      vendedorId: dto.vendedor_id ?? 0,
      fechaInicio: dto.fecha ? new Date(dto.fecha) : new Date(),
      fechaFin: dto.actualizado_en ? new Date(dto.actualizado_en) : undefined,
      tiempoTotalReal: dto.total != null ? Number(dto.total) : undefined,
      registrosClientes: []
    };
  }

  private mapComparacion(dto: ComparacionDto): ComparacionTiempos {
    const tiempoPlanificado = dto.tiempo_planificado ?? dto.planned ?? 0;
    const tiempoReal = dto.tiempo_real ?? dto.avg_real ?? 0;
    const rutaId = dto.ruta_id ?? 0;
    const rutaNombre = dto.ruta_nombre ?? dto.cliente ?? 'Ruta';

    const plan = Number(tiempoPlanificado) || 0;
    const real = Number(tiempoReal) || 0;

    return {
      rutaId,
      rutaNombre,
      tiempoPlanificado: plan,
      tiempoReal: real,
      diferencia: real - plan,
      porcentajeCumplimiento: plan > 0 ? (real / plan) * 100 : 0
    };
  }

  private handleError(error: unknown) {
    let message = 'Error al comunicarse con el módulo de rutas';

    if (error instanceof HttpErrorResponse) {
      if (error.error?.detail) {
        message = error.error.detail;
      } else if (typeof error.error === 'object' && error.error) {
        const first = Object.values(error.error)[0];
        if (Array.isArray(first) && first.length > 0) {
          message = String(first[0]);
        }
      } else if (typeof error.error === 'string') {
        const body = error.error.trim();
        if (body.toLowerCase().includes('protectederror')) {
          message = 'No se puede eliminar la ruta porque tiene información relacionada.';
        } else if (body.startsWith('<')) {
          message = 'Se recibió una respuesta inesperada del servidor.';
        } else {
          message = body;
        }
      } else if (error.status === 0) {
        message = 'No se pudo conectar con el servidor.';
      }
    }

    return throwError(() => new Error(message));
  }
}

interface RutaDto {
  id?: number | string | null;
  id_ruta?: number | string | null;
  ruta_id?: number | string | null;
  pk?: number | string | null;
  nombre?: string | null;
  nombre_ruta?: string | null;
  titulo?: string | null;
  descripcion?: string | null;
  detalle?: string | null;
  distancia_total?: number | string | null;
  tiempo_total_planificado?: number | string | null;
  fecha_creacion?: string;
  clienterutas?: ClienteRutaDto[];
  dpi_vendedor?: string | null;
  fecha?: string | null;
  fecha_programada?: string | null;
  vendedor?: { dpi?: string | null } | null;
  kilometros_estimados?: number | string | null;
  tiempo_planificado_min?: number | string | null;
  tiempo_real_min?: number | string | null;
  resultado_global?: string | number | null;
}

interface ClienteRutaDto {
  id?: number;
  orden: number;
  cliente?: { id?: number; nit?: string; nombre?: string } | null;
  cliente_id?: number;
  cliente_nit?: string;
  cliente_nombre?: string;
  distancia_al_siguiente?: number | string | null;
  tiempo_estimado_visita: number | string;
}

interface RecorridoDto {
  id: number;
  ruta_id: number;
  vendedor_id?: number;
  fecha: string;
  nit_cliente?: string;
  total?: number | string;
  creado_en?: string;
  actualizado_en?: string;
}

interface ComparacionDto {
  ruta_id?: number;
  ruta_nombre?: string;
  tiempo_planificado?: number | string;
  tiempo_real?: number | string;
  diferencia?: number | string;
  porcentaje_cumplimiento?: number | string;
  cliente?: string;
  planned?: number | string;
  avg_real?: number | string;
}

export interface CrearRecorridoRequest {
  fecha: string;
  nit_cliente: string;
  total: number;
  creado_en?: string;
  actualizado_en?: string;
}
