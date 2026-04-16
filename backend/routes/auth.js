import express from 'express';
import { register, login, logout } from '../controllers/authController.js';
import { loginRateLimit } from '../middleware/loginRateLimit.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', loginRateLimit, login);
router.post('/logout', logout);

export default router;
