import { Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, map, throwError } from 'rxjs';
import { environment } from '../../environments/environment';

interface ImportacionClientesResponse {
  creados: number;
  actualizados: number;
  errores?: Array<{
    fila: number;
    mensaje: string;
  }>;
}

@Injectable({
  providedIn: 'root'
})
export class ImportacionService {
  private readonly baseUrl = `${environment.apiBaseUrl}/api/importaciones`;

  constructor(private http: HttpClient) {}

  importarClientesCsv(archivo: File): Observable<ImportacionClientesResponse> {
    const formData = new FormData();
    formData.append('archivo', archivo, archivo.name);

    return this.http
      .post<ImportacionClientesResponse>(`${this.baseUrl}/clientes/csv/`, formData)
      .pipe(map((respuesta) => ({ ...respuesta, errores: respuesta.errores ?? [] })), catchError((error) => this.handleError(error)));
  }

  private handleError(error: unknown) {
    let message = 'Error al importar clientes.';

    if (error instanceof HttpErrorResponse) {
      if (error.error?.errores) {
        return throwError(() =>
          new ImportacionError('Validación de filas', error.error.errores)
        );
      }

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

export class ImportacionError extends Error {
  constructor(
    public readonly titulo: string,
    public readonly errores: Array<{ fila: number; mensaje: string }>
  ) {
    super(titulo);
  }
}
