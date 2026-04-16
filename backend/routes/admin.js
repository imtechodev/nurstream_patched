import express from 'express';
import { authenticateAdmin } from '../middleware/auth.js';
import { getDatabase } from '../models/database.js';

const router = express.Router();

// Admin Dashboard Stats
router.get('/stats', authenticateAdmin, async (req, res) => {
  try {
    const db = await getDatabase();
    
    const userCount = await db.get('SELECT COUNT(*) as count FROM users');
    const movieCount = await db.get('SELECT COUNT(*) as count FROM movies');
    const totalFavorites = await db.get('SELECT COUNT(*) as count FROM favorites');
    
    res.json({
      users: userCount.count,
      movies: movieCount.count,
      favorites: totalFavorites.count
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get all users
router.get('/users', authenticateAdmin, async (req, res) => {
  try {
    const db = await getDatabase();
    const users = await db.all('SELECT id, username, email, plan, created_at FROM users');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete user
router.delete('/users/:userId', authenticateAdmin, async (req, res) => {
  try {
    const db = await getDatabase();
    await db.run('DELETE FROM users WHERE id = ?', [req.params.userId]);
    res.json({ message: 'User deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
