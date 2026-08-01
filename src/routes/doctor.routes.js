import express from 'express';
import { createDoctor, getDoctors, getDoctor, updateDoctor, deleteDoctor } from '../controllers/doctor.controller.js';
import { protect, authorizeRoles } from '../middlewares/auth.middleware.js';
import validateRequest from '../middlewares/validate.middleware.js';
import { createDoctorValidator, updateDoctorValidator, objectIdValidator, getDoctorsValidator } from '../validators/doctor.validator.js';

const router = express.Router();

router.post('/', createDoctorValidator, validateRequest, createDoctor);
router.get('/', getDoctorsValidator, validateRequest, getDoctors);
router.get('/:id', objectIdValidator, validateRequest, getDoctor);
router.put('/:id', updateDoctorValidator, validateRequest, updateDoctor);
router.delete('/:id', objectIdValidator, validateRequest, deleteDoctor);

export default router;
