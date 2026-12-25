const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { User, AuditLog } = require('../src/models');

process.env.JWT_SECRET = 'secret-de-test';
const bearer = () => `Bearer ${jwt.sign({ sub: 'abc' }, process.env.JWT_SECRET)}`;
// Les modèles sont simulés : ces tests n'ont pas besoin de MongoDB
const connectedAs = (role) => jest.spyOn(User, 'findById').mockResolvedValue({ role });
afterEach(() => jest.restoreAllMocks());

test('sans token : 401', async () => {
  await request(app).get('/api/audit-logs').expect(401);
});

test('un modérateur ne consulte pas le journal : 403', async () => {
  connectedAs('moderator');
  await request(app).get('/api/audit-logs').set('Authorization', bearer()).expect(403);
});

test('un administrateur consulte le journal : 200', async () => {
  connectedAs('admin');
  jest.spyOn(AuditLog, 'find').mockReturnValue({ sort: () => ({ limit: () => ({ populate: async () => [] }) }) });
  await request(app).get('/api/audit-logs').set('Authorization', bearer()).expect(200);
});

test('login avec un objet à la place de l’email : 400', async () => {
  await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: 'x' }).expect(400);
});
