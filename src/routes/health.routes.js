import express from 'express';

const router = express.Router();

router.get('/', (_req, res) => {
  res.json({ success: true, message: 'Hospital API is healthy' });
});

export default router;
