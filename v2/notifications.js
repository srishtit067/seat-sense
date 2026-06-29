/**
 * SeatSense Notification Manager
 * Handles browser push notifications, in-app toasts, and venue watching.
 */

class NotificationManager {
  constructor() {
    this.watchedVenues = JSON.parse(localStorage.getItem('ss_watched') || '[]');
    this.history = JSON.parse(localStorage.getItem('ss_notif_history') || '[]');
    this.permission = Notification.permission || 'default';
    this.toastQueue = [];
    this.isProcessingToast = false;
    this.maxHistory = 50;
  }

  /**
   * Request browser notification permission.
   */
  async requestPermission() {
    if (!('Notification' in window)) {
      console.warn('Browser does not support notifications.');
      return false;
    }

    if (this.permission === 'granted') return true;

    const result = await Notification.requestPermission();
    this.permission = result;
    return result === 'granted';
  }

  /**
   * Toggle watching a venue for seat availability.
   */
  toggleWatch(venueId) {
    const idx = this.watchedVenues.indexOf(venueId);
    if (idx > -1) {
      this.watchedVenues.splice(idx, 1);
      this.showToast(`Stopped watching venue`, 'info');
    } else {
      this.watchedVenues.push(venueId);
      this.requestPermission();
      this.showToast(`Watching for free seats!`, 'success');
    }
    localStorage.setItem('ss_watched', JSON.stringify(this.watchedVenues));
    return this.isWatching(venueId);
  }

  /**
   * Check if a venue is being watched.
   */
  isWatching(venueId) {
    return this.watchedVenues.includes(venueId);
  }

  /**
   * Check seat changes and notify if a watched venue has free seats.
   * Called on every simulation step.
   */
  checkAndNotify(changes) {
    const notifiedVenues = new Set();

    changes.forEach(change => {
      const { venueId, seat } = change;
      
      if (!this.isWatching(venueId)) return;
      if (notifiedVenues.has(venueId)) return;
      
      // Notify when a seat becomes vacant
      if (seat.state === 'vacant') {
        notifiedVenues.add(venueId);
        const venue = VENUES.find(v => v.id === venueId);
        if (!venue) return;

        const stats = dataStore.getVenueStats(venueId);
        
        // Only notify if venue dropped below 50% (meaningful availability)
        if (stats.occupancyPct < 50) {
          const message = `${venue.name}: ${stats.vacant} seats now available! (${stats.occupancyPct}% full)`;
          this.sendNotification(venue.name, message, venueId);
        }
      }
    });
  }

  /**
   * Send both browser push and in-app toast notification.
   */
  sendNotification(title, message, venueId) {
    // Avoid spam: don't notify same venue within 30 seconds
    const lastNotif = this.history.find(h => h.venueId === venueId);
    if (lastNotif && (Date.now() - lastNotif.timestamp) < 30000) return;

    // Browser push notification
    if (this.permission === 'granted') {
      try {
        const notif = new Notification('🪑 SeatSense Alert', {
          body: message,
          icon: 'icons/icon-192.png',
          badge: 'icons/icon-192.png',
          tag: `seat-${venueId}`,
          renotify: true,
          vibrate: [200, 100, 200]
        });

        notif.onclick = () => {
          window.focus();
          if (window.app) app.switchVenue(venueId);
          notif.close();
        };
      } catch (e) {
        // Service worker might not be available
        console.warn('Push notification failed:', e);
      }
    }

    // In-app toast
    this.showToast(message, 'alert');

    // Save to history
    this.addToHistory({
      id: Date.now(),
      title,
      message,
      venueId,
      timestamp: Date.now(),
      read: false
    });
  }

  /**
   * Add notification to history and persist.
   */
  addToHistory(notif) {
    this.history.unshift(notif);
    if (this.history.length > this.maxHistory) {
      this.history = this.history.slice(0, this.maxHistory);
    }
    localStorage.setItem('ss_notif_history', JSON.stringify(this.history));
    this.updateBadge();
  }

  /**
   * Get unread notification count.
   */
  getUnreadCount() {
    return this.history.filter(n => !n.read).length;
  }

  /**
   * Mark all notifications as read.
   */
  markAllRead() {
    this.history.forEach(n => n.read = true);
    localStorage.setItem('ss_notif_history', JSON.stringify(this.history));
    this.updateBadge();
  }

  /**
   * Clear all notification history.
   */
  clearHistory() {
    this.history = [];
    localStorage.setItem('ss_notif_history', JSON.stringify(this.history));
    this.updateBadge();
  }

  /**
   * Update the notification badge count in the UI.
   */
  updateBadge() {
    const badge = document.getElementById('notifBadge');
    if (!badge) return;
    
    const count = this.getUnreadCount();
    badge.textContent = count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  }

  /**
   * Show an in-app toast notification.
   */
  showToast(message, type = 'info') {
    this.toastQueue.push({ message, type });
    if (!this.isProcessingToast) {
      this.processToastQueue();
    }
  }

  processToastQueue() {
    if (this.toastQueue.length === 0) {
      this.isProcessingToast = false;
      return;
    }

    this.isProcessingToast = true;
    const { message, type } = this.toastQueue.shift();

    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icons = {
      success: 'fa-circle-check',
      alert: 'fa-bell',
      info: 'fa-circle-info',
      error: 'fa-circle-exclamation'
    };

    toast.innerHTML = `
      <i class="fa-solid ${icons[type] || icons.info}"></i>
      <span>${message}</span>
      <button class="toast-close" onclick="this.parentElement.remove()">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;

    container.appendChild(toast);

    // Trigger animation
    requestAnimationFrame(() => {
      toast.classList.add('toast-show');
    });

    // Auto-remove after 5 seconds
    setTimeout(() => {
      toast.classList.remove('toast-show');
      toast.classList.add('toast-hide');
      setTimeout(() => {
        toast.remove();
        this.processToastQueue();
      }, 300);
    }, 5000);
  }

  /**
   * Render the notification history panel content.
   */
  renderHistoryPanel() {
    const list = document.getElementById('notifHistoryList');
    if (!list) return;

    if (this.history.length === 0) {
      list.innerHTML = `
        <div class="notif-empty">
          <i class="fa-solid fa-bell-slash"></i>
          <p>No notifications yet</p>
          <span>Watch a venue to get alerts when seats become available</span>
        </div>
      `;
      return;
    }

    list.innerHTML = this.history.slice(0, 20).map(n => {
      const timeAgo = this.getTimeAgo(n.timestamp);
      return `
        <div class="notif-item ${n.read ? '' : 'unread'}" data-venue="${n.venueId}">
          <div class="notif-icon">
            <i class="fa-solid fa-bell"></i>
          </div>
          <div class="notif-content">
            <div class="notif-title">${n.title}</div>
            <div class="notif-message">${n.message}</div>
            <div class="notif-time">${timeAgo}</div>
          </div>
        </div>
      `;
    }).join('');

    // Click to navigate to venue
    list.querySelectorAll('.notif-item').forEach(el => {
      el.addEventListener('click', () => {
        const venueId = el.dataset.venue;
        if (window.app) app.switchVenue(venueId);
        // Close panel
        document.getElementById('notifPanel').classList.add('hidden');
      });
    });
  }

  getTimeAgo(timestamp) {
    const diff = Date.now() - timestamp;
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  }
}

// Global instance
const notifManager = new NotificationManager();
window.notifManager = notifManager;
