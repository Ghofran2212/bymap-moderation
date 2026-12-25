const express = require('express');
const cors = require('cors');
const { authenticate, requireRole } = require('./middleware/auth');
const { AuditLog } = require('./models');

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/stats', require('./routes/stats'));

// Journal : administrateur seulement, lecture seule (aucune route d'écriture)
app.get('/api/audit-logs', authenticate, requireRole('admin'), async (req, res) => {
  res.json(await AuditLog.find().sort({ at: -1 }).limit(100).populate('actor', 'name role'));
});

// Erreurs : message clair pour le client, détail gardé côté serveur
app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Erreur serveur' : err.message });
});

module.exports = app;
