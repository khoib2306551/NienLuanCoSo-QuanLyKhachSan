import apiClient from './apiClient';

export const homeService = {
  getDestinations: () => apiClient.get('/home/destinations').then((res) => res.data),
  getPropertyTypes: () => apiClient.get('/home/property-types').then((res) => res.data)
};
