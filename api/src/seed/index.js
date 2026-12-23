require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { City, Zone, User, Post, Report, AuditLog } = require('../models');
const { buildData } = require('./data');

async function main() {
  const { MONGO_URI, SEED_PASSWORD } = process.env;
  if (!MONGO_URI || !SEED_PASSWORD) throw new Error('MONGO_URI et SEED_PASSWORD sont requis dans .env');

  await mongoose.connect(MONGO_URI);
  // Accès direct à la collection : réinitialise la base de démo, journal compris
  for (const m of [City, Zone, User, Post, Report, AuditLog]) {
    await m.init();
    await m.collection.deleteMany({});
  }

  const d = buildData(await bcrypt.hash(SEED_PASSWORD, 10));
  await City.insertMany(d.cities);
  await Zone.insertMany(d.zones);
  await User.insertMany(d.users);
  await Post.insertMany(d.posts);
  await Report.insertMany(d.reports);
  await AuditLog.insertMany(d.audits);
  console.log(`Seed terminé : ${d.users.length} utilisateurs, ${d.posts.length} publications, ${d.reports.length} signalements`);
}

main()
  .catch((e) => { console.error(e.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
