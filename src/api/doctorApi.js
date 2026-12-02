import api from './axios'

export const getMe = () => api.get('/doctors/me')
export const getMyPatients = () => api.get('/doctors/my-patients')
export const getAllDoctors = () => api.get('/doctors')