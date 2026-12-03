import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from './AuthContext';
import api from '../services/api';
import { initSocket, disconnectSocket, getSocket } from '../services/socket';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user, token, isAuthenticated } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const [socketId, setSocketId] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [toasts, setToasts] = useState([]);
  const activeSocketRef = useRef(null);

  // Helper to trigger floating toast alerts
  const triggerToast = useCallback((toastData) => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
    const newToast = {
      id,
      title: toastData.title || 'Alert',
      message: toastData.message || '',
      severity: toastData.severity || 'info', // 'info' | 'success' | 'warning' | 'critical'
      timestamp: new Date(),
    };

    setToasts((prev) => [newToast, ...prev.slice(0, 4)]); // Keep at most 5 floating toasts

    // Auto dismiss after 6 seconds
    setTimeout(() => {
      dismissToast(id);
    }, 6000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Fetch notifications from REST API
  const fetchNotifications = useCallback(async (params = {}) => {
    if (!isAuthenticated) return;
    setLoadingNotifications(true);
    try {
      const res = await api.get('/notifications', { params });
      if (res.success && res.data) {
        setNotifications(res.data.notifications || []);
        if (res.data.meta?.unreadCount !== undefined) {
          setUnreadCount(res.data.meta.unreadCount);
        }
      }
    } catch (err) {
      console.warn('Failed to load notifications:', err.message || err);
    } finally {
      setLoadingNotifications(false);
    }
  }, [isAuthenticated]);

  // Fetch unread count
  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/notifications/unread-count');
      if (res.success && res.data) {
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (err) {
      console.warn('Failed to fetch unread count:', err.message || err);
    }
  }, [isAuthenticated]);

  // Mark single notification read
  const markAsRead = useCallback(async (id) => {
    try {
      const res = await api.patch(`/notifications/${id}/read`);
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) => (n._id === id ? { ...n, isRead: true, readAt: new Date().toISOString() } : n))
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      }
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  }, []);

  // Mark all notifications read
  const markAllAsRead = useCallback(async () => {
    try {
      const res = await api.post('/notifications/read-all');
      if (res.success) {
        setNotifications((prev) =>
          prev.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() }))
        );
        setUnreadCount(0);
      }
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
    }
  }, []);

  // Delete notification
  const deleteNotification = useCallback(async (id) => {
    try {
      const res = await api.delete(`/notifications/${id}`);
      if (res.success) {
        setNotifications((prev) => {
          const target = prev.find((n) => n._id === id);
          if (target && !target.isRead) {
            setUnreadCount((c) => Math.max(0, c - 1));
          }
          return prev.filter((n) => n._id !== id);
        });
      }
    } catch (err) {
      console.error('Failed to delete notification:', err);
    }
  }, []);

  // Initialize socket lifecycle
  useEffect(() => {
    const socket = initSocket(token);
    activeSocketRef.current = socket;

    const onConnect = () => {
      setIsConnected(true);
      setSocketId(socket.id);
    };

    const onDisconnect = () => {
      setIsConnected(false);
      setSocketId(null);
    };

    // Live Notification Listener
    const onNotificationReceived = (notif) => {
      setNotifications((prev) => [notif, ...prev]);
      setUnreadCount((c) => c + 1);

      triggerToast({
        title: notif.title || 'New Notification',
        message: notif.message,
        severity: notif.severity || 'info',
      });
    };

    // Real-Time Domain Broadcast Listeners
    const onEmergencyReported = (data) => {
      // Show toast if high severity
      if (data.severity === 'critical' || data.severity === 'high') {
        triggerToast({
          title: `🚨 Critical ${data.emergencyType?.toUpperCase() || 'EMERGENCY'}`,
          message: `${data.title || 'New incident reported'} at ${data.address || 'Field'}`,
          severity: 'critical',
        });
      }
    };

    const onEmergencyStatusUpdated = (data) => {
      triggerToast({
        title: 'Emergency Status Updated',
        message: `Incident status transitioned to: ${data.status?.toUpperCase()}`,
        severity: data.status === 'resolved' ? 'success' : 'info',
      });
    };

    const onReliefRequestCreated = (data) => {
      if (data.priority === 'P1_URGENT') {
        triggerToast({
          title: '🚨 Urgent Relief Request',
          message: `Request: "${data.title}" requires allocation`,
          severity: 'critical',
        });
      }
    };

    const onVolunteerAssigned = (data) => {
      triggerToast({
        title: 'Mission Assigned',
        message: `Relief Mission "${data.title || 'Disaster Relief'}" assigned to field responder`,
        severity: 'info',
      });
    };

    const onResourceStockUpdated = (data) => {
      if (data.availableQuantity !== undefined && data.minimumStockLevel !== undefined) {
        if (data.availableQuantity <= data.minimumStockLevel) {
          triggerToast({
            title: '⚠️ Low Stock Warning',
            message: `Resource inventory depleted to ${data.availableQuantity} units (threshold: ${data.minimumStockLevel})`,
            severity: 'warning',
          });
        }
      }
    };

    const onReliefCenterCapacityUpdated = (data) => {
      if (data.status === 'full' || data.availableCapacity === 0) {
        triggerToast({
          title: '⚠️ Shelter Full Capacity',
          message: `Relief Center has reached maximum occupancy (${data.currentOccupancy}/${data.capacity})`,
          severity: 'warning',
        });
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('notification_received', onNotificationReceived);
    socket.on('emergency_reported', onEmergencyReported);
    socket.on('emergency_status_updated', onEmergencyStatusUpdated);
    socket.on('relief_request_created', onReliefRequestCreated);
    socket.on('volunteer_assigned', onVolunteerAssigned);
    socket.on('resource_stock_updated', onResourceStockUpdated);
    socket.on('relief_center_capacity_updated', onReliefCenterCapacityUpdated);

    if (socket.connected) {
      setIsConnected(true);
      setSocketId(socket.id);
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('notification_received', onNotificationReceived);
      socket.off('emergency_reported', onEmergencyReported);
      socket.off('emergency_status_updated', onEmergencyStatusUpdated);
      socket.off('relief_request_created', onReliefRequestCreated);
      socket.off('volunteer_assigned', onVolunteerAssigned);
      socket.off('resource_stock_updated', onResourceStockUpdated);
      socket.off('relief_center_capacity_updated', onReliefCenterCapacityUpdated);
    };
  }, [token, triggerToast]);

  // Fetch initial notifications when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchNotifications();
      fetchUnreadCount();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated, fetchNotifications, fetchUnreadCount]);

  const value = {
    socket: activeSocketRef.current,
    isConnected,
    socketId,
    notifications,
    unreadCount,
    loadingNotifications,
    toasts,
    triggerToast,
    dismissToast,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  };

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export default SocketContext;
