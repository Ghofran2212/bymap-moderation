import { Component, inject, signal } from '@angular/core';
import { DatePipe, JsonPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { API } from './api';

@Component({
  selector: 'app-audit',
  imports: [DatePipe, JsonPipe],
  template: `
    <h2>Journal d’audit</h2>
    <table>
      <tr><th>Quand</th><th>Qui</th><th>Action</th><th>Avant</th><th>Après</th></tr>
      @for (l of logs(); track l._id) {
        <tr><td>{{ l.at | date: 'dd/MM HH:mm' }}</td><td>{{ l.actor?.name }}</td><td>{{ l.action }} {{ l.target }}</td>
          <td>{{ l.before | json }}</td><td>{{ l.after | json }}</td></tr>
      }
    </table>`,
})
export class Audit {
  logs = signal<any[]>([]);
  constructor() {
    inject(HttpClient).get<any[]>(`${API}/audit-logs`).subscribe((l) => this.logs.set(l));
  }
}

@Component({
  selector: 'app-stats',
  template: `
    <h2>Statistiques</h2>
    <p>Délai moyen de traitement : {{ data()?.averageProcessingHours ?? '—' }} h</p>
    <table>
      <tr><th>Jour</th><th>Ville</th><th>Reçus</th><th>Traités</th></tr>
      @for (d of data()?.daily; track d.day + d.city) {
        <tr><td>{{ d.day }}</td><td>{{ d.city }}</td><td>{{ d.received }}</td><td>{{ d.processed }}</td></tr>
      }
    </table>`,
})
export class Stats {
  data = signal<any>(null);
  constructor() {
    inject(HttpClient).get(`${API}/stats`).subscribe((s) => this.data.set(s));
  }
}
