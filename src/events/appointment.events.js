import EventEmitter from 'events';

const appointmentEventEmitter = new EventEmitter();

export const APPOINTMENT_EVENTS = {
  CONSULTATION_COMPLETED: 'consultation_completed',
};

export default appointmentEventEmitter;
