import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getDatabase } from '../models/database.js';

const ALLOWED_PLANS = new Set(['free', 'premium']);

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isStrongPassword(password) {
  return typeof password === 'string'
    && password.length >= 8
    && /[A-Za-z]/.test(password)
    && /\d/.test(password);
}

export async function register(req, res) {
  try {
    const username = (req.body.username || '').trim();
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const plan = req.body.plan || 'free';
    const db = await getDatabase();

    if (!username || !email || !password) {
      return res.status(400).json({ error: 'Заполните все обязательные поля' });
    }

    if (username.length < 3 || username.length > 30) {
      return res.status(400).json({ error: 'Имя пользователя должно быть от 3 до 30 символов' });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Некорректный email' });
    }

    if (!isStrongPassword(password)) {
      return res.status(400).json({ error: 'Пароль должен быть не менее 8 символов и содержать буквы и цифры' });
    }

    if (!ALLOWED_PLANS.has(plan)) {
      return res.status(400).json({ error: 'Некорректный тариф' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await db.run(
      'INSERT INTO users (username, email, password, plan) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, plan || 'free']
    );

    res.status(201).json({ message: 'User registered successfully' });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint failed')) {
      return res.status(400).json({ error: 'Пользователь с таким именем или email уже существует' });
    }
    console.error('Register error:', error);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
}

export async function login(req, res) {
  try {
    const email = (req.body.email || '').trim().toLowerCase();
    const password = req.body.password || '';
    const db = await getDatabase();

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const validPassword = await bcrypt.compare(password, user.password);

    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, email: user.email, plan: user.plan, role: user.role || 'user' },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({ token, user: { id: user.id, username: user.username, email: user.email, plan: user.plan, role: user.role || 'user' } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
}

export async function logout(req, res) {
  res.json({ message: 'Logged out successfully' });
}
