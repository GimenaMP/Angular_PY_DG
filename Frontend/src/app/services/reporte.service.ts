import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, from, map, switchMap, throwError } from 'rxjs';
import { ReporteConfig, ReporteResponse } from '../models/reporte.model';
import { environment } from '../../environments/environment';

type TipoReporteBackend =
  | 'clientes'
  | 'productos'
  | 'vendedores'
  | 'rutas'
  | 'ventas'
  | 'historial'
  | 'comparacion';

interface ReporteSolicitudPayload {
  tipo: TipoReporteBackend;
  filtros?: Record<string, unknown>;
}

interface ReporteGeneradoDto {
  uuid: string;
  nombre_archivo?: string;
  file_path?: string;
}

interface ReporteDescarga {
  blob: Blob;
  fileName: string;
  uuid: string;
}

@Injectable({
  providedIn: 'root'
})
export class ReporteService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/reportes`;
  private readonly tiposBackend = new Set<TipoReporteBackend>([
    'clientes',
    'productos',
    'vendedores',
    'rutas',
    'ventas',
    'historial',
    'comparacion'
  ]);

  private readonly tipoAlias: Record<string, TipoReporteBackend> = {
    clientes: 'clientes',
    listado_clientes: 'clientes',
    listado_de_clientes: 'clientes',
    productos: 'productos',
    listado_productos: 'productos',
    listado_de_productos: 'productos',
    vendedores: 'vendedores',
    listado_vendedores: 'vendedores',
    listado_de_vendedores: 'vendedores',
    rutas: 'rutas',
    listado_rutas: 'rutas',
    listado_de_rutas: 'rutas',
    ventas: 'ventas',
    historial: 'historial',
    historial_ventas: 'historial',
    historial_de_ventas: 'historial',
    historialventas: 'historial',
    comparacion: 'comparacion',
    comparacion_tiempos: 'comparacion',
    comparacion_de_tiempos: 'comparacion',
    comparacion_tiempo: 'comparacion',
    comparaciontiempos: 'comparacion',
    comparaciondetiempos: 'comparacion'
  };

  constructor(private http: HttpClient) {}

  generarReporte(config: ReporteConfig): Observable<ReporteResponse> {
    const tipoNormalizado = this.normalizarTipo(config.tipo);

    if (!tipoNormalizado) {
      return throwError(() => new Error(`Tipo de reporte no soportado: ${config.tipo}`));
    }

    const payload = this.mapConfigToPayload(config, tipoNormalizado);
    return this.http
      .post<ReporteGeneradoDto>(`${this.baseUrl}/`, payload)
      .pipe(
        switchMap((dto) => this.descargar(dto, tipoNormalizado)),
        map((resultado) => ({
          nombreArchivo: resultado.fileName,
          urlDescarga: this.dispararDescarga(resultado.blob, resultado.fileName),
          fechaGeneracion: new Date(),
          uuid: resultado.uuid
        })),
        catchError((error) => this.handleError(error))
      );
  }

  descargarReporteExistente(uuid: string, nombreArchivo?: string): Observable<ReporteResponse> {
    const safeUuid = uuid?.trim();

    if (!safeUuid) {
      return throwError(() => new Error('UUID del reporte no válido.'));
    }

    return this.obtenerBlob(safeUuid).pipe(
      map((blob) => {
        const fileName = nombreArchivo ?? `reporte_${safeUuid}.pdf`;
        return {
          nombreArchivo: fileName,
          urlDescarga: this.dispararDescarga(blob, fileName),
          fechaGeneracion: new Date(),
          uuid: safeUuid
        };
      }),
      catchError((error) => this.handleError(error))
    );
  }

  private descargar(dto: ReporteGeneradoDto, tipo: TipoReporteBackend): Observable<ReporteDescarga> {
    const uuid = dto.uuid?.trim();

    if (!uuid) {
      return throwError(() => new Error('El backend no devolvió el identificador del reporte.'));
    }

    const nombre = dto.nombre_archivo ?? `reporte_${tipo}_${Date.now()}.pdf`;

    return this.obtenerBlob(uuid).pipe(map((blob) => ({ blob, fileName: nombre, uuid })));
  }

  private obtenerBlob(uuid: string): Observable<Blob> {
    return this.http.get(`${this.baseUrl}/descargar/${encodeURIComponent(uuid)}/`, {
      responseType: 'blob',
      headers: { Accept: 'application/pdf, application/octet-stream, */*' }
    });
  }

  private normalizarTipo(tipo: string): TipoReporteBackend | null {
    if (!tipo) {
      return null;
    }

    const sanitized = tipo.trim().toLowerCase().replace(/\s+/g, '_').replace(/-+/g, '_');
    const resolved = this.tipoAlias[sanitized] ?? sanitized;

    return this.tiposBackend.has(resolved as TipoReporteBackend)
      ? (resolved as TipoReporteBackend)
      : null;
  }

  private mapConfigToPayload(config: ReporteConfig, tipo: TipoReporteBackend): ReporteSolicitudPayload {
    const payload: ReporteSolicitudPayload = { tipo };
    const filtros = this.mapFiltros(config, tipo);

    if (Object.keys(filtros).length > 0) {
      payload.filtros = filtros;
    }

    return payload;
  }

  private mapFiltros(config: ReporteConfig, tipo: TipoReporteBackend): Record<string, unknown> {
    const filtros: Record<string, unknown> = {};
    const origen = config.filtros ?? {};

    if (config.fechaInicio) {
      filtros['desde'] = this.formatDate(config.fechaInicio);
    }

    if (config.fechaFin) {
      filtros['hasta'] = this.formatDate(config.fechaFin);
    }

    if (tipo === 'clientes' && origen.estatus) {
      filtros['estatus'] = origen.estatus;
    }

    if (tipo === 'productos' && origen.presentacion) {
      filtros['presentacion'] = origen.presentacion;
    }

    if (tipo === 'vendedores' && origen.nivel_min) {
      filtros['nivel_min'] = origen.nivel_min;
    }

    if (['rutas', 'ventas', 'historial', 'comparacion'].includes(tipo)) {
      if (origen.dpi_vendedor) {
        filtros['dpi_vendedor'] = origen.dpi_vendedor;
      }

      if (origen.nit_cliente) {
        filtros['nit_cliente'] = origen.nit_cliente;
      }
    }

    if (config.filtros) {
      Object.entries(config.filtros).forEach(([key, value]) => {
        if (!(key in filtros) && value != null && value !== '') {
          filtros[key] = value;
        }
      });
    }

    Object.keys(filtros).forEach((key) => {
      const value = filtros[key];
      if (value == null || value === '') {
        delete filtros[key];
      }
    });

    return filtros;
  }

  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private dispararDescarga(blob: Blob, fileName: string): string {
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.rel = 'noopener';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    setTimeout(() => window.URL.revokeObjectURL(url), 10_000);
    return url;
  }

  private handleError(error: unknown): Observable<never> {
    if (error instanceof HttpErrorResponse && error.error instanceof Blob) {
      const contentType = error.error.type;

      if (contentType?.includes('application/json') || contentType?.includes('text/')) {
        return from(error.error.text()).pipe(
          switchMap((text) => {
            const parsedMessage = this.parseErrorText(text) ?? 'Error al generar el reporte.';
            return throwError(() => new Error(parsedMessage));
          })
        );
      }
    }

    let message = 'Error al generar el reporte.';

    if (error instanceof HttpErrorResponse) {
      if (error.status === 0) {
        message = 'No se pudo conectar con el servidor.';
      } else if (error.error?.detail) {
        message = error.error.detail;
      } else if (error.error?.message) {
        message = error.error.message;
      } else if (typeof error.error === 'string') {
        message = error.error;
      }
    }

    if (error instanceof HttpErrorResponse) {
      const detalles: Record<string, unknown> = {
        status: error.status,
        url: error.url,
        statusText: error.statusText,
        body: error.error instanceof Blob ? 'Blob response' : error.error
      };
      console.error('ReporteService error', detalles);
      message = `[${error.status}] ${message}`;
      if (detalles['url']) {
        message = `${message} (${detalles['url']})`;
      }
    } else {
      console.error('ReporteService error', error);
    }

    return throwError(() => new Error(message));
  }

  private parseErrorText(text: string): string | null {
    if (!text) {
      return null;
    }

    try {
      const json = JSON.parse(text);
      if (typeof json === 'string') {
        return json;
      }

      if (json.detail) {
        return json.detail;
      }

      if (json.message) {
        return json.message;
      }

      const firstValue = Object.values(json)[0];
      if (Array.isArray(firstValue) && firstValue.length > 0) {
        return String(firstValue[0]);
      }
    } catch (err) {
      // not JSON, fall through and return raw text
    }

    return text;
  }
}
