import { useState, useEffect } from 'react';
import { Download, Award, Star } from 'lucide-react';
import api from '../../services/api';
import RatingModal from '../ratings/RatingModal';

const CertificateDownload = ({ registrationId, eventId, eventName, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [hasRating, setHasRating] = useState(false);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    checkRatingStatus();
  }, [eventId]);

  const checkRatingStatus = async () => {
    try {
      const response = await api.get(`/ratings/event/${eventId}/my-rating`);
      setHasRating(response.data.has_rating);
    } catch (error) {
      console.error('Error checking rating:', error);
      setHasRating(false);
    } finally {
      setChecking(false);
    }
  };

  const handleDownloadClick = async () => {
    if (!hasRating) {
      // Show rating modal first
      setShowRatingModal(true);
      return;
    }

    // Proceed with download
    await downloadCertificate();
  };

  const downloadCertificate = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/certificates/${registrationId}`, {
        responseType: 'blob'
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `certificate-${eventName.replace(/\s+/g, '-')}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      if (onSuccess) {
        onSuccess();
      }
    } catch (error) {
      console.error('Error downloading certificate:', error);
      
      if (error.response?.data?.requires_rating) {
        alert('Please rate the event before downloading your certificate');
        setShowRatingModal(true);
      } else {
        alert(error.response?.data?.message || 'Failed to download certificate');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRatingSubmit = async ({ rating, comment }) => {
    try {
      await api.post('/ratings', {
        eventId,
        ratingStars: rating,
        comment
      });
      
      setHasRating(true);
      setShowRatingModal(false);
      
      // Now download the certificate
      await downloadCertificate();
    } catch (error) {
      throw error;
    }
  };

  if (checking) {
    return (
      <div className="animate-pulse">
        <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded-lg"></div>
      </div>
    );
  }

  return (
    <>
      <button
        onClick={handleDownloadClick}
        disabled={loading}
        className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium shadow-lg hover:shadow-xl"
      >
        {loading ? (
          <>
            <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
            <span>Generating Certificate...</span>
          </>
        ) : hasRating ? (
          <>
            <Download className="w-5 h-5" />
            <span>Download Certificate</span>
          </>
        ) : (
          <>
            <Star className="w-5 h-5" />
            <span>Rate & Download Certificate</span>
          </>
        )}
      </button>

      {!hasRating && (
        <p className="text-sm text-gray-600 dark:text-gray-400 text-center mt-2">
          Please rate your experience before downloading the certificate
        </p>
      )}

      <RatingModal
        isOpen={showRatingModal}
        onClose={() => setShowRatingModal(false)}
        eventName={eventName}
        onSubmit={handleRatingSubmit}
      />
    </>
  );
};

export default CertificateDownload;
