import axios from 'axios';
import { apiClient } from './client';

export interface HealthResponse {
  status: string;
  version?: string;
  timestamp?: string;
}

export const healthApi = {
  check: async (baseURL?: string): Promise<HealthResponse> => {
    const client = baseURL 
      ? axios.create({ ...apiClient.defaults, baseURL })
      : apiClient;
    const response = await client.get<HealthResponse>('/health');
    return response.data;
  },
};

