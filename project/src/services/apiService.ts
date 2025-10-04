import { User, Post, Match, Message, Notification, DashboardStats, AuthResponse } from '../types';

const API_BASE_URL = 'http://localhost:5000/api';

// Token management
let authToken: string | null = localStorage.getItem('authToken');

// Track proposed posts locally (since backend doesn't have this feature)
const proposedPosts = new Set<string>();

const setAuthToken = (token: string | null) => {
  authToken = token;
  if (token) {
    localStorage.setItem('authToken', token);
  } else {
    localStorage.removeItem('authToken');
  }
};

const getAuthHeaders = () => {
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }
  
  return headers;
};

const handleApiResponse = async <T>(response: Response): Promise<T> => {
  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error || `HTTP error! status: ${response.status}`);
  }
  
  return data;
};

export const apiService = {
  // Authentication
  async authenticateWithGoogle(code: string): Promise<AuthResponse> {
    const response = await fetch(`${API_BASE_URL}/auth/google`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ code }),
    });

    const data = await handleApiResponse<AuthResponse>(response);
    setAuthToken(data.token);
    return data;
  },

  logout(): void {
    setAuthToken(null);
  },

  isAuthenticated(): boolean {
    return !!authToken;
  },

  getToken(): string | null {
    return authToken;
  },

  // User Profile
  async getCurrentUser(): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/user/profile`, {
      headers: getAuthHeaders(),
    });

    const data = await handleApiResponse<{ success: boolean; profile: User }>(response);
    return data.profile;
  },

  async updateProfile(bio: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/user/profile`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ bio }),
    });

    await handleApiResponse<{ success: boolean; message: string }>(response);
  },

  async getUserById(id: string): Promise<User> {
    const response = await fetch(`${API_BASE_URL}/user/${id}`, {
      headers: getAuthHeaders(),
    });

    const data = await handleApiResponse<{ success: boolean; profile: User }>(response);
    return data.profile;
  },

  // Posts
  async createPost(data: { 
    offer_skill: string; 
    want_skill: string; 
    category: 'technology' | 'sports' | 'medicinal' | 'entrepreneurship';
    title: string;
    description?: string;
  }): Promise<{ postId: number; message: string }> {
    const response = await fetch(`${API_BASE_URL}/posts`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });

    return await handleApiResponse<{ success: boolean; postId: number; message: string }>(response);
  },

  async getMyPosts(): Promise<Post[]> {
    const response = await fetch(`${API_BASE_URL}/posts/my`, {
      headers: getAuthHeaders(),
    });

    const data = await handleApiResponse<{ success: boolean; posts: Post[] }>(response);
    return data.posts;
  },

  async searchPosts(filters?: { category?: string; search?: string }): Promise<Post[]> {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.search) params.append('search', filters.search);

    const response = await fetch(`${API_BASE_URL}/posts?${params.toString()}`);
    const data = await handleApiResponse<{ success: boolean; posts: Post[] }>(response);
    return data.posts;
  },

  async getPostById(id: string): Promise<Post> {
    const response = await fetch(`${API_BASE_URL}/posts/${id}`);
    const data = await handleApiResponse<{ success: boolean; post: Post }>(response);
    return data.post;
  },

  async updatePostStatus(id: string, status: 'active' | 'inactive'): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/posts/${id}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });

    await handleApiResponse<{ success: boolean; message: string }>(response);
  },

  // Matches/Proposals
  async proposeMatch(postId: string, proposal_message: string): Promise<{ matchId: number; message: string }> {
    const response = await fetch(`${API_BASE_URL}/posts/${postId}/propose`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ proposal_message }),
    });

    const result = await handleApiResponse<{ success: boolean; matchId: number; message: string }>(response);
    
    // Mark post as proposed locally
    this.markPostAsProposed(postId);
    
    return result;
  },

  async respondToMatch(matchId: string, status: 'accepted' | 'rejected'): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/matches/${matchId}/respond`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });

    await handleApiResponse<{ success: boolean; message: string }>(response);
  },

  async getMatches(): Promise<Match[]> {
    const response = await fetch(`${API_BASE_URL}/matches`, {
      headers: getAuthHeaders(),
    });

    const data = await handleApiResponse<{ success: boolean; matches: Match[] }>(response);
    return data.matches;
  },

  async updateMatchStatus(matchId: string, status: 'completed' | 'cancelled'): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/matches/${matchId}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });

    await handleApiResponse<{ success: boolean; message: string }>(response);
  },

  // Messages
  async getMessages(matchId: string): Promise<Message[]> {
    const response = await fetch(`${API_BASE_URL}/matches/${matchId}/messages`, {
      headers: getAuthHeaders(),
    });

    const data = await handleApiResponse<{ success: boolean; messages: Message[] }>(response);
    return data.messages;
  },

  async sendMessage(matchId: string, message: string): Promise<{ messageId: number; message: string }> {
    const response = await fetch(`${API_BASE_URL}/matches/${matchId}/messages`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ message }),
    });

    return await handleApiResponse<{ success: boolean; messageId: number; message: string }>(response);
  },

  // Feedback
  async submitFeedback(matchId: string, rating: number, comment?: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/matches/${matchId}/feedback`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ rating, comment }),
    });

    await handleApiResponse<{ success: boolean; message: string }>(response);
  },

  // Notifications
  async getNotifications(): Promise<Notification[]> {
    const response = await fetch(`${API_BASE_URL}/notifications`, {
      headers: getAuthHeaders(),
    });

    const data = await handleApiResponse<{ success: boolean; notifications: Notification[] }>(response);
    return data.notifications;
  },

  async markNotificationRead(notificationId: string): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/notifications/${notificationId}/read`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });

    await handleApiResponse<{ success: boolean; message: string }>(response);
  },

  async markAllNotificationsRead(): Promise<void> {
    const response = await fetch(`${API_BASE_URL}/notifications/read-all`, {
      method: 'PUT',
      headers: getAuthHeaders(),
    });

    await handleApiResponse<{ success: boolean; message: string }>(response);
  },

  // Dashboard
  async getDashboardStats(): Promise<DashboardStats> {
    const response = await fetch(`${API_BASE_URL}/dashboard`, {
      headers: getAuthHeaders(),
    });

    const data = await handleApiResponse<{ success: boolean; dashboard: DashboardStats }>(response);
    return data.dashboard;
  },

  isPostProposed(postId: string): boolean {
    return proposedPosts.has(postId);
  },

  markPostAsProposed(postId: string): void {
    proposedPosts.add(postId);
  },

  // Skills search (mock implementation since backend doesn't have skills table)
  async searchSkills(query: string): Promise<{ id: string; name: string }[]> {
    // Mock skills data - in a real app, this would come from a skills API
    const mockSkills = [
  { id: '1', name: 'React' },
  { id: '2', name: 'TypeScript' },
  { id: '3', name: 'Node.js' },
  { id: '4', name: 'Python' },
  { id: '5', name: 'Machine Learning' },
  { id: '6', name: 'AWS' },
  { id: '7', name: 'Docker' },
  { id: '8', name: 'Kubernetes' },
  { id: '9', name: 'GraphQL' },
  { id: '10', name: 'PostgreSQL' },
      { id: '11', name: 'JavaScript' },
      { id: '12', name: 'Java' },
      { id: '13', name: 'C++' },
      { id: '14', name: 'Go' },
      { id: '15', name: 'Rust' },
      { id: '16', name: 'Swift' },
      { id: '17', name: 'Kotlin' },
      { id: '18', name: 'PHP' },
      { id: '19', name: 'Ruby' },
      { id: '20', name: 'C#' },
    ];

    if (!query) return [];

    return mockSkills.filter(skill =>
      skill.name.toLowerCase().includes(query.toLowerCase())
    );
  },

  // Health check
  async healthCheck(): Promise<{ success: boolean; message: string; timestamp: string; version: string }> {
    const response = await fetch(`${API_BASE_URL}/health`);
    return await handleApiResponse<{ success: boolean; message: string; timestamp: string; version: string }>(response);
  },
};