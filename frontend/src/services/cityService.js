import { apiClient } from './authService';

const cityService = {
  /**
   * Fetch all cities
   * @returns {Promise<Array>}
   */
  getCities: async () => {
    const res = await apiClient.get('/api/cities');
    return res.data;
  },

  /**
   * Add a new city
   * @param {Object} cityData { cityName, stateName, cityCode, status }
   * @returns {Promise<Object>}
   */
  createCity: async (cityData) => {
    try {
      const res = await apiClient.post('/api/cities', cityData);
      return res.data;
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      if (err.response) {
        throw new Error('Server error creating city');
      }
      throw err;
    }
  },

  /**
   * Update an existing city
   * @param {string} id
   * @param {Object} cityData { cityName, stateName, cityCode, status }
   * @returns {Promise<Object>}
   */
  updateCity: async (id, cityData) => {
    try {
      const res = await apiClient.put(`/api/cities/${id}`, cityData);
      return res.data;
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      if (err.response) {
        throw new Error('Server error updating city');
      }
      throw err;
    }
  },

  /**
   * Delete a city by ID
   * @param {string} id
   * @returns {Promise<Object>}
   */
  deleteCity: async (id) => {
    try {
      const res = await apiClient.delete(`/api/cities/${id}`);
      return res.data;
    } catch (err) {
      if (err.response) {
        throw new Error('Server error deleting city');
      }
      throw err;
    }
  }
};

export default cityService;
