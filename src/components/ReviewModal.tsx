import React, { useState } from 'react';
import { Star, X, CheckCircle, Loader2 } from 'lucide-react';
import { api } from '../services/api.ts';
import { Booking } from '../types/index.ts';

interface ReviewModalProps {
  booking: Booking;
  isOpen: boolean;
  onClose: () => void;
  reviewerRole: 'organizer' | 'worker';
  onSuccess: () => void;
}

export const ReviewModal: React.FC<ReviewModalProps> = ({
  booking,
  isOpen,
  onClose,
  reviewerRole,
  onSuccess,
}) => {
  const [overallRating, setOverallRating] = useState(5);
  const [metric1, setMetric1] = useState(5);
  const [metric2, setMetric2] = useState(5);
  const [metric3, setMetric3] = useState(5);
  const [metric4, setMetric4] = useState(5);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const targetName = reviewerRole === 'organizer'
    ? (booking.worker?.name || 'Worker')
    : (booking.organizer?.name || 'Organizer');

  const revieweeId = reviewerRole === 'organizer' ? booking.workerId : booking.organizerId;

  // Metric Labels
  const metricLabels = reviewerRole === 'organizer'
    ? {
        m1: 'Professionalism',
        m2: 'Punctuality',
        m3: 'Work Quality',
        m4: 'Communication',
      }
    : {
        m1: 'Payment Experience',
        m2: 'Communication',
        m3: 'Work Environment',
        m4: 'Professionalism',
      };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedback.trim()) {
      setError('Please provide a brief feedback note');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await api.submitReview({
        bookingId: booking.id,
        revieweeId,
        reviewerRole,
        overallRating,
        metric1,
        metric2,
        metric3,
        metric4,
        feedback,
      });

      setSubmitted(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Failed to submit review');
    } finally {
      setLoading(false);
    }
  };

  const StarRating = ({ value, onChange }: { value: number; onChange: (v: number) => void }) => (
    <div className="flex space-x-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="p-1 focus:outline-none transition transform hover:scale-110"
        >
          <Star
            className={`w-5 h-5 ${
              star <= value ? 'text-amber-400 fill-amber-400' : 'text-slate-200 dark:text-slate-700'
            }`}
          />
        </button>
      ))}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-5 text-white flex items-center justify-between">
          <div>
            <h3 className="font-bold text-lg">Leave a Review</h3>
            <p className="text-xs text-amber-100 mt-0.5">Rating for {targetName}</p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submitted ? (
            <div className="py-8 text-center space-y-3">
              <div className="w-14 h-14 bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle className="w-8 h-8" />
              </div>
              <h4 className="text-xl font-bold text-slate-800 dark:text-white">Review Submitted!</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">Thank you for rating and keeping the EventStaff community trusted.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Overall Star */}
              <div className="text-center py-2 bg-amber-50/60 dark:bg-amber-950/30 rounded-xl border border-amber-100 dark:border-amber-900/50">
                <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Overall Rating
                </span>
                <div className="flex justify-center">
                  <StarRating value={overallRating} onChange={setOverallRating} />
                </div>
              </div>

              {/* 4 Detailed Metrics */}
              <div className="space-y-2.5 bg-slate-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-700/80 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{metricLabels.m1}</span>
                  <StarRating value={metric1} onChange={setMetric1} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{metricLabels.m2}</span>
                  <StarRating value={metric2} onChange={setMetric2} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{metricLabels.m3}</span>
                  <StarRating value={metric3} onChange={setMetric3} />
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">{metricLabels.m4}</span>
                  <StarRating value={metric4} onChange={setMetric4} />
                </div>
              </div>

              {/* Feedback */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Written Feedback / Comments
                </label>
                <textarea
                  rows={3}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder={`Share your experience working with ${targetName}...`}
                  className="w-full text-xs p-3 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl outline-none focus:ring-2 focus:ring-amber-500 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  required
                />
              </div>

              {error && (
                <div className="p-2.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs rounded-lg">
                  {error}
                </div>
              )}

              <div className="flex items-center space-x-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-xl shadow-md shadow-amber-200 dark:shadow-none transition flex items-center justify-center space-x-1"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Submit Rating</span>}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
