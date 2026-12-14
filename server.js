const express = require('express');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://mongo:27017/devops_notes';

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const noteSchema = new mongoose.Schema({
  text: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

const Note = mongoose.model('Note', noteSchema);

let dbConnected = false;

mongoose
  .connect(MONGO_URI)
  .then(() => {
    dbConnected = true;
    console.log('Connected to MongoDB:', MONGO_URI);
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
  });

app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    database: dbConnected ? 'connected' : 'disconnected',
  });
});

app.get('/api/version', (req, res) => {
  res.json({
    app: 'node-mongo-devops-app',
    version: '1.1.0',
    feature: 'Added via feature branch & Pull Request',
  });
});

app.get('/api/notes', async (req, res) => {
  try {
    const notes = await Note.find().sort({ createdAt: -1 });
    res.json(notes);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/notes', async (req, res) => {
  try {
    const text = (req.body.text || '').trim();
    if (!text) return res.status(400).json({ error: 'Note text is required' });
    const note = await Note.create({ text });
    res.status(201).json(note);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/', async (req, res) => {
  let notes = [];
  if (dbConnected) {
    notes = await Note.find().sort({ createdAt: -1 });
  }
  const itemsHtml = notes.length
    ? notes.map((n) => `<li>${n.text} <small>(${new Date(n.createdAt).toLocaleTimeString()})</small></li>`).join('')
    : '<li class="empty">No notes yet. Add one above!</li>';

  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Node.js + MongoDB Notes App</title>
  <style>
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #0f172a; color: #f8fafc; display: flex; justify-content: center; padding: 40px 16px; }
    .box { background: #1e293b; padding: 32px; border-radius: 16px; max-width: 560px; width: 100%; box-shadow: 0 20px 40px rgba(0,0,0,0.35); }
    h1 { margin: 0 0 8px; }
    .status { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 0.82rem; font-weight: 700; margin-bottom: 20px; background: ${dbConnected ? '#10b981' : '#ef4444'}; color: #fff; }
    form { display: flex; gap: 10px; margin-bottom: 20px; }
    input { flex: 1; padding: 10px 14px; border-radius: 8px; border: 1px solid #334155; background: #0f172a; color: #fff; font-size: 1rem; }
    button { padding: 10px 18px; border: none; border-radius: 8px; background: #3b82f6; color: #fff; font-weight: 700; cursor: pointer; }
    ul { list-style: none; padding: 0; margin: 0; }
    li { background: #0f172a; padding: 12px 14px; border-radius: 8px; margin-bottom: 8px; display: flex; justify-content: space-between; }
    li.empty { color: #94a3b8; justify-content: center; }
    small { color: #94a3b8; }
  </style>
</head>
<body>
  <div class="box">
    <h1>Node.js + MongoDB Notes App</h1>
    <div class="status">MongoDB: ${dbConnected ? 'Connected' : 'Disconnected'}</div>
    <form method="POST" action="/add">
      <input name="text" placeholder="Write a persistent note..." required />
      <button type="submit">Add Note</button>
    </form>
    <ul>${itemsHtml}</ul>
  </div>
</body>
</html>`);
});

app.post('/add', async (req, res) => {
  const text = (req.body.text || '').trim();
  if (text && dbConnected) {
    await Note.create({ text });
  }
  res.redirect('/');
});

app.listen(PORT, () => {
  console.log(`Node.js + MongoDB app running on port ${PORT}`);
});
