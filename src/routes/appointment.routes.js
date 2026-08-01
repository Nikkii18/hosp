import express from 'express';
import { body, param } from 'express-validator';
import {
  createAppointment,
  getDoctorQueueController,
  updateConsultationStatus,
  getNextPatientController,
  cancelAppointment,
  getAvailableSlots,
  recommendSlot,
} from '../controllers/appointment.controller.js';
import { protect } from '../middlewares/auth.middleware.js';
import validateRequest from '../middlewares/validate.middleware.js';

const router = express.Router();

router.post(
  '/',
  [
    body('patientId').notEmpty().withMessage('patientId is required'),
    body('doctorId').notEmpty().withMessage('doctorId is required'),
    body('timeSlot').notEmpty().withMessage('timeSlot is required').isISO8601().withMessage('timeSlot must be a valid ISO8601 date'),
  ],
  validateRequest,
  createAppointment
);

router.get('/queue/:doctorId', [param('doctorId').isMongoId().withMessage('doctorId must be a valid Mongo ID')], validateRequest, getDoctorQueueController);
router.get('/queue/next/:doctorId', [param('doctorId').isMongoId().withMessage('doctorId must be a valid Mongo ID')], validateRequest, getNextPatientController);
router.put('/:id/status', [param('id').isMongoId().withMessage('appointment id must be valid'), body('status').isIn(['scheduled', 'in_consultation', 'completed', 'cancelled']).withMessage('status is invalid')], validateRequest, updateConsultationStatus);
router.delete('/:id', [param('id').isMongoId().withMessage('appointment id must be valid')], validateRequest, cancelAppointment);
router.get('/slots/:doctorId/:date', [param('doctorId').isMongoId().withMessage('doctorId must be valid'), param('date').isISO8601().withMessage('date must be a valid ISO8601 date')], validateRequest, getAvailableSlots);
router.post('/ai/recommend-slot', [body('doctorId').notEmpty().withMessage('doctorId is required')], validateRequest, recommendSlot);

export default router;
