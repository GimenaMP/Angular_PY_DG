import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ImportacionService, ImportacionError } from '../../services/importacion.service';
import { EvidenciaService } from '../../services/evidencia.service';
import { ClienteService } from '../../services/cliente.service';
import { Evidencia } from '../../models/evidencia.model';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

@Component({
  selector: 'app-carga-datos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Carga de Datos</h1>
          <p>Importe datos desde archivos Excel o registre evidencias fotográficas</p>
        </div>
      </div>

      <div class="carga-sections">
        <!-- CSV Upload -->
        <div class="section-card">
          <h2>📤 Importar clientes (CSV)</h2>
          <p>Suba el archivo generado por su ERP o complete el formato oficial para crear/actualizar clientes.</p>

          <div class="upload-area" (click)="fileInput.click()" (dragover)="onDragOver($event)" (drop)="onDrop($event)">
            <input #fileInput type="file" accept=".csv,.xlsx,.xls" (change)="onFileSelected($event)" hidden/>
            @if (csvFile()) {
              <div class="file-info">
                <span class="file-icon">📄</span>
                <span>{{ csvFile()?.name }}</span>
                <button class="btn-icon" (click)="removeCsv($event)">❌</button>
              </div>
            } @else {
              <div class="upload-placeholder">
                <span class="upload-icon">📤</span>
                <p>Haga clic o arrastre un archivo CSV aquí</p>
                <small>Se admiten .csv (o convierta su Excel antes de enviarlo)</small>
              </div>
            }
          </div>

          <div class="actions-row">
            <button class="btn btn-tertiary" type="button" (click)="descargarFormato()">
              📥 Descargar formato CSV
            </button>
            <button
              class="btn btn-primary"
              type="button"
              [disabled]="!csvFile() || uploadInProgress()"
              (click)="procesarCsv()"
            >
              @if (uploadInProgress()) {<span class="spinner"></span>} Importar clientes
            </button>
          </div>

          @if (uploadResumen()) {
            <div class="resultado-resumen success">
              <strong>Importación exitosa.</strong>
              <span>{{ uploadResumen()?.creados }} creados · {{ uploadResumen()?.actualizados }} actualizados.</span>
            </div>
          }

          @if (uploadErrores().length) {
            <div class="resultado-resumen error">
              <strong>Se detectaron errores en {{ uploadErrores().length }} filas:</strong>
              <ul>
                @for (err of uploadErrores(); track err.fila) {
                  <li>Fila {{ err.fila }}: {{ err.mensaje }}</li>
                }
              </ul>
            </div>
          }
        </div>

        <!-- Evidencias -->
        <div class="section-card">
          <h2>📷 Guardar evidencias</h2>
          <p>Suba una foto desde su dispositivo o registre la URL pública donde ya está alojada.</p>

          <div class="form-group">
            <label>URL de la imagen (opcional)</label>
            <input
              type="url"
              [ngModel]="fotoUrl()"
              (ngModelChange)="onUrlChange($event)"
              placeholder="https://mi-storage.com/evidencias/pedido-01.jpg"
            />
            <small class="hint">Déjalo vacío si subirás una foto desde tu dispositivo.</small>
          </div>

          <div class="form-group">
            <label>Seleccionar foto local</label>
            <div class="file-picker">
              <label class="file-btn">
                📁 Buscar archivo
                <input type="file" accept="image/*" (change)="onExploradorSeleccionado($event)" hidden/>
              </label>
              @if (archivoSeleccionado()) {
                <div class="file-selected">
                  <span>{{ archivoSeleccionado()?.name }}</span>
                  <button class="btn-icon" type="button" (click)="quitarArchivo()">❌</button>
                </div>
              } @else {
                <span class="file-placeholder">Sin archivo seleccionado</span>
              }
            </div>
            <small class="hint">Validamos formato y peso (máx. 5 MB) antes de subir.</small>
          </div>

          @if (fotoPreview()) {
            <div class="url-preview">
              <img [src]="fotoPreview()" alt="Previsualización" loading="lazy"/>
              <small>Vista generada localmente. Se enviará al guardar.</small>
            </div>
          } @else if (fotoUrl().trim().length) {
            <div class="url-preview">
              <img [src]="fotoUrl().trim()" alt="Previsualización" loading="lazy"/>
              <small>Vista basada en la URL proporcionada.</small>
            </div>
          }

          <div class="form-group">
            <label>Descripción (opcional)</label>
            <textarea [(ngModel)]="descripcionFoto" rows="3" placeholder="Ej: Pedido del 5 de mayo"></textarea>
          </div>

          @if (errorEvidencia()) {
            <div class="resultado-resumen error">
              {{ errorEvidencia() }}
            </div>
          }

          <button
            class="btn btn-success btn-block"
            type="button"
            [disabled]="guardandoEvidencia() || (!archivoSeleccionado() && !fotoUrl().trim().length)"
            (click)="guardarEvidencia()"
          >
            @if (guardandoEvidencia()) {<span class="spinner"></span>} Guardar evidencia
          </button>
        </div>
      </div>

      <section class="evidencias-list">
        <div class="evidencias-header">
          <h2>Datos en fotos</h2>
          <div class="filtros">
            <input type="text" [ngModel]="filtroTexto()" (ngModelChange)="onFiltroChange($event)" placeholder="Buscar por descripción o nombre"/>
          </div>
        </div>

        @if (evidenciasFiltradas().length) {
          <div class="galeria">
            @for (item of evidenciasFiltradas(); track item.id) {
              <div class="evidencia-card">
                <img [src]="item.url" alt="Evidencia" loading="lazy"/>
                <div class="detalle">
                  <strong>{{ item.descripcion || item.clienteNombre || item.cliente || ('Foto #' + item.id) }}</strong>
                  <span>{{ item.registradaEn | date:'short' }}</span>
                  @if (item.descripcion) {
                    <p>{{ item.descripcion }}</p>
                  }
                </div>
              </div>
            }
          </div>
        } @else {
          <div class="empty-state">No hay fotos que coincidan con tu búsqueda.</div>
        }
      </section>

      <!-- Log de actividad -->
      @if (actividadLog().length > 0) {
        <div class="activity-log">
          <h3>Registro de Actividad</h3>
          @for (log of actividadLog(); track $index) {
            <div class="log-item" [class.success]="log.success" [class.error]="!log.success">
              <span class="log-icon">{{ log.success ? '✅' : '❌' }}</span>
              <span>{{ log.mensaje }}</span>
              <small>{{ log.fecha | date: 'short' }}</small>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    @import '../clientes/clientes.component.css';
    .carga-sections { display: grid; grid-template-columns: repeat(auto-fit, minmax(450px, 1fr)); gap: 30px; margin-top: 30px; }
    .section-card { background: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .section-card h2 { margin: 0 0 12px 0; color: #2c3e50; font-size: 22px; }
    .section-card p { color: #7f8c8d; margin: 0 0 24px 0; }
    .upload-area { border: 3px dashed #e0e0e0; border-radius: 12px; padding: 40px; text-align: center; cursor: pointer; transition: all 0.3s; margin-bottom: 20px; }
    .upload-area:hover { border-color: #10b981; background: #f8f9fa; }
    .upload-placeholder { display: flex; flex-direction: column; align-items: center; gap: 12px; }
    .upload-icon { font-size: 48px; }
    .upload-placeholder p { margin: 0; color: #2c3e50; font-weight: 600; }
    .upload-placeholder small { color: #7f8c8d; }
  .file-info { display: flex; align-items: center; gap: 12px; justify-content: center; }
  .file-icon { font-size: 32px; }
    .form-group > input[type='url'] { width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; }
    .file-picker { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
    .file-picker .file-btn { margin-right: 4px; }
    .file-selected { display: flex; align-items: center; gap: 8px; background: #eef2ff; padding: 6px 12px; border-radius: 8px; color: #1e293b; }
    .file-placeholder { color: #94a3b8; font-size: 14px; }
  .file-btn { background: #f1f5f9; color: #1e293b; padding: 10px 14px; border-radius: 8px; border: 1px dashed #94a3b8; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; }
  .file-btn:hover { background: #e2e8f0; }
  .hint { display: block; margin-top: 8px; color: #6b7280; font-size: 12px; }
  .url-preview { margin-bottom: 20px; text-align: center; }
  .url-preview img { max-width: 100%; border-radius: 10px; box-shadow: 0 2px 6px rgba(0,0,0,0.1); }
  .url-preview small { display: block; margin-top: 8px; color: #6b7280; }
    .actions-row { display: flex; gap: 12px; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; }
    .btn-tertiary { background: #ecfdf5; color: #047857; border: none; padding: 10px 14px; border-radius: 8px; cursor: pointer; }
    .btn-tertiary:hover { background: #d1fae5; }
    .btn-block { width: 100%; }
    .spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.6); border-top-color: white; border-radius: 999px; display: inline-block; margin-right: 8px; animation: spin 0.8s linear infinite; vertical-align: middle; }
    .resultado-resumen { border-radius: 8px; padding: 12px 16px; margin-top: 12px; font-size: 14px; }
    .resultado-resumen.success { background: #d4edda; color: #155724; }
    .resultado-resumen.error { background: #f8d7da; color: #721c24; }
    .resultado-resumen ul { margin: 8px 0 0 16px; padding: 0; }
    .resultado-resumen li { list-style: disc; margin-bottom: 4px; }
  .evidencias-list { margin-top: 40px; background: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
  .evidencias-header { display: flex; justify-content: space-between; gap: 16px; align-items: center; margin-bottom: 20px; flex-wrap: wrap; }
  .evidencias-header h2 { margin: 0; font-size: 22px; color: #2c3e50; }
  .filtros input { padding: 10px 14px; border: 2px solid #e0e0e0; border-radius: 8px; min-width: 220px; }
    .galeria { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    .evidencia-card { background: white; border-radius: 12px; box-shadow: 0 2px 6px rgba(0,0,0,0.08); overflow: hidden; display: flex; flex-direction: column; }
    .evidencia-card img { width: 100%; height: 140px; object-fit: cover; }
    .evidencia-card .detalle { padding: 12px; display: flex; flex-direction: column; gap: 6px; }
    .evidencia-card .detalle small { color: #6b7280; }
  .empty-state { text-align: center; padding: 40px 20px; color: #6b7280; background: #f8f9fa; border-radius: 12px; }
    .activity-log { background: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-top: 30px; }
    .activity-log h3 { margin: 0 0 20px 0; }
    .log-item { display: flex; align-items: center; gap: 12px; padding: 12px; margin-bottom: 8px; border-radius: 6px; }
    .log-item.success { background: #d4edda; }
    .log-item.error { background: #f8d7da; }
    .log-icon { font-size: 20px; }
    @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
    @media (max-width: 768px) { .carga-sections { grid-template-columns: 1fr; } }
  `]
})
export class CargaDatosComponent implements OnInit {
  csvFile = signal<File | null>(null);
  uploadInProgress = signal(false);
  uploadErrores = signal<Array<{ fila: number; mensaje: string }>>([]);
  uploadResumen = signal<{ creados: number; actualizados: number } | null>(null);

  fotoUrl = signal('');
  fotoPreview = signal('');
  descripcionFoto = '';
  guardandoEvidencia = signal(false);
  evidencias = signal<Evidencia[]>([]);
  filtroTexto = signal('');
  archivoSeleccionado = signal<File | null>(null);

  actividadLog = signal<{ mensaje: string; fecha: Date; success: boolean }[]>([]);
  errorEvidencia = signal('');

  evidenciasFiltradas = signal<Evidencia[]>([]);

  constructor(
    private importacionService: ImportacionService,
    private evidenciaService: EvidenciaService,
    private clienteService: ClienteService
  ) {}

  ngOnInit(): void {
    this.cargarEvidenciasRecientes();
    this.aplicarFiltro();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) {
      this.asignarCsv(file);
      input.value = '';
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    const file = event.dataTransfer?.files[0];
    if (file) {
      this.asignarCsv(file);
    }
  }

  descargarFormato(): void {
    const link = document.createElement('a');
    link.href = '/clientes_ejemplo.csv';
    link.download = 'clientes_ejemplo.csv';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  removeCsv(event: Event): void {
    event.stopPropagation();
    this.csvFile.set(null);
    this.uploadErrores.set([]);
    this.uploadResumen.set(null);
  }

  procesarCsv(): void {
    const file = this.csvFile();
    if (!file) {
      return;
    }

    this.uploadInProgress.set(true);
    this.uploadErrores.set([]);
    this.uploadResumen.set(null);

    this.importacionService.importarClientesCsv(file).subscribe({
      next: (respuesta) => {
        this.uploadResumen.set({ creados: respuesta.creados, actualizados: respuesta.actualizados });
        this.actividadLog.update((logs) => [
          {
            mensaje: `Importación completada. Creados: ${respuesta.creados}, Actualizados: ${respuesta.actualizados}.`,
            fecha: new Date(),
            success: true
          },
          ...logs
        ]);
        this.csvFile.set(null);
        this.clienteService.getAll().subscribe({ next: () => {}, error: () => {} });
      },
      error: (err) => {
        if (err instanceof ImportacionError) {
          this.uploadErrores.set(err.errores);
          this.actividadLog.update((logs) => [
            {
              mensaje: `Errores de validación en importación (${err.errores.length} filas).`,
              fecha: new Date(),
              success: false
            },
            ...logs
          ]);
        } else {
          this.actividadLog.update((logs) => [
            {
              mensaje: `Falló la importación: ${err.message}`,
              fecha: new Date(),
              success: false
            },
            ...logs
          ]);
        }
        this.uploadInProgress.set(false);
      },
      complete: () => this.uploadInProgress.set(false)
    });
  }

  guardarEvidencia(): void {
    this.errorEvidencia.set('');
    const archivo = this.archivoSeleccionado();
    const url = this.fotoUrl().trim();
    this.fotoUrl.set(url);
    const descripcion = this.descripcionFoto?.trim() || undefined;

    if (!archivo && !url) {
      this.errorEvidencia.set('Selecciona un archivo o ingresa una URL pública.');
      return;
    }

    this.guardandoEvidencia.set(true);

    const manejarExito = (evidencia: Evidencia, origen: 'local' | 'url') => {
      const etiqueta = evidencia.descripcion || evidencia.clienteNombre || evidencia.cliente || `Foto #${evidencia.id}`;
      const mensajeBase = origen === 'local' ? 'Foto local subida' : 'URL registrada';
      this.actividadLog.update((logs) => [
        {
          mensaje: `${mensajeBase}: ${etiqueta}.`,
          fecha: new Date(),
          success: true
        },
        ...logs
      ]);
      this.descripcionFoto = '';
      this.fotoUrl.set('');
      this.fotoPreview.set('');
      this.archivoSeleccionado.set(null);
      this.cargarEvidenciasRecientes();
    };

    const manejarError = (err: Error) => {
      this.errorEvidencia.set(err.message);
      this.actividadLog.update((logs) => [
        { mensaje: `No se pudo registrar la evidencia: ${err.message}`, fecha: new Date(), success: false },
        ...logs
      ]);
      this.guardandoEvidencia.set(false);
    };

    const manejarCompleto = () => this.guardandoEvidencia.set(false);

    if (archivo) {
      this.evidenciaService
        .subirArchivo({ archivo, descripcion })
        .subscribe({
          next: (evidencia) => manejarExito(evidencia, 'local'),
          error: manejarError,
          complete: manejarCompleto
        });
      return;
    }

    this.evidenciaService
      .crear({
        url,
        descripcion
      })
      .subscribe({
        next: (evidencia) => manejarExito(evidencia, 'url'),
        error: manejarError,
        complete: manejarCompleto
      });
  }

  onExploradorSeleccionado(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    this.errorEvidencia.set('');

    if (!file.type.startsWith('image/')) {
      this.errorEvidencia.set('El archivo seleccionado no es una imagen válida.');
      this.actividadLog.update((logs) => [
        { mensaje: 'Archivo rechazado: formato no soportado.', fecha: new Date(), success: false },
        ...logs
      ]);
      input.value = '';
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      this.errorEvidencia.set('El archivo supera el límite permitido de 5 MB.');
      this.actividadLog.update((logs) => [
        { mensaje: 'Archivo rechazado: excede 5 MB.', fecha: new Date(), success: false },
        ...logs
      ]);
      input.value = '';
      return;
    }

    this.archivoSeleccionado.set(file);
    this.fotoUrl.set('');
    this.fotoPreview.set('');

    const reader = new FileReader();
    reader.onload = () => {
      const preview = String(reader.result ?? '');
      this.fotoPreview.set(preview);
    };
    reader.readAsDataURL(file);

    input.value = '';
  }

  quitarArchivo(): void {
    this.archivoSeleccionado.set(null);
    this.fotoPreview.set('');
  }

  onUrlChange(value: string): void {
    const sanitized = value.trim();
    this.fotoUrl.set(sanitized);
    this.errorEvidencia.set('');

    if (sanitized.length) {
      this.archivoSeleccionado.set(null);
      this.fotoPreview.set('');
    }
  }

  onFiltroChange(value: string): void {
    this.filtroTexto.set(value);
    this.aplicarFiltro();
  }

  private asignarCsv(file: File): void {
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.csv') && !lower.endsWith('.xlsx') && !lower.endsWith('.xls')) {
      this.actividadLog.update((logs) => [
        {
          mensaje: 'Formato no reconocido. Usa archivos .csv o .xlsx.',
          fecha: new Date(),
          success: false
        },
        ...logs
      ]);
      return;
    }

    if (!lower.endsWith('.csv')) {
      this.actividadLog.update((logs) => [
        {
          mensaje: 'Convierte tu Excel a CSV antes de importarlo.',
          fecha: new Date(),
          success: false
        },
        ...logs
      ]);
      return;
    }

    this.csvFile.set(file);
    this.uploadErrores.set([]);
    this.uploadResumen.set(null);
  }

  private cargarEvidenciasRecientes(): void {
    this.evidenciaService.listar().subscribe({
      next: (items) => {
        this.evidencias.set(items);
        this.aplicarFiltro();
      },
      error: () => {}
    });
  }

  private aplicarFiltro(): void {
    const termino = this.filtroTexto().trim().toLowerCase();

    if (!termino) {
      this.evidenciasFiltradas.set(this.evidencias());
      return;
    }

    const filtradas = this.evidencias().filter((item) => {
      const campos = [item.descripcion, item.clienteNombre, item.cliente];
      return campos.some((campo) => campo?.toLowerCase().includes(termino));
    });

    this.evidenciasFiltradas.set(filtradas);
  }
}
