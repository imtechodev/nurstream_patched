import express from 'express';
import { authenticateToken } from '../middleware/auth.js';
import { confirmHeldSeats, getSeatStatus, holdSeats } from '../controllers/bookingController.js';

const router = express.Router();

// Статус мест — публичный (нужен для отображения схемы до авторизации)
router.get('/seats', getSeatStatus);

// BUG FIX: hold и confirm требуют авторизации
router.post('/hold', authenticateToken, holdSeats);
router.post('/confirm', authenticateToken, confirmHeldSeats);

export default router;
