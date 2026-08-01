import Department from '../models/department.model.js';

export const createDepartmentRecord = async (payload) => {
  const department = await Department.create(payload);
  return department;
};

export const getActiveDepartments = async () => {
  return Department.find({ isActive: true }).sort({ name: 1 });
};
