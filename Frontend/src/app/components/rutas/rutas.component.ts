import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RutaService } from '../../services/ruta.service';
import { ClienteService } from '../../services/cliente.service';
import { VendedorService } from '../../services/vendedor.service';
import { Ruta, ClienteRuta } from '../../models/ruta.model';
import { Cliente } from '../../models/cliente.model';
import { Vendedor } from '../../models/vendedor.model';

@Component({
  selector: 'app-rutas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-container">
      <div class="page-header">
        <div>
          <h1>Gestión de Rutas</h1>
          <p>Planifique rutas y gestione tiempos de recorrido</p>
        </div>
        <button class="btn btn-primary" (click)="openForm()">➕ Nueva Ruta</button>
      </div>

      @if (loading()) {
        <div class="loading">Cargando rutas...</div>
      } @else {
        <div class="cards-grid">
          @for (ruta of rutas(); track ruta.id) {
            <div class="ruta-card">
              <h3>{{ ruta.nombre }}</h3>
              <p>{{ ruta.descripcion }}</p>
              <div class="ruta-info">
                <span>👥 {{ ruta.clientesOrdenados.length }} clientes</span>
                <span>⏱️ {{ ruta.tiempoTotalPlanificado || 0 }} min</span>
                @if (ruta.distanciaTotal) {
                  <span>📍 {{ ruta.distanciaTotal }} km</span>
                }
              </div>
              <div class="ruta-actions">
                <button class="btn btn-secondary" (click)="openForm(ruta)">✏️ Editar</button>
                <button class="btn btn-danger" (click)="deleteRuta(ruta)">🗑️</button>
              </div>
            </div>
          } @empty {
            <div class="empty-state">No hay rutas registradas</div>
          }
        </div>
      }

      @if (showForm()) {
        <div class="modal-overlay" (click)="closeForm()">
          <div class="modal-content large" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h2>{{ editMode() ? 'Editar Ruta' : 'Nueva Ruta' }}</h2>
              <button class="close-btn" (click)="closeForm()">✕</button>
            </div>
            <form (ngSubmit)="onSubmit()" class="form">
              <div class="form-row">
                <div class="form-group">
                  <label>Nombre de Ruta *</label>
                  <input type="text" [(ngModel)]="currentRuta.nombre" name="nombre" required/>
                </div>
                <div class="form-group">
                  <label>Distancia Total (km)</label>
                  <input
                    type="number"
                    [(ngModel)]="currentRuta.distanciaTotal"
                    name="distancia"
                    step="0.1"
                    (ngModelChange)="onDistanciaTotalChange($event)"
                  />
                </div>
              </div>
              <div class="form-row">
                <div class="form-group">
                  <label>Vendedor Responsable *</label>
                  <select [(ngModel)]="currentRuta.dpiVendedor" name="dpiVendedor" required>
                    <option value="">Selecciona vendedor...</option>
                    @for (v of vendedores(); track v.dpi) {
                      <option [value]="v.dpi">{{ v.nombre }} ({{ v.dpi }})</option>
                    }
                  </select>
                </div>
                <div class="form-group">
                  <label>Fecha Programada *</label>
                  <input type="date" [(ngModel)]="currentRuta.fecha" name="fecha" required/>
                </div>
              </div>
              <div class="form-group">
                <label>Descripción *</label>
                <textarea [(ngModel)]="currentRuta.descripcion" name="descripcion" rows="3" required></textarea>
              </div>
              <div class="clientes-section">
                <h3>Orden de Clientes</h3>
                <p class="hint">Los tiempos se calculan automáticamente: 90 min por cada 60 km totales + entre 60 y 120 min por cliente según cuántos visites en la jornada.</p>
                @for (cliente of currentRuta.clientesOrdenados; track $index) {
                  <div class="cliente-item">
                    <span class="orden">#{{ cliente.orden }}</span>
                    <select
                      [(ngModel)]="cliente.clienteNit"
                      [name]="'nit_'+$index"
                      (ngModelChange)="onClienteSeleccionado(cliente, $event)"
                      required
                    >
                      <option value="">Selecciona cliente...</option>
                      @for (opcion of clientes(); track opcion.nit) {
                        <option [value]="opcion.nit">{{ opcion.nombre }} ({{ opcion.nit }})</option>
                      }
                    </select>
                    <input type="text" [value]="cliente.clienteNombre" readonly placeholder="Nombre"/>
                    <span class="tiempo-chip">{{ cliente.tiempoEstimadoVisita || 0 }} min</span>
                    <button type="button" class="btn-icon" (click)="removeCliente($index)">❌</button>
                  </div>
                }
                <button type="button" class="btn btn-secondary" (click)="addCliente()">➕ Agregar Cliente</button>
              </div>
              <div class="plan-summary">
                <div class="summary-box">
                  <span class="summary-label">Tiempo total planificado</span>
                  <span class="summary-value">{{ formatTiempoPlanificado() }}</span>
                </div>
                <div class="summary-box">
                  <span class="summary-label">Clientes</span>
                  <span class="summary-value">{{ tiempoCalculado().clientesCount }}</span>
                </div>
                <div class="summary-box">
                  <span class="summary-label">Minutos por distancia</span>
                  <span class="summary-value">{{ tiempoCalculado().distanceMinutes }} min</span>
                </div>
                <div class="summary-box">
                  <span class="summary-label">Km considerados</span>
                  <span class="summary-value">{{ tiempoCalculado().totalKm | number:'1.0-2' }} km</span>
                </div>
                <div class="summary-box">
                  <span class="summary-label">Minutos por cliente</span>
                  <span class="summary-value">{{ tiempoCalculado().perClientMinutes }} min</span>
                </div>
              </div>
              @if (error()) {
                <div class="error-message">{{ error() }}</div>
              }
              <div class="form-actions">
                <button type="button" class="btn btn-secondary" (click)="closeForm()">Cancelar</button>
                <button type="submit" class="btn btn-primary" [disabled]="loading()">Guardar</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    @import '../clientes/clientes.component.css';
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 20px; }
    .ruta-card { background: white; padding: 24px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .ruta-card h3 { margin: 0 0 8px 0; color: #2c3e50; }
    .ruta-card p { color: #7f8c8d; margin: 0 0 16px 0; }
    .ruta-info { display: flex; gap: 16px; margin-bottom: 16px; flex-wrap: wrap; }
    .ruta-info span { font-size: 14px; color: #7f8c8d; }
    .ruta-actions { display: flex; gap: 8px; }
    .modal-content.large { max-width: 900px; }
    .clientes-section { margin: 20px 0; }
    .clientes-section h3 { font-size: 18px; margin-bottom: 8px; }
    .hint { font-size: 12px; color: #7f8c8d; margin-bottom: 16px; }
    .cliente-item { display: flex; gap: 12px; margin-bottom: 12px; align-items: center; }
    .orden { background: #10b981; color: white; padding: 8px 12px; border-radius: 6px; font-weight: bold; min-width: 40px; text-align: center; }
  .cliente-item input { flex: 1; padding: 10px; border: 2px solid #e0e0e0; border-radius: 6px; }
  .tiempo-chip { background: #eef2ff; color: #312e81; border-radius: 999px; padding: 8px 14px; font-weight: 600; font-size: 14px; }
    .empty-state { grid-column: 1 / -1; text-align: center; padding: 60px; color: #7f8c8d; }
    .plan-summary { display: flex; flex-wrap: wrap; gap: 16px; margin: 24px 0; }
    .summary-box { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 10px; padding: 12px 16px; min-width: 160px; display: flex; flex-direction: column; gap: 4px; }
    .summary-label { font-size: 12px; color: #047857; letter-spacing: 0.05em; text-transform: uppercase; }
    .summary-value { font-size: 16px; font-weight: 600; color: #065f46; }
  `]
})
export class RutasComponent implements OnInit {
  rutas = signal<Ruta[]>([]);
  showForm = signal(false);
  editMode = signal(false);
  loading = signal(false);
  error = signal('');
  clientes = signal<Cliente[]>([]);
  vendedores = signal<Vendedor[]>([]);
  currentRuta: Ruta = this.getEmptyRuta();
  tiempoCalculado = signal<PlanificacionResumen>({
    totalKm: 0,
    distanceMinutes: 0,
    perClientMinutes: 0,
    clientesMinutes: 0,
    totalMinutes: 0,
    clientesCount: 0
  });

  private readonly MINUTES_PER_KM = 90 / 60; // 1.5 minutos por kilómetro según la guía

  constructor(
    private rutaService: RutaService,
    private clienteService: ClienteService,
    private vendedorService: VendedorService
  ) {}

  ngOnInit(): void {
    this.loadRutas();
    this.loadClientes();
    this.loadVendedores();
    this.recalculatePlanificacion();
  }

  loadRutas(): void {
    this.loading.set(true);
    this.rutaService.getAll().subscribe({
      next: (data) => {
        this.rutas.set(data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  openForm(ruta?: Ruta): void {
    this.currentRuta = ruta ? JSON.parse(JSON.stringify(ruta)) : this.getEmptyRuta();
    this.editMode.set(!!ruta);
    this.showForm.set(true);
    this.recalculatePlanificacion();
  }

  closeForm(): void {
    this.showForm.set(false);
    this.error.set('');
  }

  addCliente(): void {
    this.currentRuta.clientesOrdenados.push({
      orden: this.currentRuta.clientesOrdenados.length + 1,
      clienteId: undefined,
      clienteNit: '',
      clienteNombre: '',
      tiempoEstimadoVisita: 90
    });
    this.recalculatePlanificacion();
  }

  removeCliente(index: number): void {
    this.currentRuta.clientesOrdenados.splice(index, 1);
    this.currentRuta.clientesOrdenados.forEach((c, i) => c.orden = i + 1);
    this.recalculatePlanificacion();
  }

  onClienteSeleccionado(cliente: ClienteRuta, nit: string): void {
    if (!nit) {
      cliente.clienteNit = '';
      cliente.clienteNombre = '';
      cliente.clienteId = undefined;
      this.recalculatePlanificacion();
      return;
    }

    const match = this.clientes().find((c) => c.nit === nit);
    cliente.clienteNit = nit;
    cliente.clienteNombre = match?.nombre ?? '';
    cliente.clienteId = match?.id;
    this.recalculatePlanificacion();
  }

  onSubmit(): void {
    if (this.currentRuta.clientesOrdenados.length === 0) {
      this.error.set('Agrega al menos un cliente a la ruta.');
      return;
    }

    if (this.currentRuta.clientesOrdenados.some((c) => !c.clienteNit)) {
      this.error.set('Selecciona un cliente válido para cada orden.');
      return;
    }

    if (!this.currentRuta.dpiVendedor) {
      this.error.set('Selecciona el vendedor responsable.');
      return;
    }

    if (!this.currentRuta.fecha) {
      this.error.set('Selecciona la fecha programada.');
      return;
    }

    this.recalculatePlanificacion();
    this.loading.set(true);
    const operation = this.editMode() 
      ? this.rutaService.update(this.currentRuta.id!, this.currentRuta)
      : this.rutaService.create(this.currentRuta);
    
    operation.subscribe({
      next: () => {
        this.loadRutas();
        this.closeForm();
      },
      error: (err) => {
        this.error.set(err.message);
        this.loading.set(false);
      }
    });
  }

  deleteRuta(ruta: Ruta): void {
    if (confirm(`¿Eliminar ruta ${ruta.nombre}?`)) {
      this.rutaService.delete(ruta.id!).subscribe({
        next: () => this.loadRutas(),
        error: (err) => alert('Error: ' + err.message)
      });
    }
  }

  private loadClientes(): void {
    this.clienteService.getAll().subscribe({
      next: (clientes) => this.clientes.set(clientes),
      error: () => this.clientes.set([])
    });
  }

  private loadVendedores(): void {
    this.vendedorService.getAll().subscribe({
      next: (vendedores) => this.vendedores.set(vendedores),
      error: () => this.vendedores.set([])
    });
  }

  onDistanciaTotalChange(value: unknown): void {
    const parsed = Number(value);
    this.currentRuta.distanciaTotal = Number.isFinite(parsed) ? parsed : undefined;
    this.recalculatePlanificacion();
  }

  formatTiempoPlanificado(): string {
    const total = this.tiempoCalculado().totalMinutes;
    if (!total) {
      return '0 min';
    }

    const hours = Math.floor(total / 60);
    const minutes = total % 60;

    if (hours > 0 && minutes > 0) {
      return `${hours} h ${minutes} min`;
    }

    if (hours > 0) {
      return `${hours} h`;
    }

    return `${minutes} min`;
  }

  private recalculatePlanificacion(): void {
    const clientes = this.currentRuta.clientesOrdenados;
    const clientesCount = clientes.length;

    const totalKmFromInput = Number(this.currentRuta.distanciaTotal ?? 0);
    const totalKmFromSegments = clientes.reduce((sum, cliente) => {
      const value = Number(cliente.distanciaAlSiguiente ?? 0);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);

    const totalKm = totalKmFromInput > 0 ? totalKmFromInput : totalKmFromSegments;
    const perClientMinutes = clientesCount === 0 ? 0 : this.calculatePerClientMinutes(clientesCount);

    clientes.forEach((cliente) => {
      cliente.tiempoEstimadoVisita = perClientMinutes;
    });

    const clientesMinutes = clientes.reduce((sum, cliente) => {
      const value = Number(cliente.tiempoEstimadoVisita ?? perClientMinutes);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);

    const distanceMinutes = totalKm * this.MINUTES_PER_KM;
    const totalMinutes = Math.round(distanceMinutes + clientesMinutes);

    this.tiempoCalculado.set({
      totalKm,
      distanceMinutes: Math.round(distanceMinutes),
      perClientMinutes,
      clientesMinutes,
      totalMinutes,
      clientesCount
    });

    this.currentRuta.kilometrosEstimados = Number.isFinite(totalKm) ? Number(totalKm.toFixed(2)) : undefined;
    this.currentRuta.tiempoTotalPlanificado = totalMinutes;
    this.currentRuta.tiempoPlanificadoMin = totalMinutes;
  }

  private calculatePerClientMinutes(clientesCount: number): number {
    if (clientesCount <= 0) {
      return 0;
    }

    const calculated = 120 - (clientesCount - 1) * 10;
    return Math.max(60, Math.min(120, Math.round(calculated)));
  }

  private getEmptyRuta(): Ruta {
    return {
      nombre: '',
      descripcion: '',
      clientesOrdenados: [],
      fechaCreacion: new Date(),
      dpiVendedor: '',
      fecha: new Date().toISOString().split('T')[0],
      tiempoTotalPlanificado: 0,
      tiempoPlanificadoMin: 0,
      kilometrosEstimados: 0
    } as Ruta;
  }
}

interface PlanificacionResumen {
  totalKm: number;
  distanceMinutes: number;
  perClientMinutes: number;
  clientesMinutes: number;
  totalMinutes: number;
  clientesCount: number;
}
