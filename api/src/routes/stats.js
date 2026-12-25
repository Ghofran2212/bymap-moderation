const router = require('express').Router();
const { Report, City } = require('../models');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('moderator', 'admin'));

// Nombre de signalements par jour (heure de Tunis) et par ville
const perDayAndCity = (field, match = {}) => Report.aggregate([
  { $match: match },
  { $group: {
    _id: { day: { $dateToString: { format: '%Y-%m-%d', date: `$${field}`, timezone: 'Africa/Tunis' } }, city: '$city' },
    count: { $sum: 1 },
  } },
  { $sort: { '_id.day': 1 } },
]);

router.get('/', async (req, res) => {
  const closed = { status: 'closed' };
  const [received, processed, delay, cities] = await Promise.all([
    perDayAndCity('createdAt'),
    perDayAndCity('decision.at', closed),
    Report.aggregate([
      { $match: closed },
      { $group: { _id: null, ms: { $avg: { $subtract: ['$decision.at', '$createdAt'] } } } },
    ]),
    City.find(),
  ]);

  const names = new Map(cities.map((c) => [String(c._id), c.name]));
  const rows = new Map();
  const add = (list, key) => list.forEach(({ _id, count }) => {
    const id = `${_id.day}|${_id.city}`;
    if (!rows.has(id)) rows.set(id, { day: _id.day, city: names.get(String(_id.city)), received: 0, processed: 0 });
    rows.get(id)[key] = count;
  });
  add(received, 'received');
  add(processed, 'processed');

  res.json({
    daily: [...rows.values()].sort((a, b) => a.day.localeCompare(b.day) || String(a.city).localeCompare(String(b.city))),
    averageProcessingHours: delay.length ? Math.round(delay[0].ms / 360000) / 10 : null,
    cities: cities.map((c) => ({ _id: c._id, name: c.name })),
  });
});

module.exports = router;
