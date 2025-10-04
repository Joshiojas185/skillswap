import { useState, useEffect } from 'react';
import { Plus, Calendar, User } from 'lucide-react';
import { apiService } from '../services/apiService';
import { Post } from '../types';
import CreatePostModal from '../components/Posts/CreatePostModal';

export default function PostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    loadPosts();
  }, []);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const allPosts = await apiService.searchPosts();
      const user = await apiService.getCurrentUser();
      const myPosts = allPosts.filter(p => p.user_id === user.id);
      setPosts(myPosts);
    } catch (error) {
      console.error('Failed to load posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Posts</h1>
        <button
          onClick={() => setShowCreateModal(true)}
          className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2 shadow-lg"
        >
          <Plus className="w-5 h-5" />
          Create Post
        </button>
      </div>

      {posts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg p-12 text-center">
          <p className="text-gray-600 mb-4">You haven't created any posts yet.</p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Create Your First Post
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {posts.map(post => (
            <div
              key={post.id}
              className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
                    <User className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{post.user_name}</p>
                    <p className="text-sm text-gray-500">⭐ {typeof post.user_reputation === 'number' ? post.user_reputation.toFixed(1) : '0.0'}</p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-xl text-sm font-medium ${
                    post.status === 'active'
                      ? 'bg-green-100 text-green-700'
                      : post.status === 'matched'
                      ? 'bg-blue-100 text-blue-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}
                >
                  {post.status.charAt(0).toUpperCase() + post.status.slice(1)}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div>
                  <span className="text-sm text-gray-600">Offering: </span>
                  <span className="font-semibold text-blue-600">{post.offer_skill}</span>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Looking for: </span>
                  <span className="font-semibold text-green-600">{post.want_skill}</span>
                </div>
              </div>

              <p className="text-gray-700 mb-4 line-clamp-3">{post.description}</p>

              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Calendar className="w-4 h-4" />
                {formatDate(post.created_at)}
              </div>
            </div>
          ))}
        </div>
      )}

      <CreatePostModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={loadPosts}
      />
    </div>
  );
}
