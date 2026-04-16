import { getDatabase } from '../models/database.js';

export async function createComment(req, res) {
  try {
    const db = await getDatabase();
    const { movieId, text, rating } = req.body;
    const userId = req.user.id;

    if (!text || !movieId) {
      return res.status(400).json({ error: 'Movie ID and text are required' });
    }

    await db.run(
      'INSERT INTO comments (user_id, movie_id, text, rating) VALUES (?, ?, ?, ?)',
      [userId, movieId, text, rating || null]
    );

    res.status(201).json({ message: 'Comment created' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function getComments(req, res) {
  try {
    const db = await getDatabase();
    const { movieId } = req.params;

    const comments = await db.all(
      'SELECT c.*, u.username FROM comments c JOIN users u ON c.user_id = u.id WHERE c.movie_id = ? ORDER BY c.created_at DESC',
      [movieId]
    );

    res.json(comments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

export async function deleteComment(req, res) {
  try {
    const db = await getDatabase();
    const { commentId } = req.params;
    const userId = req.user.id;

    const comment = await db.get('SELECT * FROM comments WHERE id = ?', [commentId]);

    if (!comment) {
      return res.status(404).json({ error: 'Comment not found' });
    }

    if (comment.user_id !== userId) {
      return res.status(403).json({ error: 'Cannot delete other users comments' });
    }

    await db.run('DELETE FROM comments WHERE id = ?', [commentId]);

    res.json({ message: 'Comment deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}
