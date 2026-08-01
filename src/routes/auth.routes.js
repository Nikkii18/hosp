import express from 'express';
import { body } from 'express-validator';
import { registerUser, loginUser } from '../controllers/auth.controller.js';
import validateRequest from '../middlewares/validate.middleware.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Email is invalid'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  validateRequest,
  registerUser
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Email is invalid'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  loginUser
);

router.get('/me', (req, res) => {
  res.json({ success: true, user: null, message: 'Token auth is disabled' });
});

export default router;
