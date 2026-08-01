import { createSqlModel } from './base.model.js';

const Patient = createSqlModel('patients', {
  userId: 'user_id',
  isActive: 'is_active',
  createdAt: 'created_at',
});

export default Patient;
