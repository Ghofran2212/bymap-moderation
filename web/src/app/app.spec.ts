import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

it('crée l’application', async () => {
  await TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] }).compileComponents();
  expect(TestBed.createComponent(App).componentInstance).toBeTruthy();
});
