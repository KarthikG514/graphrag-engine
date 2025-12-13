// Dataset management API

import { apiClient } from './client';
import type { Dataset, Document } from '../types';

export const datasetApi = {
  // Get all datasets
  async getDatasets(): Promise<Dataset[]> {
    const response = await apiClient.get<Dataset[]>('/api/v1/datasets');
    return response.data;
  },

  // Get dataset by ID
  async getDataset(id: string): Promise<Dataset> {
    const response = await apiClient.get<Dataset>(`/api/v1/datasets/${id}`);
    return response.data;
  },

  // Create dataset
  async createDataset(data: { name: string; description?: string }): Promise<Dataset> {
    const response = await apiClient.post<Dataset>('/api/v1/datasets', data);
    return response.data;
  },

  // Update dataset
  async updateDataset(id: string, updates: Partial<Dataset>): Promise<Dataset> {
    const response = await apiClient.patch<Dataset>(`/api/v1/datasets/${id}`, updates);
    return response.data;
  },

  // Delete dataset
  async deleteDataset(id: string): Promise<void> {
    await apiClient.delete(`/api/v1/datasets/${id}`);
  },

  // Upload documents to dataset
  async uploadDocuments(datasetId: string, files: File[]): Promise<{ uploaded: number; failed: number }> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const response = await apiClient.post<{ uploaded: number; failed: number }>(
      `/api/v1/datasets/${datasetId}/documents`,
      formData,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      }
    );
    return response.data;
  },
};

export const documentApi = {
  // List all documents
  async listDocuments(): Promise<Document[]> {
    try {
      const response = await apiClient.get<Document[]>('/api/v1/documents');
      return response.data;
    } catch {
      // Return empty array if endpoint doesn't exist yet
      return [];
    }
  },

  // Get document by ID
  async getDocument(id: string): Promise<Document> {
    const response = await apiClient.get<Document>(`/api/v1/documents/${id}`);
    return response.data;
  },
};



