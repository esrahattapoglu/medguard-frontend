import api from './axios'

export const getAllActiveIngredients = () => api.get('/active-ingredients')