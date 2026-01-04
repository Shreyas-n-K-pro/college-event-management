import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, MapPin, CheckCircle, Clock, XCircle, Download, Award, Star, X } from 'lucide-react'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../contexts/AuthContext'
import API_URL from '../config/api'

const Dashboard = () => {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [registrations, setRegistrations] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all') // all, upcoming, past
  
  // Rating Modal State
  const [showRatingModal, setShowRatingModal] = useState(false)
  const [ratingEventId, setRatingEventId] = useState(null)
  const [ratingEventTitle, setRatingEventTitle] = useState('')
  const [selectedRating, setSelectedRating] = useState(0)
  const [hoverRating, setHoverRating] = useState(0)
  const [ratingComment, setRatingComment] = useState('')
  const [submittingRating, setSubmittingRating] = useState(false)
  const [downloadingCert, setDownloadingCert] = useState(null)

  useEffect(() => {
    if (user) {
      fetchRegistrations()
    }
  }, [user])

  const fetchRegistrations = async () => {
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`${API_URL}/registrations/my`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (response.data.success) {
        setRegistrations(response.data.data)
      }
    } catch (error) {
      console.error('Error fetching registrations:', error)
    } finally {
      setLoading(false)
    }
  }

  const downloadCertificate = async (eventId, eventTitle) => {
    setDownloadingCert(eventId)
    try {
      const token = localStorage.getItem('token')
      const response = await axios.get(`${API_URL}/certificates/event/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob'
      })
      
      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `Certificate-${eventTitle.replace(/\s+/g, '_')}.pdf`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
      
      toast.success('🎉 Certificate downloaded successfully!')
    } catch (error) {
      console.error('Error downloading certificate:', error)
      
      // Check if it's a JSON response (requires rating)
      if (error.response?.data instanceof Blob) {
        const text = await error.response.data.text()
        try {
          const jsonData = JSON.parse(text)
          if (jsonData.requires_rating) {
            // Show rating modal
            setRatingEventId(eventId)
            setRatingEventTitle(eventTitle)
            setShowRatingModal(true)
            toast('⭐ Please rate the event first to get your certificate', { icon: '📝' })
          } else {
            toast.error(jsonData.message || 'Failed to download certificate')
          }
        } catch {
          toast.error('Failed to download certificate')
        }
      } else if (error.response?.data?.requires_rating) {
        setRatingEventId(eventId)
        setRatingEventTitle(eventTitle)
        setShowRatingModal(true)
        toast('⭐ Please rate the event first to get your certificate', { icon: '📝' })
      } else if (error.response?.status === 404) {
        toast.error('Certificate not available yet')
      } else {
        toast.error(error.response?.data?.message || 'Failed to download certificate')
      }
    } finally {
      setDownloadingCert(null)
    }
  }

  const submitRating = async () => {
    if (selectedRating === 0) {
      toast.error('Please select a rating')
      return
    }

    setSubmittingRating(true)
    try {
      const token = localStorage.getItem('token')
      await axios.post(
        `${API_URL}/ratings`,
        {
          eventId: ratingEventId,
          ratingStars: selectedRating,
          comment: ratingComment || null
        },
        { headers: { Authorization: `Bearer ${token}` } }
      )

      toast.success('⭐ Rating submitted! Downloading certificate...')
      setShowRatingModal(false)
      setSelectedRating(0)
      setRatingComment('')
      
      // Now download the certificate
      await downloadCertificate(ratingEventId, ratingEventTitle)
    } catch (error) {
      console.error('Error submitting rating:', error)
      toast.error(error.response?.data?.error || 'Failed to submit rating')
    } finally {
      setSubmittingRating(false)
    }
  }

  const closeRatingModal = () => {
    setShowRatingModal(false)
    setSelectedRating(0)
    setHoverRating(0)
    setRatingComment('')
    setRatingEventId(null)
    setRatingEventTitle('')
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    })
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'attended':
      case 'confirmed':
        return <CheckCircle className="w-5 h-5 text-green-500" />
      case 'registered':
        return <Clock className="w-5 h-5 text-blue-500" />
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-red-500" />
      default:
        return null
    }
  }

  const getStatusBadge = (status) => {
    const styles = {
      registered: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
      attended: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      confirmed: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
      pending: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
      cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
    }

    return (
      <span className={`px-2 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-700'}`}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </span>
    )
  }

  const filteredRegistrations = registrations.filter(reg => {
    if (filter === 'upcoming') {
      return new Date(reg.date) >= new Date()
    }
    if (filter === 'past') {
      return new Date(reg.date) < new Date()
    }
    return true
  })

  const upcomingCount = registrations.filter(reg => new Date(reg.date) >= new Date()).length
  const pastCount = registrations.filter(reg => new Date(reg.date) < new Date()).length

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-heading mb-2">My Dashboard</h1>
        <p className="text-gray-600 dark:text-gray-400">
          Welcome back, {user?.name}!
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">Total Events</p>
          <p className="text-3xl font-bold">{registrations.length}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">Upcoming</p>
          <p className="text-3xl font-bold text-green-500">{upcomingCount}</p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg">
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-2">Attended</p>
          <p className="text-3xl font-bold text-gray-500">{pastCount}</p>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 mb-8">
        <div className="flex gap-4 border-b dark:border-gray-700 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`pb-3 px-4 font-medium transition ${
              filter === 'all'
                ? 'border-b-2 border-primary text-primary'
                : 'text-gray-600 dark:text-gray-400 hover:text-primary'
            }`}
          >
            All Events ({registrations.length})
          </button>
          <button
            onClick={() => setFilter('upcoming')}
            className={`pb-3 px-4 font-medium transition ${
              filter === 'upcoming'
                ? 'border-b-2 border-primary text-primary'
                : 'text-gray-600 dark:text-gray-400 hover:text-primary'
            }`}
          >
            Upcoming ({upcomingCount})
          </button>
          <button
            onClick={() => setFilter('past')}
            className={`pb-3 px-4 font-medium transition ${
              filter === 'past'
                ? 'border-b-2 border-primary text-primary'
                : 'text-gray-600 dark:text-gray-400 hover:text-primary'
            }`}
          >
            Past Events ({pastCount})
          </button>
        </div>

        {/* Registrations List */}
        {filteredRegistrations.length === 0 ? (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 mx-auto text-gray-400 mb-4" />
            <p className="text-xl text-gray-600 dark:text-gray-400 mb-4">
              No {filter !== 'all' ? filter : ''} events found
            </p>
            <button
              onClick={() => navigate('/events')}
              className="btn-primary"
            >
              Browse Events
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredRegistrations.map((reg) => (
              <div
                key={reg.id}
                onClick={() => navigate(`/events/${reg.event_id}`)}
                className="flex items-start gap-4 p-4 border dark:border-gray-700 rounded-lg hover:shadow-lg transition cursor-pointer"
              >
                {reg.banner_url ? (
                  <img
                    src={`http://localhost:5000${reg.banner_url}`}
                    alt={reg.title}
                    className="w-24 h-24 object-cover rounded-lg flex-shrink-0"
                  />
                ) : (
                  <div className="w-24 h-24 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-8 h-8 text-white opacity-50" />
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4 mb-2">
                    <h3 className="font-bold text-lg">{reg.title}</h3>
                    {getStatusBadge(reg.status)}
                  </div>

                  <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>{formatDate(reg.date)}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4" />
                      <span>{reg.venue}</span>
                    </div>

                    <div className="flex items-center gap-2 mt-2">
                      {getStatusIcon(reg.status)}
                      <span className="text-xs">
                        Registered on {formatDate(reg.registered_at)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="text-right flex-shrink-0 space-y-2">
                  <span className="px-3 py-1 bg-primary/10 text-primary text-xs rounded-full capitalize block">
                    {reg.category}
                  </span>
                  
                  {/* Certificate Download - only for past events */}
                  {new Date(reg.date) < new Date() && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        downloadCertificate(reg.event_id, reg.title)
                      }}
                      disabled={downloadingCert === reg.event_id}
                      className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 mt-2 disabled:opacity-50"
                      title="Download Certificate"
                    >
                      {downloadingCert === reg.event_id ? (
                        <>
                          <div className="w-4 h-4 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
                          Loading...
                        </>
                      ) : (
                        <>
                          <Award className="w-4 h-4" />
                          Get Certificate
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rating Modal */}
      {showRatingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full p-6 relative">
            <button
              onClick={closeRatingModal}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-6 h-6" />
            </button>

            <div className="text-center mb-6">
              <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                <Star className="w-8 h-8 text-yellow-500" />
              </div>
              <h2 className="text-2xl font-bold mb-2">Rate This Event</h2>
              <p className="text-gray-600 dark:text-gray-400 text-sm">
                Rate <span className="font-semibold text-primary">"{ratingEventTitle}"</span> to download your certificate
              </p>
            </div>

            {/* Star Rating */}
            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setSelectedRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-10 h-10 ${
                      star <= (hoverRating || selectedRating)
                        ? 'text-yellow-400 fill-yellow-400'
                        : 'text-gray-300 dark:text-gray-600'
                    }`}
                  />
                </button>
              ))}
            </div>

            <p className="text-center text-sm text-gray-500 dark:text-gray-400 mb-4">
              {selectedRating === 0 && 'Click to rate'}
              {selectedRating === 1 && '😞 Poor'}
              {selectedRating === 2 && '😐 Fair'}
              {selectedRating === 3 && '🙂 Good'}
              {selectedRating === 4 && '😊 Very Good'}
              {selectedRating === 5 && '🤩 Excellent!'}
            </p>

            {/* Comment */}
            <textarea
              value={ratingComment}
              onChange={(e) => setRatingComment(e.target.value)}
              placeholder="Share your experience (optional)..."
              className="w-full p-3 border dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700 focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
              rows={3}
              maxLength={500}
            />
            <p className="text-xs text-gray-400 text-right mt-1">{ratingComment.length}/500</p>

            {/* Submit Button */}
            <button
              onClick={submitRating}
              disabled={selectedRating === 0 || submittingRating}
              className="w-full mt-4 py-3 bg-gradient-to-r from-primary to-accent text-white rounded-lg font-semibold hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submittingRating ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Award className="w-5 h-5" />
                  Submit & Get Certificate
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default Dashboard
