import { Routes } from '@angular/router';
import { adminOnly, loggedIn } from './api';
import { Login } from './login';
import { Queue } from './queue';
import { Audit, Stats } from './pages';

export const routes: Routes = [
  { path: 'login', component: Login },
  { path: '', component: Queue, canActivate: [loggedIn] },
  { path: 'stats', component: Stats, canActivate: [loggedIn] },
  { path: 'audit', component: Audit, canActivate: [loggedIn, adminOnly] },
  { path: '**', redirectTo: '' },
];
