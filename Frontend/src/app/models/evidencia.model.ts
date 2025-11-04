export interface Evidencia {
  id: number;
  url: string;
  imagenUrl?: string;
  descripcion?: string;
  cliente?: string;
  clienteNombre?: string;
  ruta?: number | null;
  rutaNombre?: string | null;
  venta?: number | null;
  ventaTotal?: number | null;
  registradaEn: Date;
}

export interface CrearEvidenciaPayload {
  url: string;
  descripcion?: string;
  cliente?: string;
  ruta?: number;
  venta?: number;
}

export interface CrearEvidenciaConArchivoPayload {
  archivo: File;
  descripcion?: string;
  cliente?: string;
  ruta?: number;
  venta?: number;
  url?: string;
}
