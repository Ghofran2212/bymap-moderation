const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  // Refuser les objets évite les injections du type { "$ne": null }
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email et mot de passe requis' });
  }
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  const ok = user?.passwordHash && !user.suspendedAt && (await bcrypt.compare(password, user.passwordHash));
  if (!ok || user.role === 'user') return res.status(401).json({ error: 'Identifiants invalides' });

  const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.json({ token, user: { name: user.name, role: user.role } });
});

module.exports = router;
