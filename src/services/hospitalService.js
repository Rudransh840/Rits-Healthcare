import { apiClient } from './authService';

const hospitalService = {
  /**
   * Fetch all hospitals
   * @returns {Promise<Array>}
   */
  getHospitals: async () => {
    try {
      const res = await apiClient.get('/api/hospitals');
      return res.data;
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      throw new Error('Server error fetching hospitals');
    }
  },

  /**
   * Add a new hospital
   * @param {Object} hospitalData
   * @returns {Promise<Object>}
   */
  createHospital: async (hospitalData) => {
    try {
      const res = await apiClient.post('/api/hospitals', hospitalData);
      return res.data;
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      throw new Error('Server error creating hospital record');
    }
  },

  /**
   * Update an existing hospital
   * @param {string|number} id
   * @param {Object} hospitalData
   * @returns {Promise<Object>}
   */
  updateHospital: async (id, hospitalData) => {
    try {
      const res = await apiClient.put(`/api/hospitals/${id}`, hospitalData);
      return res.data;
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      throw new Error('Server error updating hospital record');
    }
  },

  /**
   * Get rates for a single hospital
   * @param {string|number} id
   * @returns {Promise<Object>}
   */
  getRates: async (id) => {
    try {
      const res = await apiClient.get(`/api/hospitals/${id}/rates`);
      return res.data;
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      throw new Error('Server error retrieving hospital rates');
    }
  },

  /**
   * Update rates for a hospital
   * @param {string|number} id
   * @param {Object} ratesData
   * @returns {Promise<Object>}
   */
  updateRates: async (id, ratesData) => {
    try {
      const res = await apiClient.put(`/api/hospitals/${id}/rates`, ratesData);
      return res.data;
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      throw new Error('Server error updating hospital rates');
    }
  }
};

export default hospitalService;
