import Appointment from '../models/appointment.model.js';
import Patient from '../models/patient.model.js';
import Doctor from '../models/doctor.model.js';
import { enqueuePatient, getDoctorQueue, dequeuePatient, getNextPatientId } from '../services/queue.service.js';
import { computeAvailableSlots, getCachedSlots, cacheSlots, invalidateSlotsCache } from '../services/slot.service.js';
import { recommendBestSlots } from '../services/ai.service.js';
import appointmentEventEmitter, { APPOINTMENT_EVENTS } from '../events/appointment.events.js';

export const createAppointment = async (req, res, next) => {
  try {
    const { patientId, doctorId, timeSlot, reason } = req.body;

    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isActive) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    const patient = await Patient.findById(patientId);
    if (!patient || !patient.isActive) {
      return res.status(404).json({ success: false, message: 'Patient not found' });
    }

    const existingAppointment = await Appointment.findOne({ doctor: doctorId, timeSlot: new Date(timeSlot), status: { $in: ['scheduled', 'in_consultation'] } });
    if (existingAppointment) {
      return res.status(409).json({ success: false, message: 'Time slot is already booked' });
    }

    const appointment = await Appointment.create({
      patient: patientId,
      doctor: doctorId,
      timeSlot: new Date(timeSlot),
      reason,
    });

    await enqueuePatient(doctorId, patientId);
    await invalidateSlotsCache(doctorId, timeSlot.split('T')[0]);

    return res.status(201).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

export const getDoctorQueueController = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const patientIds = await getDoctorQueue(doctorId);
    return res.status(200).json({ success: true, data: patientIds });
  } catch (error) {
    next(error);
  }
};

export const updateConsultationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const appointment = await Appointment.findById(id);
    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    appointment.status = status;
    await appointment.save();

    if (status === 'completed') {
      await dequeuePatient(appointment.doctor, appointment.patient);
      appointmentEventEmitter.emit(APPOINTMENT_EVENTS.CONSULTATION_COMPLETED, { doctorId: appointment.doctor });
    }

    return res.status(200).json({ success: true, data: appointment });
  } catch (error) {
    next(error);
  }
};

export const getNextPatientController = async (req, res, next) => {
  try {
    const { doctorId } = req.params;
    const patientId = await getNextPatientId(doctorId);

    if (!patientId) {
      return res.status(404).json({ success: false, message: 'No next patient found' });
    }

    const patient = await Patient.findById(patientId).populate('user', 'name email');
    return res.status(200).json({ success: true, data: patient });
  } catch (error) {
    next(error);
  }
};

export const cancelAppointment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const appointment = await Appointment.findById(id);

    if (!appointment) {
      return res.status(404).json({ success: false, message: 'Appointment not found' });
    }

    appointment.status = 'cancelled';
    appointment.isActive = false;
    await appointment.save();

    await dequeuePatient(appointment.doctor, appointment.patient);
    await invalidateSlotsCache(appointment.doctor, appointment.timeSlot.toISOString().split('T')[0]);

    return res.status(200).json({ success: true, message: 'Appointment cancelled' });
  } catch (error) {
    next(error);
  }
};

export const getAvailableSlots = async (req, res, next) => {
  try {
    const { doctorId, date } = req.params;
    const cachedSlots = await getCachedSlots(doctorId, date);
    if (cachedSlots) {
      return res.status(200).json({ success: true, data: cachedSlots, cached: true });
    }

    const slots = await computeAvailableSlots(doctorId, date);
    await cacheSlots(doctorId, date, slots);

    return res.status(200).json({ success: true, data: slots, cached: false });
  } catch (error) {
    next(error);
  }
};

export const recommendSlot = async (req, res, next) => {
  try {
    const { doctorId } = req.body;
    const recommendation = await recommendBestSlots(doctorId);
    return res.status(200).json({ success: true, data: recommendation });
  } catch (error) {
    next(error);
  }
};
