import Appointment from '../models/appointment.model.js';
import redisClient from '../config/redis.js';

const getSlotsCacheKey = (doctorId, date) => `doctor_slots:${doctorId}:${date}`;

export const computeAvailableSlots = async (doctorId, date) => {
  const start = new Date(date);
  start.setHours(8, 0, 0, 0);
  const end = new Date(date);
  end.setHours(17, 0, 0, 0);

  const allSlots = [];
  for (let hour = 8; hour < 17; hour += 1) {
    const slot = new Date(date);
    slot.setHours(hour, 0, 0, 0);
    allSlots.push(slot.toISOString());
  }

  const booked = await Appointment.find({
    doctor: doctorId,
    timeSlot: { $gte: start, $lt: end },
    status: { $in: ['scheduled', 'in_consultation'] },
  }).select('timeSlot');

  const bookedSet = new Set(booked.map((item) => item.timeSlot.toISOString()));
  const available = allSlots.filter((slot) => !bookedSet.has(slot));

  return available;
};

export const getCachedSlots = async (doctorId, date) => {
  const cacheKey = getSlotsCacheKey(doctorId, date);
  const cached = await redisClient.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }
  return null;
};

export const cacheSlots = async (doctorId, date, slots) => {
  const cacheKey = getSlotsCacheKey(doctorId, date);
  await redisClient.set(cacheKey, JSON.stringify(slots), { EX: 60 * 5 });
};

export const invalidateSlotsCache = async (doctorId, date) => {
  const cacheKey = getSlotsCacheKey(doctorId, date);
  await redisClient.del(cacheKey);
};
