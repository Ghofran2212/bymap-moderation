const router = require('express').Router();
const mongoose = require('mongoose');
const { Report, Post, User, AuditLog, REASONS, ACTIONS } = require('../models');
const { authenticate, requireRole } = require('../middleware/auth');

router.use(authenticate, requireRole('moderator', 'admin'));

const fail = (status, message) => Object.assign(new Error(message), { status });
const isId = (v) => typeof v === 'string' && /^[a-f\d]{24}$/i.test(v);

// Liste : filtres, pagination, du plus ancien au plus récent
router.get('/', async (req, res) => {
  const { status, reason, city } = req.query;
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw fail(400, 'Pagination invalide');
  }
  const filter = {};
  if (status !== undefined) {
    if (!['open', 'closed'].includes(status)) throw fail(400, 'Statut invalide');
    filter.status = status;
  }
  if (reason !== undefined) {
    if (!REASONS.includes(reason)) throw fail(400, 'Motif invalide');
    filter.reason = reason;
  }
  if (city !== undefined) {
    if (!isId(city)) throw fail(400, 'Ville invalide');
    filter.city = city;
  }
  const [items, total] = await Promise.all([
    Report.find(filter).sort({ createdAt: 1, _id: 1 }).skip((page - 1) * limit).limit(limit)
      .populate('post', 'text status').populate('city', 'name'),
    Report.countDocuments(filter),
  ]);
  res.json({ items, total, page, limit });
});

// Détail avec la publication et son auteur
router.get('/:id', async (req, res) => {
  if (!isId(req.params.id)) throw fail(400, 'Identifiant invalide');
  const report = await Report.findById(req.params.id)
    .populate({ path: 'post', populate: { path: 'author', select: 'name warnings suspendedAt' } })
    .populate('city', 'name');
  if (!report) throw fail(404, 'Signalement introuvable');
  res.json(report);
});

router.post('/:id/decision', async (req, res) => {
  const { action, justification } = req.body || {};
  if (!isId(req.params.id)) throw fail(400, 'Identifiant invalide');
  if (!ACTIONS.includes(action)) throw fail(400, 'Action invalide');
  if (typeof justification !== 'string' || !justification.trim()) throw fail(400, 'Un motif écrit est obligatoire');
  if (action === 'suspend_author' && req.user.role !== 'admin') throw fail(403, 'Réservé à l’administrateur');

  // Tout réussit ou tout est annulé : publication, auteur, signalements et journal
  let closed;
  await mongoose.connection.transaction(async (session) => {
    const report = await Report.findById(req.params.id).session(session);
    if (!report) throw fail(404, 'Signalement introuvable');
    if (report.status !== 'open') throw fail(409, 'Signalement déjà traité');
    const post = await Post.findById(report.post).session(session);
    const author = await User.findById(post.author).session(session);
    const openReports = await Report.countDocuments({ post: post._id, status: 'open' }).session(session);
    const snapshot = () => ({ postStatus: post.status, warnings: author.warnings, suspendedAt: author.suspendedAt });
    const before = { ...snapshot(), openReports };

    if (action === 'remove_post') post.status = 'removed';
    if (action === 'warn_author') author.warnings += 1;
    if (action === 'suspend_author') {
      if (author.role !== 'user') throw fail(403, 'Un compte de l’équipe ne peut pas être suspendu ici');
      author.suspendedAt = new Date();
    }
    await post.save({ session });
    await author.save({ session });

    const decision = { action, justification: justification.trim(), by: req.user._id, at: new Date() };
    const result = await Report.updateMany({ post: post._id, status: 'open' }, { status: 'closed', decision }, { session });
    closed = result.modifiedCount;
    await AuditLog.create([{
      actor: req.user._id, action, targetType: 'Post', target: post._id, at: decision.at,
      before, after: { ...snapshot(), openReports: 0, justification: decision.justification },
    }], { session });
  });
  res.json({ closedReports: closed });
});

module.exports = router;
