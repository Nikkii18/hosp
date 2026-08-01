import { body, param, query } from 'express-validator';

export const createDoctorValidator = [
  body('userId').notEmpty().withMessage('userId is required'),
  body('specialization').notEmpty().withMessage('specialization is required'),
  body('departmentId').notEmpty().withMessage('departmentId is required'),
  body('experienceYears').optional().isInt({ min: 0 }).withMessage('experienceYears must be a non-negative integer'),
  body('consultationFee').optional().isFloat({ min: 0 }).withMessage('consultationFee must be a non-negative number'),
  body('availability')
    .optional()
    .isIn(['available', 'busy', 'offline'])
    .withMessage('availability must be available, busy, or offline'),
];

export const updateDoctorValidator = [
  param('id').isMongoId().withMessage('Doctor id must be a valid Mongo ID'),
  body('specialization').optional().notEmpty().withMessage('specialization cannot be empty'),
  body('experienceYears').optional().isInt({ min: 0 }).withMessage('experienceYears must be a non-negative integer'),
  body('consultationFee').optional().isFloat({ min: 0 }).withMessage('consultationFee must be a non-negative number'),
  body('availability')
    .optional()
    .isIn(['available', 'busy', 'offline'])
    .withMessage('availability must be available, busy, or offline'),
];

export const objectIdValidator = [
  param('id').isMongoId().withMessage('Id must be a valid Mongo ID'),
];

export const getDoctorsValidator = [
  query('specialization').optional().isString().withMessage('specialization must be text'),
  query('departmentId').optional().isMongoId().withMessage('departmentId must be a valid Mongo ID'),
];
