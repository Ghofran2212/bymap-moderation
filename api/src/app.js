const express = require('express');
const cors = require('cors');
const { authenticate, requireRole } = require('./middleware/auth');
const { AuditLog } = require('./models');

const app = express();
app.use(cors({ origin: 'http://localhost:4200' }));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));

// Journal : administrateur seulement, lecture seule (aucune route d'écriture)
app.get('/api/audit-logs', authenticate, requireRole('admin'), async (req, res) => {
  res.json(await AuditLog.find().sort({ at: -1 }).limit(100));
});

module.exports = app;
