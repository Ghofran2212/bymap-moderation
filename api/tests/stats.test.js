const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const { User, Report, City } = require('../src/models');

process.env.JWT_SECRET = 'secret-de-test';
afterEach(() => jest.restoreAllMocks());

test('les statistiques regroupent reçus, traités et délai moyen', async () => {
  const group = (count) => [{ _id: { day: '2026-12-20', city: 'c1' }, count }];
  jest.spyOn(User, 'findById').mockResolvedValue({ role: 'moderator' });
  jest.spyOn(Report, 'aggregate')
    .mockResolvedValueOnce(group(3))
    .mockResolvedValueOnce(group(2))
    .mockResolvedValueOnce([{ ms: 5400000 }]);
  jest.spyOn(City, 'find').mockResolvedValue([{ _id: 'c1', name: 'Sfax' }]);

  const res = await request(app).get('/api/stats')
    .set('Authorization', `Bearer ${jwt.sign({ sub: 'x' }, process.env.JWT_SECRET)}`)
    .expect(200);

  expect(res.body.daily).toEqual([{ day: '2026-12-20', city: 'Sfax', received: 3, processed: 2 }]);
  expect(res.body.averageProcessingHours).toBe(1.5);
});
