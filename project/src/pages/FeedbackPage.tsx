import { Star } from 'lucide-react';

export default function FeedbackPage() {
  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Feedback & Reviews</h1>

      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
          <Star className="w-8 h-8 text-blue-600" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          Feedback System Coming Soon
        </h2>
        <p className="text-gray-600">
          Rate and review your skill exchange experiences. Help build a trusted community.
        </p>
      </div>
    </div>
  );
}
