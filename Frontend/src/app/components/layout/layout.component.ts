import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent {
  sidebarOpen = true;

  menuItems = [
    { icon: '📊', label: 'Dashboard', route: '/dashboard' },
    { icon: '👥', label: 'Clientes', route: '/clientes' },
    { icon: '📦', label: 'Productos', route: '/productos' },
    { icon: '🚶', label: 'Vendedores', route: '/vendedores' },
    { icon: '🗺️', label: 'Rutas', route: '/rutas' },
    { icon: '📄', label: 'Reportes', route: '/reportes' },
    { icon: '📤', label: 'Carga de Datos', route: '/carga-datos' }
  ];

  constructor(
    public authService: AuthService,
    private router: Router
  ) {}

  toggleSidebar(): void {
    this.sidebarOpen = !this.sidebarOpen;
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
