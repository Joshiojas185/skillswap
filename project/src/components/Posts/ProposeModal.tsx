import { useState } from 'react';
import { X } from 'lucide-react';
import { apiService } from '../../services/apiService';
import { Post } from '../../types';

interface ProposeModalProps {
  isOpen: boolean;
  post: Post | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ProposeModal({ isOpen, post, onClose, onSuccess }: ProposeModalProps) {
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post) return;

    setLoading(true);
    try {
      await apiService.proposeMatch(post.id, message);
      setMessage('');
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to propose match:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen || !post) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-lg max-w-lg w-full">
        <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Propose Match</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="text-sm text-gray-600 mb-2">You're proposing to:</p>
            <p className="font-semibold text-gray-900">{post.user_name}</p>
            <div className="mt-3 flex gap-4 text-sm">
              <div>
                <span className="text-gray-600">They offer: </span>
                <span className="font-medium text-blue-600">{post.offer_skill}</span>
              </div>
              <div>
                <span className="text-gray-600">They want: </span>
                <span className="font-medium text-green-600">{post.want_skill}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Your Message
            </label>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              required
              rows={5}
              className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              placeholder="Introduce yourself and explain why you'd be a good match..."
            />
          </div>

          <div className="flex gap-4">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-3 rounded-xl hover:bg-blue-700 transition-colors font-semibold disabled:bg-gray-400 disabled:cursor-not-allowed"
            >
              {loading ? 'Sending...' : 'Send Proposal'}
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
