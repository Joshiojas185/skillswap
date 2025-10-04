import { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { apiService } from '../../services/apiService';
import { Skill } from '../../types';

interface CreatePostModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function CreatePostModal({ isOpen, onClose, onSuccess }: CreatePostModalProps) {
  const [title, setTitle] = useState('');
  const [offerSkill, setOfferSkill] = useState('');
  const [wantSkill, setWantSkill] = useState('');
  const [category, setCategory] = useState<'technology' | 'sports' | 'medicinal' | 'entrepreneurship'>('technology');
  const [description, setDescription] = useState('');
  const [offerSuggestions, setOfferSuggestions] = useState<Skill[]>([]);
  const [wantSuggestions, setWantSuggestions] = useState<Skill[]>([]);
  const [showOfferSuggestions, setShowOfferSuggestions] = useState(false);
  const [showWantSuggestions, setShowWantSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [offerDebounceTimer, setOfferDebounceTimer] = useState<NodeJS.Timeout | null>(null);
  const [wantDebounceTimer, setWantDebounceTimer] = useState<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (offerDebounceTimer) {
      clearTimeout(offerDebounceTimer);
    }

    if (offerSkill.length > 0) {
      const timer = setTimeout(async () => {
        const skills = await apiService.searchSkills(offerSkill);
        setOfferSuggestions(skills);
        setShowOfferSuggestions(true);
      }, 300);
      setOfferDebounceTimer(timer);
    } else {
      setOfferSuggestions([]);
      setShowOfferSuggestions(false);
    }

    return () => {
      if (offerDebounceTimer) {
        clearTimeout(offerDebounceTimer);
      }
    };
  }, [offerSkill]);

  useEffect(() => {
    if (wantDebounceTimer) {
      clearTimeout(wantDebounceTimer);
    }

    if (wantSkill.length > 0) {
      const timer = setTimeout(async () => {
        const skills = await apiService.searchSkills(wantSkill);
        setWantSuggestions(skills);
        setShowWantSuggestions(true);
      }, 300);
      setWantDebounceTimer(timer);
    } else {
      setWantSuggestions([]);
      setShowWantSuggestions(false);
    }

    return () => {
      if (wantDebounceTimer) {
        clearTimeout(wantDebounceTimer);
      }
    };
  }, [wantSkill]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await apiService.createPost({
        title,
        offer_skill: offerSkill,
        want_skill: wantSkill,
        category,
        description,
      });
      setTitle('');
      setOfferSkill('');
      setWantSkill('');
      setCategory('technology');
      setDescription('');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to create post:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">Create New Post</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Post Title
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="e.g., Looking to learn React in exchange for Python help"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={e => setCategory(e.target.value as 'technology' | 'sports' | 'medicinal' | 'entrepreneurship')}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="technology">Technology</option>
              <option value="sports">Sports</option>
              <option value="medicinal">Medicinal</option>
              <option value="entrepreneurship">Entrepreneurship</option>
            </select>
          </div>

          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Skill I Offer
            </label>
            <input
              type="text"
              value={offerSkill}
              onChange={e => setOfferSkill(e.target.value)}
              onBlur={() => setTimeout(() => setShowOfferSuggestions(false), 200)}
              onFocus={() => offerSuggestions.length > 0 && setShowOfferSuggestions(true)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="e.g., React, Python, Design..."
            />
            {showOfferSuggestions && offerSuggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                {offerSuggestions.map(skill => (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => {
                      setOfferSkill(skill.name);
                      setShowOfferSuggestions(false);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 transition-colors"
                  >
                    {skill.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Skill I Want
            </label>
            <input
              type="text"
              value={wantSkill}
              onChange={e => setWantSkill(e.target.value)}
              onBlur={() => setTimeout(() => setShowWantSuggestions(false), 200)}
              onFocus={() => wantSuggestions.length > 0 && setShowWantSuggestions(true)}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="e.g., Machine Learning, AWS..."
            />
            {showWantSuggestions && wantSuggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                {wantSuggestions.map(skill => (
                  <button
                    key={skill.id}
                    type="button"
                    onClick={() => {
                      setWantSkill(skill.name);
                      setShowWantSuggestions(false);
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 transition-colors"
                  >
                    {skill.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              required
              rows={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Describe what you can teach and what you'd like to learn..."
            />
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700 transition-colors font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating...' : 'Create Post'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl hover:bg-gray-300 transition-colors font-semibold"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
