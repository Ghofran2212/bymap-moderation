import { Component, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { API } from './api';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  template: `
    <h2>Connexion</h2>
    <input [(ngModel)]="email" placeholder="Email" type="email">
    <input [(ngModel)]="password" placeholder="Mot de passe" type="password" (keyup.enter)="login()">
    <button (click)="login()">Se connecter</button>
    <p class="error">{{ error() }}</p>`,
})
export class Login {
  private http = inject(HttpClient);
  private router = inject(Router);
  email = '';
  password = '';
  error = signal('');

  login() {
    this.http.post<any>(`${API}/auth/login`, { email: this.email, password: this.password }).subscribe({
      next: (r) => {
        sessionStorage.setItem('token', r.token);
        sessionStorage.setItem('role', r.user.role);
        this.router.navigate(['/']);
      },
      error: (e) => this.error.set(e.error?.error ?? 'API injoignable'),
    });
  }
}
