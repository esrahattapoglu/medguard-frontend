import api from './axios'

export const getAllDrugs = () => api.get('/drugs')
export const getDrugById = (id) => api.get(`/drugs/${id}`)
export const searchDrugs = (name) => api.get(`/drugs/search?name=${name}`)
export const createDrug = (data) => api.post('/drugs', data)
export const updateDrug = (id, data) => api.patch(`/drugs/${id}`, data)
export const deleteDrug = (id) => api.delete(`/drugs/${id}`)
export const getDrugsPaged = (page, size) => api.get(`/drugs/page?page=${page}&size=${size}`)