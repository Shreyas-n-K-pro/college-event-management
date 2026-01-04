import { useState, useEffect } from 'react';
import { UserPlus, Mail, Shield, Trash2, Edit2, Users, Eye, Lock, CheckCircle } from 'lucide-react';
import api from '../../services/api';

const CollaboratorManagement = ({ eventId, isOrganizer }) => {
  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [email, setEmail] = useState('');
  const [permission, setPermission] = useState('view_only');
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (eventId) {
      fetchCollaborators();
    }
  }, [eventId]);

  const fetchCollaborators = async () => {
    try {
      const response = await api.get(`/collaborators/event/${eventId}`);
      if (response.data.success) {
        setCollaborators(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching collaborators:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCollaborator = async (e) => {
    e.preventDefault();
    
    if (!email.trim()) {
      alert('Please enter an email address');
      return;
    }

    setAdding(true);
    try {
      const response = await api.post('/collaborators', {
        event_id: eventId,
        user_email: email.trim(),
        permission
      });

      if (response.data.success) {
        alert('Collaborator added successfully!');
        setShowAddModal(false);
        setEmail('');
        setPermission('view_only');
        fetchCollaborators();
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to add collaborator');
    } finally {
      setAdding(false);
    }
  };

  const handleUpdatePermission = async (collaboratorId, newPermission) => {
    try {
      await api.put(`/collaborators/${collaboratorId}`, {
        permission: newPermission
      });
      
      alert('Permission updated successfully');
      fetchCollaborators();
      setEditingId(null);
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update permission');
    }
  };

  const handleRemoveCollaborator = async (collaboratorId, userName) => {
    if (!confirm(`Remove ${userName} as a collaborator?`)) {
      return;
    }

    try {
      await api.delete(`/collaborators/${collaboratorId}`);
      alert('Collaborator removed successfully');
      fetchCollaborators();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to remove collaborator');
    }
  };

  const getPermissionInfo = (permission) => {
    switch (permission) {
      case 'view_only':
        return {
          label: 'View Only',
          icon: <Eye className="w-4 h-4" />,
          color: 'text-blue-600 bg-blue-100 dark:bg-blue-900/30 dark:text-blue-400',
          description: 'Can view event details, registrations, and reports'
        };
      case 'manage_registrations':
        return {
          label: 'Manage Registrations',
          icon: <CheckCircle className="w-4 h-4" />,
          color: 'text-green-600 bg-green-100 dark:bg-green-900/30 dark:text-green-400',
          description: 'Can view events and manage registrations (approve/reject, check-ins)'
        };
      case 'full_access':
        return {
          label: 'Full Access',
          icon: <Shield className="w-4 h-4" />,
          color: 'text-purple-600 bg-purple-100 dark:bg-purple-900/30 dark:text-purple-400',
          description: 'Can view, create, edit, and delete events and all related data'
        };
      default:
        return {
          label: permission,
          icon: <Lock className="w-4 h-4" />,
          color: 'text-gray-600 bg-gray-100 dark:bg-gray-700 dark:text-gray-400',
          description: 'Unknown permission level'
        };
    }
  };

  if (!isOrganizer) {
    return null;
  }

  if (loading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48"></div>
          <div className="space-y-3">
            {[1, 2].map(i => (
              <div key={i} className="h-16 bg-gray-200 dark:bg-gray-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Users className="w-6 h-6 text-purple-600 dark:text-purple-400" />
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Collaborators
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Manage team access to this event
            </p>
          </div>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
        >
          <UserPlus className="w-4 h-4" />
          <span>Add Collaborator</span>
        </button>
      </div>

      {/* Collaborators List */}
      {collaborators.length === 0 ? (
        <div className="text-center py-8">
          <Users className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
          <p className="text-gray-500 dark:text-gray-400">
            No collaborators yet. Add team members to help manage this event.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {collaborators.map((collab) => {
            const permInfo = getPermissionInfo(collab.permission);
            const isEditing = editingId === collab.id;

            return (
              <div
                key={collab.id}
                className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
              >
                <div className="flex items-center gap-3 flex-1">
                  {collab.avatar_url ? (
                    <img
                      src={collab.avatar_url}
                      alt={collab.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-semibold">
                      {collab.name?.charAt(0).toUpperCase()}
                    </div>
                  )}
                  
                  <div className="flex-1">
                    <p className="font-medium text-gray-900 dark:text-white">
                      {collab.name}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      {collab.email}
                    </p>
                  </div>

                  {isEditing ? (
                    <select
                      value={collab.permission}
                      onChange={(e) => handleUpdatePermission(collab.id, e.target.value)}
                      className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white text-sm"
                    >
                      <option value="view_only">View Only</option>
                      <option value="manage_registrations">Manage Registrations</option>
                      <option value="full_access">Full Access</option>
                    </select>
                  ) : (
                    <div className="flex flex-col items-end">
                      <span className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${permInfo.color}`}>
                        {permInfo.icon}
                        {permInfo.label}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        Added by {collab.added_by_name}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 ml-4">
                  {isEditing ? (
                    <button
                      onClick={() => setEditingId(null)}
                      className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-400"
                    >
                      Cancel
                    </button>
                  ) : (
                    <button
                      onClick={() => setEditingId(collab.id)}
                      className="p-2 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-400"
                      title="Edit permission"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                  
                  <button
                    onClick={() => handleRemoveCollaborator(collab.id, collab.name)}
                    className="p-2 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400"
                    title="Remove collaborator"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Collaborator Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-md w-full mx-4 overflow-hidden">
            <div className="p-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
                Add Collaborator
              </h3>
              
              <form onSubmit={handleAddCollaborator} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="colleague@example.com"
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Permission Level <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={permission}
                    onChange={(e) => setPermission(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  >
                    <option value="view_only">View Only</option>
                    <option value="manage_registrations">Manage Registrations</option>
                    <option value="full_access">Full Access</option>
                  </select>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    {getPermissionInfo(permission).description}
                  </p>
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddModal(false);
                      setEmail('');
                      setPermission('view_only');
                    }}
                    disabled={adding}
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={adding}
                    className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors disabled:opacity-50"
                  >
                    {adding ? 'Adding...' : 'Add Collaborator'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Permission Legend */}
      <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
        <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
          Permission Levels Explained
        </h4>
        <div className="space-y-2">
          {['view_only', 'manage_registrations', 'full_access'].map((perm) => {
            const info = getPermissionInfo(perm);
            return (
              <div key={perm} className="flex items-start gap-2">
                <span className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${info.color}`}>
                  {info.icon}
                  {info.label}
                </span>
                <span className="text-xs text-gray-600 dark:text-gray-400">
                  {info.description}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CollaboratorManagement;
