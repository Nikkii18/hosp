import bcrypt from 'bcryptjs';
import { getDatabase } from '../database.js';
import User from '../models/user.model.js';
import { generateToken } from '../utils/jwt.util.js';

export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    const db = getDatabase();
    const existingUser = await db.query('SELECT id FROM users WHERE email = $1 LIMIT 1', [email]);
    if (existingUser.rows.length) {
      return res.status(409).json({ success: false, message: 'Email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const result = await db.query(
      'INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING id',
      [name, email, hashedPassword, role || 'patient']
    );

    const userId = result.rows[0].id;
    let patient = null;
    if ((role || 'patient') === 'patient') {
      const patientResult = await db.query('INSERT INTO patients (user_id) VALUES ($1) RETURNING id, user_id, is_active', [userId]);
      patient = patientResult.rows[0];
    }

    const token = generateToken({ id: userId, role: role || 'patient' });

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: userId,
        name,
        email,
        role: role || 'patient',
      },
      patient: patient
        ? {
            id: patient.id,
            user_id: patient.user_id,
            is_active: patient.is_active,
          }
        : null,
    });
  } catch (error) {
    next(error);
  }
};

export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const token = generateToken({ id: user.id, role: user.role });

    res.status(200).json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};
