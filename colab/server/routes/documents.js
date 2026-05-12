const express = require('express');
const { v4: uuidv4 } = require('uuid');
const db = require('../db');

const router = express.Router();

router.get('/', (req, res) => {
  res.json(db.getDocuments());
});

router.get('/:id', (req, res) => {
  const doc = db.getDocument(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Not found' });
  res.json(doc);
});

router.post('/', (req, res) => {
  const id = uuidv4();
  const title = req.body.title || 'Untitled';
  db.createDocument(id, title, JSON.stringify({}));
  res.json(db.getDocument(id));
});

router.patch('/:id/title', (req, res) => {
  db.renameDocument(req.params.id, req.body.title);
  res.json({ ok: true });
});

router.delete('/:id', (req, res) => {
  db.deleteDocument(req.params.id);
  res.json({ ok: true });
});

module.exports = router;
