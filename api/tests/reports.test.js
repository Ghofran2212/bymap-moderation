const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../src/app');
const { User, Post, Report, AuditLog } = require('../src/models');

process.env.JWT_SECRET = 'secret-de-test';
const ID = 'a'.repeat(24);
const bearer = () => `Bearer ${jwt.sign({ sub: ID }, process.env.JWT_SECRET)}`;
const query = (value) => ({ session: async () => value });
const staff = (role) => jest.spyOn(User, 'findById').mockResolvedValueOnce({ _id: ID, role });
const decide = (body) => request(app).post(`/api/reports/${ID}/decision`).set('Authorization', bearer()).send(body);
afterEach(() => jest.restoreAllMocks());

test('un modérateur ne peut pas suspendre un compte : 403', async () => {
  staff('moderator');
  await decide({ action: 'suspend_author', justification: 'récidive' }).expect(403);
});

test('une décision sans motif est refusée : 400', async () => {
  staff('moderator');
  await decide({ action: 'dismiss', justification: '  ' }).expect(400);
});

test('un filtre invalide est refusé : 400', async () => {
  staff('moderator');
  await request(app).get('/api/reports?status=x').set('Authorization', bearer()).expect(400);
});

test('une décision clôt tous les signalements ouverts et écrit le journal', async () => {
  const post = { _id: 'p1', author: 'u1', status: 'visible', save: jest.fn() };
  const author = { role: 'user', warnings: 0, suspendedAt: null, save: jest.fn() };
  staff('moderator').mockReturnValueOnce(query(author));
  jest.spyOn(mongoose.connection, 'transaction').mockImplementation((fn) => fn(null));
  jest.spyOn(Report, 'findById').mockReturnValue(query({ status: 'open', post: 'p1' }));
  jest.spyOn(Post, 'findById').mockReturnValue(query(post));
  jest.spyOn(Report, 'countDocuments').mockReturnValue(query(2));
  const close = jest.spyOn(Report, 'updateMany').mockResolvedValue({ modifiedCount: 2 });
  const log = jest.spyOn(AuditLog, 'create').mockResolvedValue([]);

  const res = await decide({ action: 'remove_post', justification: 'arnaque' }).expect(200);

  expect(res.body.closedReports).toBe(2);
  expect(post.status).toBe('removed');
  expect(close.mock.calls[0][0]).toEqual({ post: 'p1', status: 'open' });
  expect(log).toHaveBeenCalledTimes(1);
});
