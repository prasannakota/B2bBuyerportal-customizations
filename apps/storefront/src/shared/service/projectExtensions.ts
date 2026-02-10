const API_BASE_URL = import.meta.env.VITE_PROJECT_API_URL || 'http://localhost:3002/api';

export interface ProjectExtensionData {
  shoppingListId: number | string;
  projectType?: string;
  zone?: string;
  designationSchedule?: string;
  deliveryDate?: string;
}

export interface ProjectExtensionResponse {
  id: number;
  shoppingListId: number;
  projectType: string | null;
  zone: string | null;
  designationSchedule: string | null;
  deliveryDate: string | null;
  createdAt: string;
  updatedAt: string;
}

// Create or update project extension
export const saveProjectExtension = async (
  data: ProjectExtensionData,
): Promise<ProjectExtensionResponse> => {
  const response = await fetch(`${API_BASE_URL}/project-extensions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to save project extension');
  }

  return response.json();
};

// Get project extension by shopping list ID
export const getProjectExtension = async (
  shoppingListId: number | string,
): Promise<ProjectExtensionResponse | null> => {
  try {
    const response = await fetch(`${API_BASE_URL}/project-extensions/${shoppingListId}`);

    if (response.status === 404) {
      return null;
    }

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch project extension');
    }

    return response.json();
  } catch (error) {
    console.error('Error fetching project extension:', error);
    return null;
  }
};

// Update project extension
export const updateProjectExtension = async (
  shoppingListId: number | string,
  data: Omit<ProjectExtensionData, 'shoppingListId'>,
): Promise<ProjectExtensionResponse> => {
  const response = await fetch(`${API_BASE_URL}/project-extensions/${shoppingListId}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to update project extension');
  }

  return response.json();
};

// Delete project extension
export const deleteProjectExtension = async (shoppingListId: number | string): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/project-extensions/${shoppingListId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to delete project extension');
  }
};

// Get all project extensions
export const getAllProjectExtensions = async (): Promise<ProjectExtensionResponse[]> => {
  const response = await fetch(`${API_BASE_URL}/project-extensions`);

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to fetch project extensions');
  }

  return response.json();
};
