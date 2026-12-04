import api from './axios'

// Admin işlemleri: onay bekleyen doktorlar
export const getPendingDoctors = () => api.get('/admin/doctors/pending')
export const approveUser = (userId) => api.patch(`/admin/users/${userId}/approve`)
export const rejectUser = (userId) => api.patch(`/admin/users/${userId}/reject`)