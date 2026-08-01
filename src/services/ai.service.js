import Appointment from '../models/appointment.model.js';
import Doctor from '../models/doctor.model.js';
import Department from '../models/department.model.js';
import Patient from '../models/patient.model.js';

const symptomMap = {
  fever: 'General Medicine',
  cold: 'General Medicine',
  cough: 'General Medicine',
  headache: 'Neurology',
  pain: 'Orthopedics',
  stomach: 'Gastroenterology',
  injury: 'Orthopedics',
  infection: 'General Medicine',
  sore: 'General Medicine',
  flu: 'General Medicine',
};

export const recommendBestSlots = async (doctorId) => {
  const today = new Date();
  const startOfTomorrow = new Date(today);
  startOfTomorrow.setDate(today.getDate() + 1);
  startOfTomorrow.setHours(0, 0, 0, 0);

  const endOfTomorrow = new Date(startOfTomorrow);
  endOfTomorrow.setHours(23, 59, 59, 999);

  const slots = [];
  for (let hour = 8; hour < 17; hour += 1) {
    const slot = new Date(startOfTomorrow);
    slot.setHours(hour, 0, 0, 0);
    slots.push(slot);
  }

  const booked = await Appointment.find({
    doctor: doctorId,
    timeSlot: { $gte: startOfTomorrow, $lte: endOfTomorrow },
    status: { $in: ['scheduled', 'in_consultation'] },
  }).select('timeSlot');

  const bookedSet = new Set(booked.map((item) => item.timeSlot.toISOString()));
  const available = slots.filter((slot) => !bookedSet.has(slot.toISOString()));

  const recommended = available.slice(0, 3).map((slot) => slot.toISOString());
  return {
    date: startOfTomorrow.toISOString().split('T')[0],
    recommended,
  };
};

export const createChatbotAppointment = async (doctorId, timeSlot, patientId = null, reason = 'Booked via chatbot') => {
  const doctor = await Doctor.findById(doctorId);
  if (!doctor || !doctor.isActive) {
    throw new Error('Doctor not found');
  }

  let patient = null;
  if (patientId) {
    patient = await Patient.findById(patientId);
  }

  if (!patient) {
    const fallbackPatient = await Patient.findOne({ isActive: true });
    if (!fallbackPatient) {
      throw new Error('No patient available for booking');
    }
    patient = fallbackPatient;
  }

  const appointment = await Appointment.create({
    patient: patient._id,
    doctor: doctor._id,
    timeSlot: new Date(timeSlot),
    reason,
    status: 'scheduled',
  });

  return {
    success: true,
    appointment,
  };
};

export const getDoctorSuggestions = async (message) => {
  const lower = (message || '').toLowerCase();
  const bookingKeywords = ['book', 'appointment', 'consult', 'visit', 'doctor'];
  const symptomKeywords = Object.keys(symptomMap);

  const isBooking = bookingKeywords.some((keyword) => lower.includes(keyword));
  const matchedSymptom = symptomKeywords.find((keyword) => lower.includes(keyword));
  const isSymptom = Boolean(matchedSymptom);

  const doctorNameMatch = lower.match(/dr\.?\s+([a-z0-9\s]+)/i) || lower.match(/doctor\s+([a-z0-9\s]+)/i);
  const doctorName = doctorNameMatch?.[1]?.trim();
  const timeMatch = lower.match(/(tomorrow|today|next week|at\s+\d{1,2}(?::\d{2})?(?:\s?(am|pm))?|\d{1,2}(?::\d{2})?(?:\s?(am|pm))?)/i);
  const timeValue = timeMatch?.[0] || null;

  let query = { isActive: true };
  if (matchedSymptom) {
    const departmentName = symptomMap[matchedSymptom];
    const department = await Department.findOne({ name: { $regex: departmentName, $options: 'i' } }).lean();
    if (department) {
      query.department = department._id;
    }
  }

  if (doctorName) {
    const doctor = await Doctor.findOne({ isActive: true, specialization: { $regex: doctorName, $options: 'i' } })
      .populate('user', 'name email role')
      .populate('department', 'name description')
      .lean();

    if (doctor) {
      return {
        type: 'booking',
        message: `I understand you want to book with ${doctor.user?.name || 'the doctor'}.`,
        doctors: [{
          id: doctor._id,
          name: doctor.user?.name || 'Doctor',
          specialization: doctor.specialization,
          department: doctor.department?.name || 'General',
          consultationFee: doctor.consultationFee,
        }],
        nextPrompt: timeValue ? `Great. I’ll note your preference for ${timeValue}. Please confirm if this time works.` : 'Please tell me your preferred date and time.',
      };
    }
  }

  const doctors = await Doctor.find(query)
    .populate('user', 'name email role')
    .populate('department', 'name description')
    .limit(5)
    .lean();

  const mapped = doctors.map((doctor) => ({
    id: doctor._id,
    name: doctor.user?.name || 'Doctor',
    specialization: doctor.specialization,
    department: doctor.department?.name || 'General',
    consultationFee: doctor.consultationFee,
  }));

  if (isSymptom && mapped.length) {
    return {
      type: 'symptom',
      message: `Based on your message, I suggest a ${symptomMap[matchedSymptom]} specialist. Here are the best matches:`,
      doctors: mapped,
      nextPrompt: timeValue ? `I also noticed your preferred time: ${timeValue}. Please choose a doctor and I’ll help finalize it.` : 'Tell me your preferred date and time and I can help you book this appointment.',
    };
  }

  if (isBooking && mapped.length) {
    return {
      type: 'booking',
      message: 'I can help you book an appointment. Here are available doctors:',
      doctors: mapped,
      nextPrompt: timeValue ? `I noticed you mentioned ${timeValue}. Please tell me which doctor you want.` : 'Please tell me which doctor you want and when you want to visit.',
    };
  }

  return {
    type: 'general',
    message: 'I can help you find doctors or book an appointment. Tell me your symptoms or the doctor you want.',
    doctors: mapped,
    nextPrompt: 'Try saying: book appointment, I have fever, or Dr. Ravi at 10 AM.',
  };
};
