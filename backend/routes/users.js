import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { getDatabase } from '../models/database.js';

const router = express.Router();

router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const user = await db.get(
      'SELECT id, username, email, plan, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/profile', authenticateToken, async (req, res) => {
  try {
    const db = await getDatabase();
    const { username, email } = req.body;
    
    await db.run(
      'UPDATE users SET username = ?, email = ? WHERE id = ?',
      [username || req.user.username, email || req.user.email, req.user.id]
    );
    
    res.json({ message: 'Profile updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
