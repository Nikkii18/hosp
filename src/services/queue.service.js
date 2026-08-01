import redisClient from '../config/redis.js';

const getRedisKey = (doctorId) => `doctor_queue:${doctorId}`;

const callRedis = async (methodNames, ...args) => {
  for (const methodName of methodNames) {
    const method = redisClient?.[methodName];
    if (typeof method === 'function') {
      return method.apply(redisClient, args);
    }
  }
  return null;
};

export const enqueuePatient = async (doctorId, patientId) => {
  try {
    const key = getRedisKey(doctorId);
    await callRedis(['rpush', 'rPush'], key, patientId.toString());
  } catch (error) {
    console.warn('Queue enqueue skipped:', error.message);
  }
};

export const getDoctorQueue = async (doctorId) => {
  try {
    const key = getRedisKey(doctorId);
    const patientIds = await callRedis(['lrange', 'lRange'], key, 0, -1);
    return patientIds || [];
  } catch (error) {
    console.warn('Queue read skipped:', error.message);
    return [];
  }
};

export const getNextPatientId = async (doctorId) => {
  try {
    const key = getRedisKey(doctorId);
    const patientId = await callRedis(['lindex', 'lIndex'], key, 0);
    return patientId || null;
  } catch (error) {
    console.warn('Queue next-patient lookup skipped:', error.message);
    return null;
  }
};

export const dequeuePatient = async (doctorId, patientId) => {
  try {
    const key = getRedisKey(doctorId);
    await callRedis(['lrem', 'lRem'], key, 0, patientId.toString());
  } catch (error) {
    console.warn('Queue dequeue skipped:', error.message);
  }
};

export const popNextPatient = async (doctorId) => {
  try {
    const key = getRedisKey(doctorId);
    const patientId = await callRedis(['lpop', 'lPop'], key);
    return patientId || null;
  } catch (error) {
    console.warn('Queue pop skipped:', error.message);
    return null;
  }
};

export const clearDoctorQueue = async (doctorId) => {
  try {
    const key = getRedisKey(doctorId);
    await callRedis(['del', 'del'], key);
  } catch (error) {
    console.warn('Queue clear skipped:', error.message);
  }
};
