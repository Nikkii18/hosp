import Doctor from '../models/doctor.model.js';
import Department from '../models/department.model.js';
import User from '../models/user.model.js';

export const createDoctorProfile = async (payload) => {
  const { userId, specialization, experienceYears, departmentId, consultationFee, availability } = payload;

  const user = await User.findById(userId);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  const department = await Department.findById(departmentId);
  if (!department) {
    const error = new Error('Department not found');
    error.statusCode = 404;
    throw error;
  }

  const existingDoctor = await Doctor.findOne({ user: userId });
  if (existingDoctor) {
    const error = new Error('Doctor profile already exists for this user');
    error.statusCode = 409;
    throw error;
  }

  const doctor = await Doctor.create({
    user: userId,
    specialization,
    experienceYears,
    department: departmentId,
    consultationFee,
    availability,
  });

  return doctor;
};

export const getAllDoctors = async (filters = {}) => {
  const query = { isActive: true };

  if (filters.specialization) {
    query.specialization = { $regex: filters.specialization, $options: 'i' };
  }

  if (filters.departmentId) {
    query.department = filters.departmentId;
  }

  return Doctor.find(query)
    .populate('user', 'name email role')
    .populate('department', 'name description');
};

export const getDoctorById = async (doctorId) => {
  return Doctor.findById(doctorId)
    .populate('user', 'name email role')
    .populate('department', 'name description');
};

export const updateDoctorProfile = async (doctorId, payload) => {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    const error = new Error('Doctor not found');
    error.statusCode = 404;
    throw error;
  }

  Object.assign(doctor, payload);
  await doctor.save();

  return doctor;
};

export const deleteDoctorProfile = async (doctorId) => {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    const error = new Error('Doctor not found');
    error.statusCode = 404;
    throw error;
  }

  doctor.isActive = false;
  await doctor.save();

  return doctor;
};
