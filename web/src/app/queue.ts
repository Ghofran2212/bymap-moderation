import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { API, role } from './api';

@Component({
  selector: 'app-queue',
  imports: [FormsModule, DatePipe],
  template: `
    <h2>File de modération ({{ total() }})</h2>
    <select [(ngModel)]="status" (change)="load(1)">
      <option value="open">Ouverts</option><option value="closed">Traités</option>
    </select>
    <select [(ngModel)]="reason" (change)="load(1)">
      <option value="">Tous les motifs</option>
      @for (r of reasons; track r[0]) { <option [value]="r[0]">{{ r[1] }}</option> }
    </select>
    <select [(ngModel)]="city" (change)="load(1)">
      <option value="">Toutes les villes</option>
      @for (c of cities(); track c._id) { <option [value]="c._id">{{ c.name }}</option> }
    </select>
    <p class="error">{{ message() }}</p>
    <div class="columns">
      <div>
        <table>
          <tr><th>Date</th><th>Motif</th><th>Ville</th><th>Publication</th></tr>
          @for (r of items(); track r._id) {
            <tr class="row" (click)="open(r._id)">
              <td>{{ r.createdAt | date: 'dd/MM HH:mm' }}</td><td>{{ r.reason }}</td>
              <td>{{ r.city?.name }}</td><td>{{ r.post?.text }}</td>
            </tr>
          }
        </table>
        <button [disabled]="page === 1" (click)="load(page - 1)">Précédent</button>
        <button [disabled]="page * 20 >= total()" (click)="load(page + 1)">Suivant</button>
      </div>
      @if (selected(); as s) {
        <aside>
          <h3>{{ s.post.text }}</h3>
          <p>Auteur : {{ s.post.author.name }} ({{ s.post.author.warnings }} avertissement(s))</p>
          <p>Motif : {{ s.reason }} · Publication : {{ s.post.status }}</p>
          @if (s.status === 'open') {
            <select [(ngModel)]="action">
              <option value="dismiss">Classer sans suite</option>
              <option value="remove_post">Retirer la publication</option>
              <option value="warn_author">Avertir l’auteur</option>
              @if (isAdmin) { <option value="suspend_author">Suspendre l’auteur</option> }
            </select>
            <textarea [(ngModel)]="justification" placeholder="Motif écrit (obligatoire)"></textarea>
            <button [disabled]="!justification.trim()" (click)="decide()">Valider</button>
          } @else {
            <p>Décision : {{ s.decision.action }} — {{ s.decision.justification }}</p>
          }
        </aside>
      }
    </div>`,
})
export class Queue {
  private http = inject(HttpClient);
  reasons = [['spam', 'Spam'], ['scam', 'Arnaque'], ['hate', 'Contenu haineux'], ['other', 'Autre']];
  isAdmin = role() === 'admin';
  items = signal<any[]>([]);
  cities = signal<any[]>([]);
  total = signal(0);
  selected = signal<any>(null);
  message = signal('');
  status = 'open';
  reason = '';
  city = '';
  page = 1;
  action = 'dismiss';
  justification = '';

  constructor() {
    this.http.get<any>(`${API}/stats`).subscribe((s) => this.cities.set(s.cities));
    this.load(1);
  }

  load(page: number) {
    this.page = page;
    this.selected.set(null);
    const params: Record<string, string | number> = { status: this.status, page };
    if (this.reason) params['reason'] = this.reason;
    if (this.city) params['city'] = this.city;
    this.http.get<any>(`${API}/reports`, { params }).subscribe((r) => {
      this.items.set(r.items);
      this.total.set(r.total);
    });
  }

  open(id: string) {
    this.action = 'dismiss';
    this.justification = '';
    this.message.set('');
    this.http.get<any>(`${API}/reports/${id}`).subscribe((r) => this.selected.set(r));
  }

  decide() {
    const body = { action: this.action, justification: this.justification };
    this.http.post(`${API}/reports/${this.selected()._id}/decision`, body).subscribe({
      next: () => this.load(1),
      error: (e) => this.message.set(e.error?.error ?? 'Erreur'),
    });
  }
}
