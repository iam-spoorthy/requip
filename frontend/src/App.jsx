import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  RotateCcw, 
  Mail, 
  Phone, 
  Calendar, 
  MapPin, 
  FileText, 
  CreditCard, 
  X, 
  CheckCircle, 
  AlertCircle,
  Users,
  Eye,
  RefreshCw,
  Lock,
  LogOut,
  Key
} from 'lucide-react';

export default function App() {
  // Authentication State
  const [token, setToken] = useState(localStorage.getItem('adminToken') || '');
  const [adminUser, setAdminUser] = useState(
    localStorage.getItem('adminUser') ? JSON.parse(localStorage.getItem('adminUser')) : null
  );
  
  // Auth Form State
  const [authMode, setAuthMode] = useState('login'); // 'login' | 'register'
  const [authUsername, setAuthUsername] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  // State variables
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteFilter, setDeleteFilter] = useState(''); // '' (active only), 'only' (deleted only), 'true' (all)
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(6);
  const [pagination, setPagination] = useState({ totalCount: 0, totalPages: 0 });
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, deleted: 0 });

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleLogout = () => {
    setToken('');
    setAdminUser(null);
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
  };

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (!authUsername.trim() || !authPassword) {
      setAuthError('All fields are required');
      return;
    }
    setAuthError('');
    setAuthLoading(true);

    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: authUsername.toLowerCase(), password: authPassword })
      });
      const result = await response.json();

      if (response.ok && result.success) {
        setToken(result.token);
        setAdminUser(result.data);
        localStorage.setItem('adminToken', result.token);
        localStorage.setItem('adminUser', JSON.stringify(result.data));
        setAuthUsername('');
        setAuthPassword('');
        showToast(authMode === 'login' ? 'Welcome back!' : 'Admin registered successfully!');
      } else {
        setAuthError(result.message || 'Authentication failed');
      }
    } catch (err) {
      setAuthError('Failed to connect to authentication server');
    } finally {
      setAuthLoading(false);
    }
  };
  const [editingUser, setEditingUser] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    primaryMobile: '',
    secondaryMobile: '',
    Aadhaar: '',
    PAN: '',
    DateOfBirth: '',
    placeOfBirth: '',
    currentAddress: '',
    permanentAddress: '',
    status: 'active'
  });
  const [errors, setErrors] = useState({});

  // Toast Notifications
  const [toasts, setToasts] = useState([]);

  const authenticatedFetch = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        'Authorization': `Bearer ${token}`
      }
    });
    if (res.status === 401) {
      handleLogout();
      showToast('Session expired. Please sign in again.', 'error');
      throw new Error('Unauthorized');
    }
    return res;
  };

  // Fetch Users
  const fetchUsers = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: currentPage,
        limit,
        search,
        status: statusFilter,
        includeDeleted: deleteFilter || 'false'
      });

      const response = await authenticatedFetch(`/api/users?${queryParams}`);
      const result = await response.json();
      
      if (result.success) {
        setUsers(result.data);
        setPagination(result.pagination);
      } else {
        showToast(result.message || 'Failed to fetch users', 'error');
      }
    } catch (error) {
      if (error.message !== 'Unauthorized') {
        showToast('Error connecting to backend server', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // Fetch Stats for the dashboard header
  const fetchStats = async () => {
    if (!token) return;
    try {
      const [resAll, resActive, resDeleted] = await Promise.all([
        authenticatedFetch('/api/users?limit=1&includeDeleted=true'),
        authenticatedFetch('/api/users?limit=1'),
        authenticatedFetch('/api/users?limit=1&includeDeleted=only')
      ]);
      const [all, active, deleted] = await Promise.all([
        resAll.json(),
        resActive.json(),
        resDeleted.json()
      ]);
      
      setStats({
        total: all.pagination?.totalCount || 0,
        active: active.pagination?.totalCount || 0,
        deleted: deleted.pagination?.totalCount || 0
      });
    } catch (e) {
      console.error('Error fetching statistics', e);
    }
  };

  useEffect(() => {
    if (token) {
      fetchUsers();
      fetchStats();
    }
  }, [currentPage, search, statusFilter, deleteFilter, token]);

  // Toast Helper
  const showToast = (message, type = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Input Handlers
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear field-specific error as user types
    if (errors[name]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  // Validation
  const validateForm = () => {
    const tempErrors = {};
    const MOBILE_REGEX = /^[6-9]\d{9}$/;
    const AADHAAR_REGEX = /^\d{12}$/;
    const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

    if (!formData.name.trim()) tempErrors.name = 'Name is required';
    else if (formData.name.trim().length < 2) tempErrors.name = 'Name must be at least 2 characters';

    if (!formData.email.trim()) tempErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) tempErrors.email = 'Invalid email address';

    if (!formData.primaryMobile) tempErrors.primaryMobile = 'Primary mobile is required';
    else if (!MOBILE_REGEX.test(formData.primaryMobile)) {
      tempErrors.primaryMobile = 'Must be a 10-digit number starting with 6-9';
    }

    if (formData.secondaryMobile && !MOBILE_REGEX.test(formData.secondaryMobile)) {
      tempErrors.secondaryMobile = 'Must be a 10-digit number starting with 6-9';
    }

    if (!formData.Aadhaar) tempErrors.Aadhaar = 'Aadhaar is required';
    else if (!AADHAAR_REGEX.test(formData.Aadhaar)) {
      tempErrors.Aadhaar = 'Must be exactly 12 digits';
    }

    if (!formData.PAN) tempErrors.PAN = 'PAN card number is required';
    else if (!PAN_REGEX.test(formData.PAN.toUpperCase())) {
      tempErrors.PAN = 'Must match Indian PAN format (e.g. ABCDE1234F)';
    }

    if (!formData.DateOfBirth) tempErrors.DateOfBirth = 'Date of birth is required';
    else {
      const dob = new Date(formData.DateOfBirth);
      if (isNaN(dob.getTime())) tempErrors.DateOfBirth = 'Invalid date format';
      else if (dob >= new Date()) tempErrors.DateOfBirth = 'Date of birth must be in the past';
    }

    if (!formData.placeOfBirth.trim()) tempErrors.placeOfBirth = 'Place of birth is required';
    if (!formData.currentAddress.trim()) tempErrors.currentAddress = 'Current address is required';
    else if (formData.currentAddress.trim().length < 5) tempErrors.currentAddress = 'Must be at least 5 characters';

    if (!formData.permanentAddress.trim()) tempErrors.permanentAddress = 'Permanent address is required';
    else if (formData.permanentAddress.trim().length < 5) tempErrors.permanentAddress = 'Must be at least 5 characters';

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  // Submit Handler (Create/Update)
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) {
      showToast('Please correct validation errors', 'error');
      return;
    }

    const payload = {
      ...formData,
      PAN: formData.PAN.toUpperCase()
    };

    try {
      const url = editingUser ? `/api/users/${editingUser._id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';

      const response = await authenticatedFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (response.ok && result.success) {
        showToast(editingUser ? 'User updated successfully!' : 'User created successfully!');
        closeModal();
        fetchUsers();
        fetchStats();
      } else {
        // Backend validations / duplicate indices errors
        if (result.errors && Array.isArray(result.errors)) {
          const backendErrors = {};
          result.errors.forEach(err => {
            backendErrors[err.field] = err.message;
          });
          setErrors(backendErrors);
        }
        showToast(result.message || 'Action failed', 'error');
      }
    } catch (error) {
      showToast('Error connecting to server', 'error');
    }
  };

  // Open Modal for Create
  const openCreateModal = () => {
    setEditingUser(null);
    setFormData({
      name: '',
      email: '',
      primaryMobile: '',
      secondaryMobile: '',
      Aadhaar: '',
      PAN: '',
      DateOfBirth: '',
      placeOfBirth: '',
      currentAddress: '',
      permanentAddress: '',
      status: 'active'
    });
    setErrors({});
    setIsModalOpen(true);
  };

  // Open Modal for Edit
  const openEditModal = (user) => {
    setEditingUser(user);
    // Format date to YYYY-MM-DD for date input
    const dobString = user.DateOfBirth ? new Date(user.DateOfBirth).toISOString().split('T')[0] : '';
    
    setFormData({
      name: user.name,
      email: user.email,
      primaryMobile: user.primaryMobile,
      secondaryMobile: user.secondaryMobile || '',
      Aadhaar: user.Aadhaar,
      PAN: user.PAN,
      DateOfBirth: dobString,
      placeOfBirth: user.placeOfBirth,
      currentAddress: user.currentAddress,
      permanentAddress: user.permanentAddress,
      status: user.status
    });
    setErrors({});
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingUser(null);
  };

  // Soft Delete User
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to soft delete this user?')) return;
    try {
      const response = await authenticatedFetch(`/api/users/${id}`, { method: 'DELETE' });
      const result = await response.json();
      
      if (response.ok && result.success) {
        showToast('User soft-deleted successfully!');
        fetchUsers();
        fetchStats();
      } else {
        showToast(result.message || 'Delete operation failed', 'error');
      }
    } catch (e) {
      if (e.message !== 'Unauthorized') {
        showToast('Error communicating with backend', 'error');
      }
    }
  };

  // Restore User
  const handleRestore = async (id) => {
    try {
      const response = await authenticatedFetch(`/api/users/${id}/restore`, { method: 'POST' });
      const result = await response.json();

      if (response.ok && result.success) {
        showToast('User restored successfully!');
        fetchUsers();
        fetchStats();
      } else {
        showToast(result.message || 'Restore operation failed', 'error');
      }
    } catch (e) {
      if (e.message !== 'Unauthorized') {
        showToast('Error communicating with backend', 'error');
      }
    }
  };

  // Helper to copy addresses
  const copyCurrentToPermanent = () => {
    setFormData(prev => ({
      ...prev,
      permanentAddress: prev.currentAddress
    }));
    // Clear permanent address error if present
    if (errors.permanentAddress) {
      setErrors(prev => {
        const next = { ...prev };
        delete next.permanentAddress;
        return next;
      });
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="dashboard-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Toast Notifications */}
      <div className="toast-container" role="alert" aria-live="assertive">
        {toasts.map(toast => (
          <div key={toast.id} className={`toast toast-${toast.type} animate-slide-in`}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              {toast.type === 'success' ? (
                <CheckCircle size={20} style={{ color: 'var(--success)' }} />
              ) : (
                <AlertCircle size={20} style={{ color: 'var(--danger)' }} />
              )}
              <span className="toast-message">{toast.message}</span>
            </div>
            <button className="toast-close" onClick={() => removeToast(toast.id)}>
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      {!token ? (
        // Glassmorphic Login Screen
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, padding: '2rem' }}>
          <div className="glass-card animate-scale-up" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
              <div style={{ display: 'inline-flex', padding: '0.75rem', borderRadius: 'var(--radius-full)', background: 'linear-gradient(135deg, hsla(217, 91%, 60%, 0.1) 0%, hsla(262, 83%, 58%, 0.1) 100%)', border: '1px solid var(--border-glass-active)', marginBottom: '1rem', color: 'var(--primary)' }}>
                <Key size={32} />
              </div>
              <h1 style={{ fontSize: '2rem', background: 'linear-gradient(135deg, var(--text-primary) 30%, var(--primary) 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: '0.25rem' }}>ReQuip Space</h1>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Secure Admin Access Portal</p>
            </div>

            {/* Tab Switched Controls */}
            <div style={{ display: 'flex', borderBottom: '1px solid var(--border-glass)', marginBottom: '1.5rem' }}>
              <button 
                type="button" 
                style={{ flex: 1, padding: '0.75rem', background: 'transparent', border: 'none', borderBottom: authMode === 'login' ? '2px solid var(--primary)' : 'none', color: authMode === 'login' ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: '600', cursor: 'pointer' }}
                onClick={() => { setAuthMode('login'); setAuthError(''); }}
              >
                Sign In
              </button>
              <button 
                type="button" 
                style={{ flex: 1, padding: '0.75rem', background: 'transparent', border: 'none', borderBottom: authMode === 'register' ? '2px solid var(--primary)' : 'none', color: authMode === 'register' ? 'var(--text-primary)' : 'var(--text-muted)', fontWeight: '600', cursor: 'pointer' }}
                onClick={() => { setAuthMode('register'); setAuthError(''); }}
              >
                Create Account
              </button>
            </div>

            {authError && (
              <div className="animate-fade-in" style={{ padding: '0.75rem 1rem', background: 'var(--danger-glow)', border: '1px solid hsla(350, 89%, 60%, 0.2)', borderRadius: 'var(--radius-md)', color: 'var(--danger)', fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem' }}>
                <AlertCircle size={16} />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleAuthSubmit}>
              <div className="form-group">
                <label htmlFor="authUsername">Username</label>
                <input 
                  type="text" 
                  id="authUsername" 
                  value={authUsername} 
                  onChange={(e) => setAuthUsername(e.target.value)} 
                  placeholder="admin_user"
                  required
                  autoFocus
                />
              </div>

              <div className="form-group" style={{ marginBottom: '2rem' }}>
                <label htmlFor="authPassword">Password</label>
                <input 
                  type="password" 
                  id="authPassword" 
                  value={authPassword} 
                  onChange={(e) => setAuthPassword(e.target.value)} 
                  placeholder="••••••••"
                  required
                />
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={authLoading}>
                {authLoading ? (
                  <RefreshCw className="animate-fade-in" size={20} style={{ animation: 'spin 1.5s linear infinite' }} />
                ) : (
                  <>
                    <Lock size={18} />
                    <span>{authMode === 'login' ? 'Authorize Access' : 'Create Admin Account'}</span>
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      ) : (
        // Main Dashboard View (Protected)
        <div className="dashboard animate-fade-in" style={{ flex: 1 }}>
          {/* Dashboard Top Header */}
          <header className="dash-header">
            <div className="dash-title">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <h1>ReQuip Space</h1>
                <span style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--border-glass)', padding: '2px 8px', borderRadius: 'var(--radius-full)', color: 'var(--text-secondary)' }}>
                  Admin: {adminUser?.username}
                </span>
              </div>
              <p>Secure Enterprise User Database Portal</p>
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {/* Quick Stats Panel */}
              <div className="glass-card" style={{ display: 'flex', padding: '0.5rem 1.25rem', gap: '1.5rem', borderRadius: 'var(--radius-md)' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Total</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--primary)' }}>{stats.total}</div>
                </div>
                <div style={{ textAlign: 'center', borderLeft: '1px solid var(--border-glass)', paddingLeft: '1.5rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Active</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--success)' }}>{stats.active}</div>
                </div>
                <div style={{ textAlign: 'center', borderLeft: '1px solid var(--border-glass)', paddingLeft: '1.5rem' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Deleted</div>
                  <div style={{ fontSize: '1.2rem', fontWeight: '700', color: 'var(--danger)' }}>{stats.deleted}</div>
                </div>
              </div>

              <button className="btn btn-primary" onClick={openCreateModal}>
                <Plus size={20} />
                <span>Add User</span>
              </button>

              <button className="btn btn-secondary" onClick={handleLogout} title="Log Out" style={{ minWidth: 'auto', padding: '0.75rem' }}>
                <LogOut size={20} />
              </button>
            </div>
          </header>

      {/* Search & Filter Controls */}
      <section className="glass-card" style={{ padding: '1.25rem', borderRadius: 'var(--radius-md)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        <div className="controls-row">
          <div className="search-container">
            <Search className="search-icon" size={20} />
            <input 
              type="search" 
              placeholder="Search by name, email, or mobile..." 
              className="search-input"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1); // reset to page 1 on filter
              }}
            />
          </div>
          
          <div className="filter-group">
            <div className="form-group" style={{ margin: 0, minWidth: '150px' }}>
              <label htmlFor="status-filter" className="visually-hidden">Filter Status</label>
              <select 
                id="status-filter"
                className="filter-select"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            <div className="form-group" style={{ margin: 0, minWidth: '180px' }}>
              <label htmlFor="delete-filter" className="visually-hidden">Filter Database Records</label>
              <select 
                id="delete-filter"
                className="filter-select"
                value={deleteFilter}
                onChange={(e) => {
                  setDeleteFilter(e.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="">Active Records Only</option>
                <option value="only">Soft-Deleted Records</option>
                <option value="true">All Records (incl. Deleted)</option>
              </select>
            </div>

            <button 
              className="btn btn-secondary" 
              style={{ minHeight: '48px', padding: '0.75rem 1rem' }}
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setDeleteFilter('');
                setCurrentPage(1);
                showToast('Filters cleared successfully!');
              }}
              title="Reset All Filters"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </div>
      </section>

      {/* Main Grid View */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '4rem' }}>
          <RefreshCw className="animate-fade-in" size={48} style={{ color: 'var(--primary)', animation: 'spin 1.5s linear infinite' }} />
          <style>{`@keyframes spin { 100% { transform:rotate(360deg); } }`}</style>
        </div>
      ) : users.length === 0 ? (
        <div className="glass-card empty-state animate-fade-in">
          <Users size={64} />
          <h3>No records found</h3>
          <p>Try clearing your filters or add a new user to start populating the portal database.</p>
        </div>
      ) : (
        <section className="user-grid">
          {users.map(user => (
            <article key={user._id} className={`glass-card user-card animate-fade-in ${user.isDeleted ? 'deleted' : ''}`}>
              <div>
                <div className="user-card-header">
                  <div className="user-avatar">
                    {user.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    {user.isDeleted ? (
                      <span className="user-status" style={{ backgroundColor: 'var(--danger-glow)', color: 'var(--danger)' }}>
                        Deleted
                      </span>
                    ) : (
                      <span className={`user-status status-${user.status}`}>
                        {user.status}
                      </span>
                    )}
                  </div>
                </div>

                <div className="user-card-body" style={{ marginTop: '1.25rem' }}>
                  <h2 className="user-name">{user.name}</h2>
                  
                  <div className="user-detail" style={{ marginTop: '0.5rem' }}>
                    <Mail size={16} />
                    <span>{user.email}</span>
                  </div>

                  <div className="user-detail">
                    <Phone size={16} />
                    <span>{user.primaryMobile} {user.secondaryMobile && `/ ${user.secondaryMobile}`}</span>
                  </div>

                  <div className="user-detail">
                    <Calendar size={16} />
                    <span>{formatDate(user.DateOfBirth)} ({user.placeOfBirth})</span>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-glass)', padding: '0.75rem 0', margin: '0.5rem 0 0 0', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div className="user-detail">
                      <FileText size={16} />
                      <span>PAN: <strong style={{ color: 'var(--text-primary)' }}>{user.PAN}</strong></span>
                    </div>
                    <div className="user-detail">
                      <CreditCard size={16} />
                      <span>Aadhaar: <strong style={{ color: 'var(--text-primary)' }}>{user.Aadhaar.replace(/(\d{4})/g, '$1 ').trim()}</strong></span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', fontSize: '0.8rem', color: 'var(--text-secondary)', background: 'rgba(0, 0, 0, 0.2)', padding: '0.5rem 0.75rem', borderRadius: 'var(--radius-sm)' }}>
                    <div>
                      <MapPin size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle', color: 'var(--primary)' }} />
                      <strong>Current:</strong> {user.currentAddress}
                    </div>
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.05)', marginTop: '0.25rem', paddingTop: '0.25rem' }}>
                      <MapPin size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'middle', color: 'var(--secondary)' }} />
                      <strong>Permanent:</strong> {user.permanentAddress}
                    </div>
                  </div>
                </div>
              </div>

              <div className="user-card-actions">
                {user.isDeleted ? (
                  <button 
                    className="btn btn-success card-btn"
                    onClick={() => handleRestore(user._id)}
                  >
                    <RotateCcw size={16} />
                    <span>Restore</span>
                  </button>
                ) : (
                  <>
                    <button 
                      className="btn btn-secondary card-btn"
                      onClick={() => openEditModal(user)}
                    >
                      <Edit2 size={16} />
                      <span>Edit</span>
                    </button>
                    <button 
                      className="btn btn-danger card-btn"
                      onClick={() => handleDelete(user._id)}
                    >
                      <Trash2 size={16} />
                      <span>Delete</span>
                    </button>
                  </>
                )}
              </div>
            </article>
          ))}
        </section>
      )}

      {/* Pagination Controls */}
      {!loading && users.length > 0 && (
        <nav className="pagination-container" aria-label="Table Navigation">
          <div className="pagination-info">
            Showing Page <strong>{pagination.currentPage}</strong> of <strong>{pagination.totalPages}</strong> ({pagination.totalCount} total entries)
          </div>
          <div className="pagination-buttons">
            <button 
              className="page-btn"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              aria-label="Go to previous page"
            >
              &lt;
            </button>
            
            {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(page => (
              <button 
                key={page}
                className={`page-btn ${currentPage === page ? 'active' : ''}`}
                onClick={() => setCurrentPage(page)}
                aria-label={`Go to page ${page}`}
              >
                {page}
              </button>
            ))}

            <button 
              className="page-btn"
              disabled={currentPage === pagination.totalPages}
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, pagination.totalPages))}
              aria-label="Go to next page"
            >
              &gt;
            </button>
          </div>
        </nav>
      )}

      {/* Modal overlays for Create & Update */}
      {isModalOpen && (
        <div className="modal-overlay" onClick={closeModal} role="dialog" aria-modal="true" aria-labelledby="modal-title">
          <div className="modal-content animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 id="modal-title" style={{ fontSize: '1.5rem' }}>{editingUser ? 'Edit User Profile' : 'Register New User'}</h2>
              <button className="btn" style={{ minHeight: 'auto', padding: '0.25rem', border: 'none' }} onClick={closeModal}>
                <X size={24} style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Full Name *</label>
                  <input 
                    type="text" 
                    id="name" 
                    name="name" 
                    value={formData.name} 
                    onChange={handleInputChange} 
                    required 
                    autoComplete="name"
                  />
                  {errors.name && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.name}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="email">Email Address *</label>
                  <input 
                    type="email" 
                    id="email" 
                    name="email" 
                    value={formData.email} 
                    onChange={handleInputChange} 
                    required 
                    autoComplete="email"
                  />
                  {errors.email && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.email}</span>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="primaryMobile">Primary Mobile Number *</label>
                  <input 
                    type="tel" 
                    id="primaryMobile" 
                    name="primaryMobile" 
                    placeholder="9XXXXXXXXX"
                    value={formData.primaryMobile} 
                    onChange={handleInputChange} 
                    required
                  />
                  {errors.primaryMobile && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.primaryMobile}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="secondaryMobile">Secondary Mobile Number (Optional)</label>
                  <input 
                    type="tel" 
                    id="secondaryMobile" 
                    name="secondaryMobile" 
                    placeholder="9XXXXXXXXX"
                    value={formData.secondaryMobile} 
                    onChange={handleInputChange}
                  />
                  {errors.secondaryMobile && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.secondaryMobile}</span>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="Aadhaar">Aadhaar Card Number *</label>
                  <input 
                    type="text" 
                    id="Aadhaar" 
                    name="Aadhaar" 
                    placeholder="12-digit Aadhaar"
                    maxLength={12}
                    value={formData.Aadhaar} 
                    onChange={handleInputChange} 
                    required
                  />
                  {errors.Aadhaar && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.Aadhaar}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="PAN">PAN Card Number *</label>
                  <input 
                    type="text" 
                    id="PAN" 
                    name="PAN" 
                    placeholder="ABCDE1234F"
                    maxLength={10}
                    value={formData.PAN} 
                    onChange={handleInputChange} 
                    required
                    style={{ textTransform: 'uppercase' }}
                  />
                  {errors.PAN && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.PAN}</span>}
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="DateOfBirth">Date of Birth *</label>
                  <input 
                    type="date" 
                    id="DateOfBirth" 
                    name="DateOfBirth" 
                    value={formData.DateOfBirth} 
                    onChange={handleInputChange} 
                    required
                  />
                  {errors.DateOfBirth && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.DateOfBirth}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="placeOfBirth">Place of Birth *</label>
                  <input 
                    type="text" 
                    id="placeOfBirth" 
                    name="placeOfBirth" 
                    value={formData.placeOfBirth} 
                    onChange={handleInputChange} 
                    required
                  />
                  {errors.placeOfBirth && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.placeOfBirth}</span>}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="currentAddress">Current Address *</label>
                <textarea 
                  id="currentAddress" 
                  name="currentAddress" 
                  rows={2}
                  value={formData.currentAddress} 
                  onChange={handleInputChange} 
                  required
                  autoComplete="street-address"
                />
                {errors.currentAddress && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.currentAddress}</span>}
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="permanentAddress">Permanent Address *</label>
                  <button 
                    type="button" 
                    className="btn" 
                    style={{ minHeight: 'auto', padding: '2px 8px', fontSize: '0.75rem', background: 'rgba(255,255,255,0.05)', color: 'var(--primary)', border: '1px solid var(--border-glass)' }}
                    onClick={copyCurrentToPermanent}
                  >
                    Same as Current Address
                  </button>
                </div>
                <textarea 
                  id="permanentAddress" 
                  name="permanentAddress" 
                  rows={2}
                  value={formData.permanentAddress} 
                  onChange={handleInputChange} 
                  required
                />
                {errors.permanentAddress && <span style={{ color: 'var(--danger)', fontSize: '0.8rem' }}>{errors.permanentAddress}</span>}
              </div>

              <div className="form-group" style={{ width: '50%' }}>
                <label htmlFor="status">User Account Status</label>
                <select 
                  id="status" 
                  name="status" 
                  value={formData.status} 
                  onChange={handleInputChange}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '2rem' }}>
                <button type="button" className="btn btn-secondary" onClick={closeModal}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  {editingUser ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
        </div>
      )}
    </div>
  );
}
