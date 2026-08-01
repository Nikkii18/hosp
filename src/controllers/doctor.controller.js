import { createDoctorProfile, getAllDoctors, getDoctorById, updateDoctorProfile, deleteDoctorProfile } from '../services/doctor.service.js';

export const createDoctor = async (req, res, next) => {
  try {
    const doctor = await createDoctorProfile({
      userId: req.body.userId,
      specialization: req.body.specialization,
      experienceYears: req.body.experienceYears,
      departmentId: req.body.departmentId,
      consultationFee: req.body.consultationFee,
      availability: req.body.availability,
    });

    res.status(201).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

export const getDoctors = async (req, res, next) => {
  try {
    const doctors = await getAllDoctors(req.query);
    res.status(200).json({ success: true, data: doctors });
  } catch (error) {
    next(error);
  }
};

export const getDoctor = async (req, res, next) => {
  try {
    const doctor = await getDoctorById(req.params.id);
    if (!doctor) {
      return res.status(404).json({ success: false, message: 'Doctor not found' });
    }

    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

export const updateDoctor = async (req, res, next) => {
  try {
    const doctor = await updateDoctorProfile(req.params.id, req.body);
    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};

export const deleteDoctor = async (req, res, next) => {
  try {
    const doctor = await deleteDoctorProfile(req.params.id);
    res.status(200).json({ success: true, data: doctor });
  } catch (error) {
    next(error);
  }
};
