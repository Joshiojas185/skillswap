import { useState, useEffect } from 'react';
import { Search, User, Calendar, CheckCircle } from 'lucide-react';
import { apiService } from '../services/apiService';
import { Post } from '../types';
import ProposeModal from '../components/Posts/ProposeModal';

export default function BrowsePostsPage() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchOffer, setSearchOffer] = useState('');
  const [searchWant, setSearchWant] = useState('');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [showProposeModal, setShowProposeModal] = useState(false);

  useEffect(() => {
    loadPosts();
  }, []);

  useEffect(() => {
    filterPosts();
  }, [searchOffer, searchWant, posts]);

  const loadPosts = async () => {
    setLoading(true);
    try {
      const data = await apiService.searchPosts();
      const user = await apiService.getCurrentUser();
      const otherPosts = data.filter(p => p.user_id !== user.id);
      setPosts(otherPosts);
      setFilteredPosts(otherPosts);
    } catch (error) {
      console.error('Failed to load posts:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterPosts = () => {
    let filtered = [...posts];

    if (searchOffer) {
      filtered = filtered.filter(p =>
        p.offer_skill.toLowerCase().includes(searchOffer.toLowerCase())
      );
    }

    if (searchWant) {
      filtered = filtered.filter(p =>
        p.want_skill.toLowerCase().includes(searchWant.toLowerCase())
      );
    }

    setFilteredPosts(filtered);
  };

  const handlePropose = (post: Post) => {
    setSelectedPost(post);
    setShowProposeModal(true);
  };

  const handleProposeSuccess = () => {
    // The API service will handle marking the post as proposed
    // No need to update local state anymore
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
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Browse Posts</h1>

      <div className="bg-white rounded-xl shadow-lg p-6 mb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Offered Skill
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchOffer}
                onChange={e => setSearchOffer(e.target.value)}
                placeholder="e.g., React, Python..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Filter by Wanted Skill
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchWant}
                onChange={e => setSearchWant(e.target.value)}
                placeholder="e.g., Machine Learning, AWS..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg p-12 text-center">
          <p className="text-gray-600">No posts found matching your criteria.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredPosts.map(post => {
            const isProposed = apiService.isPostProposed(post.id);

            return (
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

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Calendar className="w-4 h-4" />
                    {formatDate(post.created_at)}
                  </div>

                  <button
                    onClick={() => handlePropose(post)}
                    disabled={isProposed}
                    className={`px-4 py-2 rounded-xl font-semibold transition-all flex items-center gap-2 ${
                      isProposed
                        ? 'bg-green-100 text-green-700 cursor-not-allowed'
                        : 'bg-blue-600 text-white hover:bg-blue-700'
                    }`}
                  >
                    {isProposed ? (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        Proposed
                      </>
                    ) : (
                      'Propose'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ProposeModal
        isOpen={showProposeModal}
        post={selectedPost}
        onClose={() => setShowProposeModal(false)}
        onSuccess={handleProposeSuccess}
      />
    </div>
  );
}
