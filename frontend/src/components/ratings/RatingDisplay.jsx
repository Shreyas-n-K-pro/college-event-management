import { useState, useEffect } from 'react';
import { Star, MessageSquare } from 'lucide-react';
import api from '../../services/api';

const RatingDisplay = ({ eventId, showComments = true }) => {
  const [ratings, setRatings] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchRatings();
  }, [eventId, page]);

  const fetchRatings = async () => {
    try {
      const response = await api.get(`/ratings/event/${eventId}`, {
        params: { limit: 10, offset: (page - 1) * 10 }
      });
      setRatings(response.data.ratings || []);
      setSummary(response.data.summary || null);
    } catch (error) {
      console.error('Error fetching ratings:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderStars = (rating) => {
    return (
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`w-4 h-4 ${
              star <= rating
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-300 dark:text-gray-600'
            }`}
          />
        ))}
      </div>
    );
  };

  const renderRatingBar = (count, total) => {
    const percentage = total > 0 ? (count / total) * 100 : 0;
    return (
      <div className="flex items-center gap-2">
        <div className="flex-1 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <div
            className="h-full bg-yellow-400 transition-all duration-300"
            style={{ width: `${percentage}%` }}
          />
        </div>
        <span className="text-sm text-gray-600 dark:text-gray-400 w-8 text-right">
          {count}
        </span>
      </div>
    );
  };

  if (loading) {
    return (
      <div className="animate-pulse">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded mb-4 w-48"></div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 bg-gray-200 dark:bg-gray-700 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (!summary || summary.total_ratings === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6">
        <p className="text-gray-500 dark:text-gray-400 text-center">
          No ratings yet. Be the first to rate this event!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Rating Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Rating Summary
        </h3>
        
        <div className="grid md:grid-cols-2 gap-6">
          {/* Average Rating */}
          <div className="flex flex-col items-center justify-center p-6 bg-gradient-to-br from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 rounded-xl">
            <div className="text-5xl font-bold text-gray-900 dark:text-white mb-2">
              {summary.average_rating ? parseFloat(summary.average_rating).toFixed(1) : '0.0'}
            </div>
            <div className="flex items-center gap-1 mb-2">
              {renderStars(Math.round(summary.average_rating))}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Based on {summary.total_ratings} {summary.total_ratings === 1 ? 'rating' : 'ratings'}
            </p>
          </div>

          {/* Rating Distribution */}
          <div className="space-y-2">
            {[5, 4, 3, 2, 1].map((star) => (
              <div key={star} className="flex items-center gap-3">
                <div className="flex items-center gap-1 w-16">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    {star}
                  </span>
                  <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                </div>
                {renderRatingBar(
                  summary[`${['one', 'two', 'three', 'four', 'five'][star - 1]}_star_count`],
                  summary.total_ratings
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Individual Ratings */}
      {showComments && ratings.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <MessageSquare className="w-5 h-5" />
            Reviews
          </h3>
          
          <div className="space-y-4">
            {ratings.map((rating) => (
              <div
                key={rating.id}
                className="border-b border-gray-100 dark:border-gray-700 pb-4 last:border-0 last:pb-0"
              >
                <div className="flex items-start gap-3">
                  {rating.avatar_url ? (
                    <img
                      src={rating.avatar_url}
                      alt={rating.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                      {rating.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {rating.name}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {new Date(rating.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    
                    {renderStars(rating.rating_stars)}
                    
                    {rating.comment && (
                      <p className="mt-2 text-gray-700 dark:text-gray-300 text-sm">
                        {rating.comment}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default RatingDisplay;
