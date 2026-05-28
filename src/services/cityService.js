import { apiClient } from './authService';

const cityService = {
  /**
   * Fetch all cities
   * @returns {Promise<Array>}
   */
  getCities: async () => {
    try {
      const res = await apiClient.get('/api/cities');
      return res.data;
    } catch (err) {
      console.warn('Backend server unreachable. Falling back to local storage mock cities.');
      
      let mockCities = JSON.parse(localStorage.getItem('hc_mock_cities'));
      if (!mockCities) {
        mockCities = [
          { _id: 'c1', cityName: 'New Delhi', stateName: 'Delhi', cityCode: 'DEL', status: 'ACTIVE' },
          { _id: 'c2', cityName: 'Mumbai', stateName: 'Maharashtra', cityCode: 'MUM', status: 'ACTIVE' },
          { _id: 'c3', cityName: 'Pune', stateName: 'Maharashtra', cityCode: 'PUN', status: 'ACTIVE' },
          { _id: 'c4', cityName: 'Gurugram', stateName: 'Haryana', cityCode: 'GUR', status: 'ACTIVE' },
          { _id: 'c5', cityName: 'Noida', stateName: 'Uttar Pradesh', cityCode: 'NOI', status: 'ACTIVE' },
        ];
        localStorage.setItem('hc_mock_cities', JSON.stringify(mockCities));
      }
      return mockCities;
    }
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
      // Re-throw real server validation errors
      if (err.response && err.response.data && err.response.data.message) {
        throw new Error(err.response.data.message);
      }
      if (err.response) {
        throw new Error('Server error creating city');
      }

      console.warn('Backend server unreachable. Creating city in local storage mock.');
      
      let mockCities = JSON.parse(localStorage.getItem('hc_mock_cities')) || [];
      const cleanCode = cityData.cityCode.trim().toUpperCase();
      const cleanName = cityData.cityName.trim();
      const cleanState = cityData.stateName.trim();

      // Task 7: Duplicate checks
      const codeExists = mockCities.some(c => c.cityCode.toUpperCase() === cleanCode);
      if (codeExists) {
        throw new Error(`City Code "${cleanCode}" already exists`);
      }

      const nameExists = mockCities.some(
        c => c.cityName.toLowerCase() === cleanName.toLowerCase() && 
             c.stateName.toLowerCase() === cleanState.toLowerCase()
      );
      if (nameExists) {
        throw new Error(`City "${cleanName}" already exists in State "${cleanState}"`);
      }

      const newCity = {
        _id: 'mock-city-' + Date.now(),
        cityName: cleanName,
        stateName: cleanState,
        cityCode: cleanCode,
        status: cityData.status || 'ACTIVE'
      };

      mockCities.push(newCity);
      localStorage.setItem('hc_mock_cities', JSON.stringify(mockCities));

      return { message: 'City added successfully (Mock Mode)', city: newCity };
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

      console.warn('Backend server unreachable. Updating city in local storage mock.');
      
      let mockCities = JSON.parse(localStorage.getItem('hc_mock_cities')) || [];
      const idx = mockCities.findIndex(c => c._id === id);
      if (idx === -1) {
        throw new Error('City not found');
      }

      const cleanCode = cityData.cityCode.trim().toUpperCase();
      const cleanName = cityData.cityName.trim();
      const cleanState = cityData.stateName.trim();

      // Duplicate checks excluding self
      const codeExists = mockCities.some(c => c._id !== id && c.cityCode.toUpperCase() === cleanCode);
      if (codeExists) {
        throw new Error(`City Code "${cleanCode}" already exists on another record`);
      }

      const nameExists = mockCities.some(
        c => c._id !== id && 
             c.cityName.toLowerCase() === cleanName.toLowerCase() && 
             c.stateName.toLowerCase() === cleanState.toLowerCase()
      );
      if (nameExists) {
        throw new Error(`City "${cleanName}" already exists in State "${cleanState}"`);
      }

      mockCities[idx] = {
        ...mockCities[idx],
        cityName: cleanName,
        stateName: cleanState,
        cityCode: cleanCode,
        status: cityData.status || mockCities[idx].status
      };

      localStorage.setItem('hc_mock_cities', JSON.stringify(mockCities));
      return { message: 'City updated successfully (Mock Mode)', city: mockCities[idx] };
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

      console.warn('Backend server unreachable. Deleting city in local storage mock.');
      
      let mockCities = JSON.parse(localStorage.getItem('hc_mock_cities')) || [];
      const filtered = mockCities.filter(c => c._id !== id);
      localStorage.setItem('hc_mock_cities', JSON.stringify(filtered));
      
      return { message: 'City deleted successfully (Mock Mode)' };
    }
  }
};

export default cityService;
