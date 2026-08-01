import { createSqlModel } from './base.model.js';

const Doctor = createSqlModel('doctors', {
  userId: 'user_id',
  experienceYears: 'experience_years',
  departmentId: 'department_id',
  consultationFee: 'consultation_fee',
  isActive: 'is_active',
  createdAt: 'created_at',
});

export default Doctor;
