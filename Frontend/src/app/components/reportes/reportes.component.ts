import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ReporteService } from '../../services/reporte.service';
import { TipoReporte } from '../../models/reporte.model';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Generación de Reportes</h1>
          <p>Genere reportes en PDF de diferentes módulos del sistema</p>
        </div>
      </div>

      @if (mensaje()) {
        <div class="alert success">{{ mensaje() }}</div>
      }

      @if (error()) {
        <div class="alert error">{{ error() }}</div>
      }

      <div class="reportes-grid">
        <div class="reporte-card" (click)="generarReporte('clientes')">
          <div class="reporte-icon">👥</div>
          <h3>Listado de Clientes</h3>
          <p>Reporte completo con todos los clientes y su estatus de crédito</p>
          <button class="btn btn-primary">Generar PDF</button>
        </div>

        <div class="reporte-card" (click)="generarReporte('productos')">
          <div class="reporte-icon">📦</div>
          <h3>Listado de Productos</h3>
          <p>Catálogo completo de productos con precios y presentaciones</p>
          <button class="btn btn-primary">Generar PDF</button>
        </div>

        <div class="reporte-card" (click)="generarReporte('vendedores')">
          <div class="reporte-icon">🚶</div>
          <h3>Listado de Vendedores</h3>
          <p>Información de vendedores, rutas asignadas y nivel de éxito</p>
          <button class="btn btn-primary">Generar PDF</button>
        </div>

        <div class="reporte-card" (click)="generarReporte('rutas')">
          <div class="reporte-icon">🗺️</div>
          <h3>Listado de Rutas</h3>
          <p>Rutas planificadas con tiempos estimados de recorrido</p>
          <button class="btn btn-primary">Generar PDF</button>
        </div>

        <div class="reporte-card" (click)="generarReporte('ventas')">
          <div class="reporte-icon">💰</div>
          <h3>Resumen de Ventas</h3>
          <p>Totales de ventas por periodo, vendedor o cliente</p>
          <button class="btn btn-primary">Generar PDF</button>
        </div>

        <div class="reporte-card" (click)="generarReporte('historial-ventas')">
          <div class="reporte-icon">📊</div>
          <h3>Historial de Ventas</h3>
          <p>Registro completo de ventas y visitas realizadas</p>
          <button class="btn btn-primary">Generar PDF</button>
        </div>

        <div class="reporte-card" (click)="generarReporte('comparacion-tiempos')">
          <div class="reporte-icon">⏱️</div>
          <h3>Comparación de Tiempos</h3>
          <p>Análisis de tiempos planificados vs tiempos reales</p>
          <button class="btn btn-primary">Generar PDF</button>
        </div>
      </div>

      @if (generando()) {
        <div class="modal-overlay">
          <div class="loading-modal">
            <div class="spinner"></div>
            <p>Generando reporte PDF...</p>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    @import '../clientes/clientes.component.css';
    .reportes-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 24px; margin-top: 30px; }
    .reporte-card { background: white; padding: 30px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); cursor: pointer; transition: all 0.3s ease; text-align: center; }
    .reporte-card:hover { transform: translateY(-4px); box-shadow: 0 6px 20px rgba(0,0,0,0.15); }
    .reporte-icon { font-size: 48px; margin-bottom: 16px; }
    .reporte-card h3 { color: #2c3e50; margin: 0 0 12px 0; font-size: 20px; }
    .reporte-card p { color: #7f8c8d; margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; }
    .loading-modal { background: white; padding: 40px; border-radius: 12px; text-align: center; }
    .spinner { border: 4px solid #f3f3f3; border-top: 4px solid #10b981; border-radius: 50%; width: 50px; height: 50px; animation: spin 1s linear infinite; margin: 0 auto 20px; }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .alert { margin: 16px 0; padding: 12px 16px; border-radius: 8px; font-size: 14px; }
    .alert.success { background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; }
    .alert.error { background: #fef2f2; color: #b91c1c; border: 1px solid #fecaca; }
  `]
})
export class ReportesComponent {
  generando = signal(false);
  mensaje = signal('');
  error = signal('');

  constructor(private reporteService: ReporteService) {}

  generarReporte(tipo: TipoReporte): void {
    this.generando.set(true);
    this.mensaje.set('');
    this.error.set('');
    this.reporteService.generarReporte({ tipo }).subscribe({
      next: (response) => {
        this.generando.set(false);
        const texto = response.mensaje ?? `Reporte ${response.nombreArchivo} generado correctamente.`;
        this.mensaje.set(texto);
      },
      error: (err) => {
        this.generando.set(false);
        this.error.set(err.message ?? 'Error al generar reporte');
      }
    });
  }
}
