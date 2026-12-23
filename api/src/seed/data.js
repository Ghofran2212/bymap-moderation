const { Types } = require('mongoose');
const { REASONS } = require('../models');

// Générateur pseudo-aléatoire à graine fixe : mêmes tirages à chaque exécution
let s = 2027;
const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
const int = (n) => Math.floor(rand() * n);
const pick = (a) => a[int(a.length)];
const id = () => new Types.ObjectId();
const DAY = 86400000;

function buildData(passwordHash, now = Date.now()) {
  const cities = ['Sidi Bouzid', 'Tunis', 'Sfax'].map((name) => ({ _id: id(), name }));
  const zones = Array.from({ length: 10 }, (_, i) => ({
    _id: id(), name: `Zone ${i + 1}`, city: cities[i % 3]._id,
  }));
  const citizens = Array.from({ length: 50 }, (_, i) => ({
    _id: id(), name: `Utilisateur ${i + 1}`, email: `user${i + 1}@demo.test`,
    city: cities[i % 3]._id, warnings: 0,
  }));
  const staff = ['admin', 'moderator'].map((role) => ({
    _id: id(), name: role, email: `${role}@demo.test`, role, passwordHash,
  }));
  const posts = Array.from({ length: 200 }, (_, i) => {
    const zone = pick(zones);
    return {
      _id: id(), author: pick(citizens)._id, zone: zone._id, city: zone.city,
      text: `Publication de démonstration n°${i + 1}`, status: 'visible',
      createdAt: new Date(now - 30 * DAY - int(30 * DAY)),
    };
  });

  // 60 signalements sur 30 publications (2 chacune), répartis sur les 30 derniers jours
  const reports = [];
  const audits = [];
  posts.slice(0, 30).forEach((post, i) => {
    const first = now - (29 - i) * DAY - (1 + int(20)) * 3600000;
    const pair = [0, 1].map((k) => ({
      _id: id(), post: post._id, city: post.city, reason: pick(REASONS), status: 'open',
      reporter: citizens.filter((u) => u._id !== post.author)[i + k]._id,
      createdAt: new Date(Math.min(first + k * 600000, now)),
    }));
    reports.push(...pair);

    if (i % 3 === 2) return; // une publication sur trois reste à traiter
    const action = i % 2 ? 'dismiss' : 'remove_post';
    const by = staff[1]._id;
    const at = new Date(Math.min(+pair[1].createdAt + (1 + int(12)) * 3600000, now));
    const justification = 'Décision de démonstration';
    pair.forEach((r) => Object.assign(r, { status: 'closed', decision: { action, justification, by, at } }));
    if (action === 'remove_post') post.status = 'removed';
    audits.push({
      _id: id(), actor: by, action, targetType: 'Post', target: post._id, at,
      before: { postStatus: 'visible', openReports: 2 },
      after: { postStatus: post.status, openReports: 0, justification },
    });
  });

  return { cities, zones, users: [...staff, ...citizens], posts, reports, audits };
}

module.exports = { buildData };
