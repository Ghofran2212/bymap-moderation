require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');

async function start() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) throw new Error('MONGO_URI et JWT_SECRET requis dans .env');
  await mongoose.connect(process.env.MONGO_URI);
  app.listen(3000, () => console.log('API sur http://localhost:3000'));
}

start().catch((e) => { console.error(e.message); process.exit(1); });
