import { createDepartmentRecord, getActiveDepartments } from '../services/department.service.js';

export const createDepartment = async (req, res, next) => {
  try {
    const department = await createDepartmentRecord(req.body);
    res.status(201).json({ success: true, data: department });
  } catch (error) {
    next(error);
  }
};

export const getDepartments = async (_req, res, next) => {
  try {
    const departments = await getActiveDepartments();
    res.status(200).json({ success: true, data: departments });
  } catch (error) {
    next(error);
  }
};
