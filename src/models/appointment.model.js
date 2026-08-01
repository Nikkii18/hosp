import { createSqlModel } from './base.model.js';

const Appointment = createSqlModel('appointments', {
  patientId: 'patient_id',
  doctorId: 'doctor_id',
  timeSlot: 'time_slot',
  isActive: 'is_active',
  createdAt: 'created_at',
});

export default Appointment;
