const { Schema, model } = require('mongoose');

const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const createdAt = { type: Date, default: Date.now };

const REASONS = ['spam', 'scam', 'hate', 'other'];
const ACTIONS = ['dismiss', 'remove_post', 'warn_author', 'suspend_author'];

const City = model('City', new Schema({ name: { type: String, required: true, unique: true } }));

const Zone = model('Zone', new Schema({ name: { type: String, required: true }, city: ref('City') }));

const User = model('User', new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, select: false },
  role: { type: String, enum: ['user', 'moderator', 'admin'], default: 'user' },
  city: { type: Schema.Types.ObjectId, ref: 'City' },
  warnings: { type: Number, default: 0 },
  suspendedAt: { type: Date, default: null },
}));

const Post = model('Post', new Schema({
  author: ref('User'),
  zone: ref('Zone'),
  city: ref('City'),
  text: { type: String, required: true },
  status: { type: String, enum: ['visible', 'removed'], default: 'visible' },
  createdAt,
}));

const reportSchema = new Schema({
  post: ref('Post'),
  reporter: ref('User'),
  city: ref('City'), // copié depuis la publication pour filtrer et agréger sans jointure
  reason: { type: String, enum: REASONS, required: true },
  status: { type: String, enum: ['open', 'closed'], default: 'open' },
  decision: {
    action: { type: String, enum: ACTIONS },
    justification: String,
    by: { type: Schema.Types.ObjectId, ref: 'User' },
    at: Date,
  },
  createdAt,
});
reportSchema.index({ status: 1, createdAt: 1 }); // file : du plus ancien au plus récent
reportSchema.index({ post: 1, status: 1 });      // clôture groupée par publication
const Report = model('Report', reportSchema);

const auditSchema = new Schema({
  actor: ref('User'),
  action: { type: String, required: true },
  targetType: { type: String, required: true },
  target: { type: Schema.Types.ObjectId, required: true },
  before: Schema.Types.Mixed,
  after: Schema.Types.Mixed,
  at: createdAt,
});
// Journal en ajout seul : on bloque les modifications et suppressions via Mongoose
auditSchema.pre(
  ['updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace', 'deleteOne', 'deleteMany', 'findOneAndDelete'],
  function () { throw new Error('Le journal d’audit est en lecture seule'); }
);
auditSchema.pre('save', function () {
  if (!this.isNew) throw new Error('Le journal d’audit est en lecture seule');
});
const AuditLog = model('AuditLog', auditSchema);

module.exports = { City, Zone, User, Post, Report, AuditLog, REASONS, ACTIONS };
