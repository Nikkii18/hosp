import { createSqlModel } from './base.model.js';

const User = createSqlModel('users', {
  isActive: 'is_active',
  createdAt: 'created_at',
});

export default User;
