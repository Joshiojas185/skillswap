export interface User {
  id: string;
  email: string;
  name: string;
  bio?: string;
  picture?: string;
  reputation: number;
  role: string;
  googleId?: string;
  postCount?: number;
  matchCount?: number;
  created_at?: string;
}

export interface Post {
  id: string;
  user_id: string;
  user_name?: string;
  user_reputation?: number;
  picture?: string;
  offer_skill: string;
  want_skill: string;
  category: 'technology' | 'sports' | 'medicinal' | 'entrepreneurship';
  title: string;
  description?: string;
  status: 'active' | 'inactive';
  created_at: string;
}

export interface Match {
  id: string;
  post_id: string;
  proposer_id: string;
  proposer_name?: string;
  proposer_reputation?: number;
  owner_id: string;
  owner_name?: string;
  owner_reputation?: number;
  post_title?: string;
  offer_skill?: string;
  want_skill?: string;
  category?: string;
  other_user_name?: string;
  other_user_picture?: string;
  other_user_reputation?: number;
  proposal_message?: string;
  status: 'proposed' | 'accepted' | 'rejected' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  sender_name?: string;
  sender_picture?: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'proposal' | 'proposal_accepted' | 'proposal_rejected' | 'new_message' | 'match_completed' | 'match_cancelled';
  title: string;
  message: string;
  related_id?: string;
  is_read: boolean;
  created_at: string;
}

export interface DashboardStats {
  activePosts: number;
  matches: {
    proposed: number;
    accepted: number;
    completed: number;
    closed: number;
  };
  unreadNotifications: number;
  recentActivity: Notification[];
}

export interface Skill {
  id: string;
  name: string;
}

export interface AuthResponse {
  success: boolean;
  user: User;
  token: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
