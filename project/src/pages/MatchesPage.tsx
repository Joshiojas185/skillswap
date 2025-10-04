import { useState, useEffect } from 'react';
import { MessageCircle, Check, X, Clock } from 'lucide-react';
import { apiService } from '../services/apiService';
import { Match } from '../types';
import ChatModal from '../components/Matches/ChatModal';

export default function MatchesPage() {
  const [matches, setMatches] = useState<Match[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMatch, setSelectedMatch] = useState<Match | null>(null);
  const [showChatModal, setShowChatModal] = useState(false);

  useEffect(() => {
    loadMatches();
  }, []);

  const loadMatches = async () => {
    setLoading(true);
    try {
      const data = await apiService.getMatches();
      setMatches(data);
    } catch (error) {
      console.error('Failed to load matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRespond = async (matchId: string, status: 'accepted' | 'rejected') => {
    try {
      await apiService.respondToMatch(matchId, status);
      await loadMatches();
    } catch (error) {
      console.error('Failed to respond to match:', error);
    }
  };

  const handleOpenChat = (match: Match) => {
    setSelectedMatch(match);
    setShowChatModal(true);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'accepted':
        return 'border-green-500';
      case 'proposed':
        return 'border-yellow-500';
      case 'rejected':
        return 'border-red-500';
      case 'completed':
        return 'border-blue-500';
      default:
        return 'border-gray-300';
    }
  };

  const getStatusBadge = (status: string) => {
    const colors = {
      accepted: 'bg-green-100 text-green-700',
      proposed: 'bg-yellow-100 text-yellow-700',
      rejected: 'bg-red-100 text-red-700',
      completed: 'bg-blue-100 text-blue-700',
    };

    return (
      <span className={`px-3 py-1 rounded-xl text-sm font-medium ${colors[status as keyof typeof colors]}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    );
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
      <h1 className="text-3xl font-bold text-gray-900 mb-8">My Matches</h1>

      {matches.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg p-12 text-center">
          <p className="text-gray-600">No matches yet. Start browsing posts to make connections!</p>
        </div>
      ) : (
        <div className="space-y-4">
          {matches.map(match => (
            <div
              key={match.id}
              className={`bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow border-l-4 ${getStatusColor(match.status)}`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="text-xl font-bold text-gray-900">
                      {match.proposer_name} ↔ {match.receiver_name}
                    </h3>
                    {getStatusBadge(match.status)}
                  </div>
                  <p className="text-sm text-gray-600">
                    Reputation: ⭐ {typeof match.other_user_reputation === 'number' ? match.other_user_reputation.toFixed(1) : '0.0'}
                  </p>
                </div>

                {match.status === 'accepted' && (
                  <button
                    onClick={() => handleOpenChat(match)}
                    className="relative bg-blue-600 text-white px-4 py-2 rounded-xl hover:bg-blue-700 transition-colors flex items-center gap-2"
                  >
                    <MessageCircle className="w-5 h-5" />
                    Chat
                    {match.unread_messages > 0 && (
                      <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {match.unread_messages}
                      </span>
                    )}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <span className="text-sm text-gray-600">Offering: </span>
                  <span className="font-semibold text-blue-600">{match.offer_skill}</span>
                </div>
                <div>
                  <span className="text-sm text-gray-600">Looking for: </span>
                  <span className="font-semibold text-green-600">{match.want_skill}</span>
                </div>
              </div>

              {match.message && (
                <div className="bg-gray-50 rounded-xl p-4 mb-4">
                  <p className="text-sm text-gray-600 mb-1">Message:</p>
                  <p className="text-gray-900">{match.message}</p>
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    Created: {formatDate(match.created_at)}
                  </span>
                  {match.updated_at !== match.created_at && (
                    <span>Updated: {formatDate(match.updated_at)}</span>
                  )}
                </div>

                {match.status === 'proposed' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleRespond(match.id, 'accepted')}
                      className="bg-green-600 text-white px-4 py-2 rounded-xl hover:bg-green-700 transition-colors flex items-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      Accept
                    </button>
                    <button
                      onClick={() => handleRespond(match.id, 'rejected')}
                      className="bg-red-600 text-white px-4 py-2 rounded-xl hover:bg-red-700 transition-colors flex items-center gap-2"
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <ChatModal
        isOpen={showChatModal}
        match={selectedMatch}
        onClose={() => setShowChatModal(false)}
      />
    </div>
  );
}
