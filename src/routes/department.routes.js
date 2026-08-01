import express from 'express';
import { createDepartment, getDepartments } from '../controllers/department.controller.js';
import { protect, authorizeRoles } from '../middlewares/auth.middleware.js';
import validateRequest from '../middlewares/validate.middleware.js';
import { createDepartmentValidator } from '../validators/department.validator.js';

const router = express.Router();

router.post('/', createDepartmentValidator, validateRequest, createDepartment);
router.get('/', getDepartments);

export default router;
