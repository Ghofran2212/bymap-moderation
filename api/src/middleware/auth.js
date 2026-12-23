const jwt = require('jsonwebtoken');
const { User } = require('../models');

// Vérifie le token, puis relit l'utilisateur : un compte suspendu perd l'accès tout de suite
async function authenticate(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) return res.status(401).json({ error: 'Token manquant' });
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ error: 'Token invalide ou expiré' });
  }
  const user = await User.findById(payload.sub);
  if (!user || user.suspendedAt) return res.status(401).json({ error: 'Compte indisponible' });
  req.user = user;
  next();
}

const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Accès refusé' });

module.exports = { authenticate, requireRole };
