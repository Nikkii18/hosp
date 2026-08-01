import { body } from 'express-validator';

export const createDepartmentValidator = [
  body('name').notEmpty().withMessage('Department name is required'),
  body('description').optional().isString().withMessage('Description must be text'),
];
