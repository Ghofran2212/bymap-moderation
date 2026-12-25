import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { role } from './api';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  template: `
    @if (role()) {
      <nav>
        <a routerLink="/">File</a> <a routerLink="/stats">Statistiques</a>
        @if (role() === 'admin') { <a routerLink="/audit">Journal</a> }
        <button (click)="logout()">Déconnexion</button>
      </nav>
    }
    <router-outlet />`,
})
export class App {
  private router = inject(Router);
  role = role;
  logout() { sessionStorage.clear(); this.router.navigate(['/login']); }
}
