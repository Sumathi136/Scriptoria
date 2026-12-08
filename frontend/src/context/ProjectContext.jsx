import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const ProjectContext = createContext(null);

export function ProjectProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchProjects = useCallback(async () => {
    const token = localStorage.getItem('scriptoria_token');
    if (!isAuthenticated || !token) {
      setProjects([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.get('/projects');
      setProjects(res.data.projects || []);
    } catch {
      // Keep existing state if backend is temporarily unreachable
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  const fetchProjectById = useCallback(async (projectId) => {
    const res = await api.get(`/projects/${projectId}`);
    const fullProject = res.data.project;
    setProjects((prev) => {
      const exists = prev.some((p) => String(p.id) === String(fullProject.id));
      return exists
        ? prev.map((p) => (String(p.id) === String(fullProject.id) ? fullProject : p))
        : [fullProject, ...prev];
    });
    return fullProject;
  }, []);

  const getProject = (projectId) =>
    projects.find((p) => String(p.id) === String(projectId)) || null;

  const createProject = async (data) => {
    const res = await api.post('/projects', {
      title: data.title.trim(),
      genre: data.genre,
      language: data.language || 'English',
      duration: Number(data.duration) || 120,
      targetAudience: data.targetAudience || 'General',
      tone: data.tone || 'Dramatic',
      storyIdea: data.storyIdea || '',
      additionalInstructions: data.additionalInstructions || '',
    });
    const created = res.data.project;
    setProjects((prev) => [created, ...prev]);
    return created;
  };

  const updateProject = async (projectId, updates) => {
    setProjects((prev) =>
      prev.map((p) =>
        String(p.id) === String(projectId)
          ? { ...p, ...updates, updatedAt: new Date().toISOString() }
          : p
      )
    );
    const projectFields = {};
    for (const key of [
      'title',
      'genre',
      'language',
      'duration',
      'targetAudience',
      'storyIdea',
      'tone',
      'additionalInstructions',
      'status',
    ]) {
      if (key in updates) projectFields[key] = updates[key];
    }
    if (Object.keys(projectFields).length > 0) {
      try {
        await api.put(`/projects/${projectId}`, projectFields);
      } catch {
        // Handled by caller if needed
      }
    }
  };

  const saveStory = async (projectId, storyData) => {
    const res = await api.put(`/projects/${projectId}/story`, storyData);
    const savedStory = res.data.story;
    setProjects((prev) =>
      prev.map((p) =>
        String(p.id) === String(projectId) ? { ...p, story: savedStory } : p
      )
    );
    return savedStory;
  };

  const deleteProject = async (projectId) => {
    await api.delete(`/projects/${projectId}`);
    setProjects((prev) => prev.filter((p) => String(p.id) !== String(projectId)));
  };

  return (
    <ProjectContext.Provider
      value={{
        projects,
        loading,
        fetchProjects,
        fetchProjectById,
        getProject,
        createProject,
        updateProject,
        saveStory,
        deleteProject,
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectContext);
  if (!context) {
    throw new Error('useProjects must be used within a ProjectProvider');
  }
  return context;
}
