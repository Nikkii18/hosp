import { createSqlModel } from './base.model.js';

const Department = createSqlModel('departments', {
  isActive: 'is_active',
  createdAt: 'created_at',
});

export default Department;
