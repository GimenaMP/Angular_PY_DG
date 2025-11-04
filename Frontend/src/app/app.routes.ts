import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { LoginComponent } from './components/login/login.component';
import { LayoutComponent } from './components/layout/layout.component';
import { DashboardComponent } from './components/dashboard/dashboard.component';
import { ClientesComponent } from './components/clientes/clientes.component';
import { ProductosComponent } from './components/productos/productos.component';
import { VendedoresComponent } from './components/vendedores/vendedores.component';
import { RutasComponent } from './components/rutas/rutas.component';
import { ReportesComponent } from './components/reportes/reportes.component';
import { CargaDatosComponent } from './components/carga-datos/carga-datos.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard', component: DashboardComponent },
      { path: 'clientes', component: ClientesComponent },
      { path: 'productos', component: ProductosComponent },
      { path: 'vendedores', component: VendedoresComponent },
      { path: 'rutas', component: RutasComponent },
      { path: 'reportes', component: ReportesComponent },
      { path: 'carga-datos', component: CargaDatosComponent }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
