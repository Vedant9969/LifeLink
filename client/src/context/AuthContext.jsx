
import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('lifelink_token'));
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Initialize and verify existing token on app start
  useEffect(() => {
    const verifyToken = async () => {
      const savedToken = localStorage.getItem('lifelink_token');

      if (!savedToken) {
        setLoading(false);
        return;
      }

      try {
        const res = await api.get('/auth/me');

        if (res.success && res.data?.user) {
          setUser(res.data.user);
        } else {
          logout();
        }
      } catch (err) {
        console.warn('Session verification failed, logging out:', err.message);
        logout();
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, []);

  const login = async (email, password) => {
    setAuthError(null);

    try {
      const res = await api.post('/auth/login', { email, password });

      if (res.success && res.data) {
        const { user: loggedInUser, token: receivedToken } = res.data;

        localStorage.setItem('lifelink_token', receivedToken);
        setToken(receivedToken);
        setUser(loggedInUser);

        return { success: true, user: loggedInUser };
      }

      throw new Error(res.message || 'Login failed');
    } catch (err) {
      const message = err.message || 'Login failed. Please verify credentials.';
      setAuthError(message);
      return { success: false, error: message };
    }
  };

  // Registration supports the Admin provisioning key through a secure header
  const register = async (userData, adminKey = '') => {
    setAuthError(null);

    try {
      const config = adminKey
        ? { headers: { 'x-admin-key': adminKey } }
        : {};

      const res = await api.post('/auth/register', userData, config);

      if (res.success && res.data) {
        const { user: registeredUser, token: receivedToken } = res.data;

        localStorage.setItem('lifelink_token', receivedToken);
        setToken(receivedToken);
        setUser(registeredUser);

        return { success: true, user: registeredUser };
      }

      throw new Error(res.message || 'Registration failed');
    } catch (err) {
      const message = err.message || 'Registration failed. Please check your information.';
      setAuthError(message);
      return { success: false, error: message };
    }
  };

  const updateProfile = async (profileData) => {
    try {
      const res = await api.put('/auth/profile', profileData);

      if (res.success && res.data?.user) {
        setUser(res.data.user);
        return { success: true, user: res.data.user };
      }

      throw new Error(res.message || 'Failed to update profile');
    } catch (err) {
      return { success: false, error: err.message || 'Failed to update profile' };
    }
  };

  const logout = () => {
    localStorage.removeItem('lifelink_token');
    setToken(null);
    setUser(null);
    setAuthError(null);
  };

  const value = {
    user,
    token,
    loading,
    authError,
    isAuthenticated: !!user,
    login,
    register,
    updateProfile,
    logout,
    hasRole: (...roles) => user && roles.includes(user.role)
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
