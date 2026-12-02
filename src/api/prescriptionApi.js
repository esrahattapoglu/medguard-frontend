import api from './axios'

export const createPrescription = (data) => api.post('/prescriptions', data)
export const getPrescriptionById = (id) => api.get(`/prescriptions/${id}`)
export const getPrescriptionsByPatient = (patientId) => api.get(`/prescriptions/patient/${patientId}`)
export const getPrescriptionsByDoctor = (doctorId) => api.get(`/prescriptions/doctor/${doctorId}`)
export const deletePrescription = (id) => api.delete(`/prescriptions/${id}`)
export const checkInteractions = (data) => api.post('/prescriptions/check', data)
export const getMyPrescriptions = () => api.get('/prescriptions/my')