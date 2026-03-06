import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const db = new Database('database.sqlite');

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS people (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS bills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id INTEGER,
    due_day INTEGER NOT NULL,
    month TEXT NOT NULL,
    year TEXT NOT NULL,
    FOREIGN KEY (card_id) REFERENCES cards(id)
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    bill_id INTEGER NOT NULL,
    description TEXT NOT NULL,
    amount REAL NOT NULL,
    current_installment INTEGER,
    total_installments INTEGER,
    person_id INTEGER,
    FOREIGN KEY (bill_id) REFERENCES bills(id),
    FOREIGN KEY (person_id) REFERENCES people(id)
  );
`);

// Add card_id to bills if it doesn't exist (migration)
try {
  db.exec(`ALTER TABLE bills ADD COLUMN card_id INTEGER REFERENCES cards(id)`);
} catch (e) {
  // Column already exists
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API Routes
  
  // People
  app.get('/api/people', (req, res) => {
    const people = db.prepare('SELECT * FROM people').all();
    res.json(people);
  });

  app.post('/api/people', (req, res) => {
    const { name, phone } = req.body;
    const stmt = db.prepare('INSERT INTO people (name, phone) VALUES (?, ?)');
    const info = stmt.run(name, phone);
    res.json({ id: info.lastInsertRowid, name, phone });
  });

  app.put('/api/people/:id', (req, res) => {
    const { name, phone } = req.body;
    const stmt = db.prepare('UPDATE people SET name = ?, phone = ? WHERE id = ?');
    stmt.run(name, phone, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/people/:id', (req, res) => {
    // Set person_id to null in expenses before deleting
    db.prepare('UPDATE expenses SET person_id = NULL WHERE person_id = ?').run(req.params.id);
    const stmt = db.prepare('DELETE FROM people WHERE id = ?');
    stmt.run(req.params.id);
    res.json({ success: true });
  });

  // Cards
  app.get('/api/cards', (req, res) => {
    const cards = db.prepare('SELECT * FROM cards').all();
    res.json(cards);
  });

  app.post('/api/cards', (req, res) => {
    const { name } = req.body;
    const stmt = db.prepare('INSERT INTO cards (name) VALUES (?)');
    const info = stmt.run(name);
    res.json({ id: info.lastInsertRowid, name });
  });

  app.put('/api/cards/:id', (req, res) => {
    const { name } = req.body;
    const stmt = db.prepare('UPDATE cards SET name = ? WHERE id = ?');
    stmt.run(name, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/cards/:id', (req, res) => {
    // Delete expenses for all bills of this card
    const bills = db.prepare('SELECT id FROM bills WHERE card_id = ?').all(req.params.id) as {id: number}[];
    for (const bill of bills) {
      db.prepare('DELETE FROM expenses WHERE bill_id = ?').run(bill.id);
    }
    db.prepare('DELETE FROM bills WHERE card_id = ?').run(req.params.id);
    db.prepare('DELETE FROM cards WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Bills
  app.get('/api/bills', (req, res) => {
    const bills = db.prepare(`
      SELECT b.*, c.name as card_name 
      FROM bills b 
      LEFT JOIN cards c ON b.card_id = c.id 
      ORDER BY b.year DESC, b.month DESC, b.due_day DESC
    `).all();
    res.json(bills);
  });

  app.post('/api/bills', (req, res) => {
    const { card_id, due_day, month, year } = req.body;
    const stmt = db.prepare('INSERT INTO bills (card_id, due_day, month, year) VALUES (?, ?, ?, ?)');
    const info = stmt.run(card_id || null, due_day, month, year);
    res.json({ id: info.lastInsertRowid, card_id, due_day, month, year });
  });

  app.put('/api/bills/:id', (req, res) => {
    const { card_id, due_day, month, year } = req.body;
    const stmt = db.prepare('UPDATE bills SET card_id = ?, due_day = ?, month = ?, year = ? WHERE id = ?');
    stmt.run(card_id || null, due_day, month, year, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/bills/:id', (req, res) => {
    db.prepare('DELETE FROM expenses WHERE bill_id = ?').run(req.params.id);
    db.prepare('DELETE FROM bills WHERE id = ?').run(req.params.id);
    res.json({ success: true });
  });

  // Expenses
  app.get('/api/bills/:billId/expenses', (req, res) => {
    const expenses = db.prepare('SELECT * FROM expenses WHERE bill_id = ?').all(req.params.billId);
    res.json(expenses);
  });

  app.post('/api/bills/:billId/expenses', (req, res) => {
    const { description, amount, current_installment, total_installments, person_id } = req.body;
    const stmt = db.prepare('INSERT INTO expenses (bill_id, description, amount, current_installment, total_installments, person_id) VALUES (?, ?, ?, ?, ?, ?)');
    const info = stmt.run(req.params.billId, description, amount, current_installment || null, total_installments || null, person_id || null);
    res.json({ id: info.lastInsertRowid, bill_id: req.params.billId, description, amount, current_installment, total_installments, person_id });
  });

  app.put('/api/expenses/:id', (req, res) => {
    const { description, amount, current_installment, total_installments, person_id } = req.body;
    
    // Fetch existing expense to allow partial updates
    const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(req.params.id) as any;
    if (!existing) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const newDescription = description !== undefined ? description : existing.description;
    const newAmount = amount !== undefined ? amount : existing.amount;
    const newCurrentInstallment = current_installment !== undefined ? current_installment : existing.current_installment;
    const newTotalInstallments = total_installments !== undefined ? total_installments : existing.total_installments;
    const newPersonId = person_id !== undefined ? person_id : existing.person_id;

    const stmt = db.prepare('UPDATE expenses SET description = ?, amount = ?, current_installment = ?, total_installments = ?, person_id = ? WHERE id = ?');
    stmt.run(newDescription, newAmount, newCurrentInstallment || null, newTotalInstallments || null, newPersonId || null, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/expenses/:id', (req, res) => {
    const stmt = db.prepare('DELETE FROM expenses WHERE id = ?');
    stmt.run(req.params.id);
    res.json({ success: true });
  });

  // Batch insert expenses (used after Gemini extraction)
  app.post('/api/bills/:billId/expenses/batch', (req, res) => {
    const { expenses } = req.body;
    const stmt = db.prepare('INSERT INTO expenses (bill_id, description, amount, current_installment, total_installments, person_id) VALUES (?, ?, ?, ?, ?, ?)');
    
    const insertMany = db.transaction((exps) => {
      for (const exp of exps) {
        stmt.run(req.params.billId, exp.description, exp.amount, exp.current_installment || null, exp.total_installments || null, exp.person_id || null);
      }
    });
    
    insertMany(expenses);
    res.json({ success: true });
  });

  // Download source code
  app.get('/api/download-source', async (req, res) => {
    try {
      const AdmZip = (await import('adm-zip')).default;
      const zip = new AdmZip();
      
      const fs = require('fs');
      
      // Add all files in root except node_modules, dist, .git, and sqlite DB
      const items = fs.readdirSync(__dirname);
      for (const item of items) {
        if (['node_modules', 'dist', '.git', 'database.sqlite', 'database.sqlite-journal'].includes(item)) continue;
        
        const fullPath = path.join(__dirname, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory()) {
          zip.addLocalFolder(fullPath, item);
        } else {
          zip.addLocalFile(fullPath);
        }
      }
      
      const zipBuffer = zip.toBuffer();
      res.set('Content-Type', 'application/zip');
      res.set('Content-Disposition', 'attachment; filename=faturas-app.zip');
      res.send(zipBuffer);
    } catch (error) {
      console.error('Error creating zip:', error);
      res.status(500).json({ error: 'Failed to create zip file' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
