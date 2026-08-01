import appointmentEventEmitter, { APPOINTMENT_EVENTS } from './appointment.events.js';
import { getDoctorQueue } from '../services/queue.service.js';

appointmentEventEmitter.on(APPOINTMENT_EVENTS.CONSULTATION_COMPLETED, async ({ doctorId }) => {
  try {
    const queue = await getDoctorQueue(doctorId);
    console.log(`Consultation completed for doctor ${doctorId}. Next queue:`, queue);
  } catch (error) {
    console.error('Error in consultation completed listener:', error);
  }
});

export default appointmentEventEmitter;
