import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { createComment, getComments, deleteComment } from '../controllers/commentController.js';

const router = express.Router();

router.post('/', authenticateToken, createComment);
router.get('/movie/:movieId', getComments);
router.delete('/:commentId', authenticateToken, deleteComment);

export default router;
