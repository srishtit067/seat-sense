/**
 * SeatSense Application Controller
 * Handles UI interactions, venue switching, and real-time updates.
 */

class AppController {
  constructor() {
    this.currentVenue = VENUES[0];
    this.currentZone = VENUES[0].zones[0];
    this.adminMode = false;
    this.user = null;
    this.updateInterval = null;
    
    this.init();
  }

  async init() {
    // Try connecting to Firestore
    await dataStore.connectFirestore();

    // Listen for data changes from Firestore or simulator
    dataStore.onChange((venueId, zoneId) => {
      if (this.currentVenue.id === venueId && this.currentZone.id === zoneId) {
        this.renderStats();
        this.renderSeatGrid();
      }
      this.renderNearbyVenues();
    });

    // Check Firebase Auth state
    const auth = getAuth();
    if (auth) {
      auth.onAuthStateChanged(user => {
        this.user = user;
        if (!user && this.adminMode) {
          this.toggleAdminMode(); // Turn off if logged out
        }
      });
    }
    this.renderVenueNav();
    this.renderNearbyVenues();
    this.switchVenue(VENUES[0].id);
    
    charts.initTrendChart();
    charts.renderHeatmap();

    this.setupEventListeners();
    this.startClock();
    this.startSimulation();
    
    console.log("SeatSense Initialized");
  }

  setupEventListeners() {
    // Sidebar toggle for mobile
    const hamburger = document.getElementById('hamburger');
    const sidebar = document.getElementById('sidebar');
    hamburger.addEventListener('click', () => sidebar.classList.toggle('open'));

    // Admin mode toggle
    document.getElementById('btnToggleAdmin').addEventListener('click', () => this.toggleAdminMode());
    document.getElementById('adminBannerClose').addEventListener('click', () => this.toggleAdminMode());

    // Refresh button
    document.getElementById('btnRefresh').addEventListener('click', () => {
      const icon = document.querySelector('#btnRefresh i');
      icon.classList.add('fa-spin');
      setTimeout(() => {
        icon.classList.remove('fa-spin');
        this.renderStats();
        this.renderSeatGrid();
      }, 800);
    });

    // Find seat button
    document.getElementById('btnFindSeat').addEventListener('click', () => this.findNearestSeat());
    document.getElementById('modalClose').addEventListener('click', () => document.getElementById('findSeatModal').classList.add('hidden'));
    document.getElementById('modalGoBtn').addEventListener('click', () => document.getElementById('findSeatModal').classList.add('hidden'));

    // Tooltip behavior: follows mouse movement when active
    const tooltip = document.getElementById('seatTooltip');
    document.addEventListener('mousemove', (e) => {
      if (tooltip.style.opacity === '1') {
        tooltip.style.left = (e.clientX + 15) + 'px';
        tooltip.style.top = (e.clientY + 15) + 'px';
      }
    });

    // Hide tooltip if mouse leaves the window entirely
    document.addEventListener('mouseleave', () => this.hideTooltip());

    // Alert close
    document.getElementById('alertClose').addEventListener('click', () => {
       document.getElementById('alertBanner').classList.add('hidden');
    });

    // Login Modal
    document.getElementById('loginModalClose').addEventListener('click', () => document.getElementById('loginModal').classList.add('hidden'));
    document.getElementById('btnLoginSubmit').addEventListener('click', () => this.handleLogin());

    // Notifications Panel
    document.getElementById('btnNotifications').addEventListener('click', () => {
      document.getElementById('notifPanel').classList.remove('hidden');
      notifManager.renderHistoryPanel();
    });
    document.getElementById('btnNotifClose').addEventListener('click', () => document.getElementById('notifPanel').classList.add('hidden'));
    document.getElementById('btnNotifRead').addEventListener('click', () => {
      notifManager.markAllRead();
      notifManager.renderHistoryPanel();
    });
    document.getElementById('btnNotifClear').addEventListener('click', () => {
      notifManager.clearHistory();
      notifManager.renderHistoryPanel();
    });
    
    // Initial UI state
    notifManager.updateBadge();
  }

  /**
   * Renders the venue list in the sidebar.
   * Highlights the currently active venue.
   */
  renderVenueNav() {
    const nav = document.getElementById('venueNav');
    nav.innerHTML = VENUES.map(v => `
      <div class="venue-item ${v.id === this.currentVenue.id ? 'active' : ''}" data-id="${v.id}">
        <i class="fa-solid ${v.icon}"></i>
        <span>${v.name}</span>
      </div>
    `).join('');

    nav.querySelectorAll('.venue-item').forEach(el => {
      el.addEventListener('click', () => this.switchVenue(el.dataset.id));
    });
  }

  switchVenue(id) {
    const venue = VENUES.find(v => v.id === id);
    if (!venue) return;

    this.currentVenue = venue;
    this.currentZone = venue.zones[0];

    // Update UI
    document.querySelectorAll('.venue-item').forEach(el => {
      el.classList.toggle('active', el.dataset.id === id);
    });

    document.getElementById('headerVenueName').textContent = venue.name;
    document.getElementById('headerVenueDesc').textContent = venue.description;

    this.renderZoneTabs();
    this.renderStats();
    this.renderSeatGrid();
    this.renderNearbyVenues();
    
    // Update charts
    charts.updateTrendData(venue.baseOccupancy);
    charts.renderHeatmap();
    
    // Auto-close sidebar on mobile
    document.getElementById('sidebar').classList.remove('open');
  }

  renderZoneTabs() {
    const tabs = document.getElementById('zoneTabs');
    tabs.innerHTML = this.currentVenue.zones.map(z => `
      <div class="zone-tab ${z.id === this.currentZone.id ? 'active' : ''}" data-id="${z.id}">
        ${z.name}
      </div>
    `).join('');

    tabs.querySelectorAll('.zone-tab').forEach(el => {
      el.addEventListener('click', () => {
        this.currentZone = this.currentVenue.zones.find(z => z.id === el.dataset.id);
        this.renderZoneTabs();
        this.renderSeatGrid();
      });
    });
  }

  renderStats() {
    const stats = dataStore.getVenueStats(this.currentVenue.id);
    
    document.getElementById('statTotalVal').textContent = stats.total;
    document.getElementById('statVacantVal').textContent = stats.vacant;
    document.getElementById('statOccupiedVal').textContent = stats.occupied;
    document.getElementById('statReservedVal').textContent = stats.reserved;

    // Crowd label
    const label = document.getElementById('crowdLabel');
    if (stats.occupancyPct < 30) {
      label.textContent = "Low Crowd";
      label.style.color = "#22c55e";
    } else if (stats.occupancyPct < 70) {
      label.textContent = "Moderate";
      label.style.color = "#f59e0b";
    } else {
      label.textContent = "High Crowding";
      label.style.color = "#ef4444";
    }

    // High occupancy alert
    const banner = document.getElementById('alertBanner');
    if (stats.occupancyPct > 85) {
      banner.classList.remove('hidden');
      document.getElementById('alertText').textContent = `High occupancy detected at ${this.currentVenue.name} (${stats.occupancyPct}%). Consider nearby locations.`;
    } else {
      banner.classList.add('hidden');
    }
  }

  /**
   * Generates the visual grid of seats for the current zone.
   * Attaches event listeners for tooltips and manual toggles.
   */
  renderSeatGrid() {
    const grid = document.getElementById('seatGrid');
    const zone = this.currentZone;
    const seats = dataStore.getSeats(this.currentVenue.id, zone.id);

    grid.style.gridTemplateColumns = `repeat(${zone.cols}, 42px)`;
    
    grid.innerHTML = seats.map(s => `
      <div class="seat ${s.state}" data-id="${s.id}" title="${s.id}">
        <i class="fa-solid ${this.getSeatIcon(s.state)}"></i>
      </div>
    `).join('');

    // Grid interaction
    grid.querySelectorAll('.seat').forEach(el => {
      const seatId = el.dataset.id;
      const seat = seats.find(s => s.id === seatId);

      el.addEventListener('mouseenter', () => this.showTooltip(seat, el));
      el.addEventListener('mouseleave', () => this.hideTooltip());
      
      el.addEventListener('click', () => {
        if (this.adminMode) {
          dataStore.toggleSeat(this.currentVenue.id, this.currentZone.id, seatId);
          this.renderSeatGrid();
          this.renderStats();
          this.renderNearbyVenues();
        }
      });
    });

    // Zone progress
    const zoneStats = this.getZoneStats(seats);
    const fill = document.getElementById('zoneProgressFill');
    fill.style.width = zoneStats.pct + '%';
    document.getElementById('zoneOccupancyLabel').textContent = `${zoneStats.pct}% occupied`;
    document.getElementById('zoneVacantLabel').textContent = `${zoneStats.vacant} seats free`;
  }

  getSeatIcon(state) {
    switch(state) {
      case SEAT_STATES.VACANT: return 'fa-circle';
      case SEAT_STATES.OCCUPIED: return 'fa-user';
      case SEAT_STATES.RESERVED: return 'fa-clock';
      case SEAT_STATES.MAINTENANCE: return 'fa-ban';
      default: return 'fa-circle';
    }
  }

  getZoneStats(seats) {
    const occ = seats.filter(s => s.state === SEAT_STATES.OCCUPIED).length;
    const vac = seats.filter(s => s.state === SEAT_STATES.VACANT).length;
    return { pct: Math.round((occ / seats.length) * 100), vacant: vac };
  }

  showTooltip(seat, element) {
    const tt = document.getElementById('seatTooltip');
    document.getElementById('ttSeatId').textContent = seat.id.toUpperCase();
    
    const badge = document.getElementById('ttStateBadge');
    badge.textContent = seat.state;
    badge.style.background = this.getStateColor(seat.state);
    badge.style.color = seat.state === SEAT_STATES.VACANT ? '#064e3b' : '#fff';

    document.getElementById('ttDuration').textContent = seat.state === SEAT_STATES.OCCUPIED 
      ? `Occupied for ${seat.occupiedDuration}m` 
      : 'Vacant';
    
    document.getElementById('ttLastUpdated').textContent = `Update: ${seat.lastUpdated.toLocaleTimeString()}`;

    tt.style.opacity = '1';
  }

  hideTooltip() {
    document.getElementById('seatTooltip').style.opacity = '0';
  }

  getStateColor(state) {
    switch(state) {
      case SEAT_STATES.VACANT: return '#22c55e';
      case SEAT_STATES.OCCUPIED: return '#ef4444';
      case SEAT_STATES.RESERVED: return '#f59e0b';
      case SEAT_STATES.MAINTENANCE: return '#6b7280';
    }
  }

  renderNearbyVenues() {
    const list = document.getElementById('nearbyList');
    list.innerHTML = VENUES.map(v => {
      const stats = dataStore.getVenueStats(v.id);
      const isWatching = notifManager.isWatching(v.id);
      return `
        <div class="nearby-item" onclick="app.switchVenue('${v.id}')">
          <div class="nearby-info">
            <div class="nearby-icon"><i class="fa-solid ${v.icon}"></i></div>
            <div>
              <span class="nearby-name">${v.name}</span>
              <span class="nearby-dist">${v.distance} away</span>
            </div>
          </div>
          <div class="nearby-status" style="display:flex; align-items:center; gap: 12px;">
            <div style="text-align: right;">
              <span class="nearby-pct" style="color: ${this.getHealthColor(stats.occupancyPct)}">${stats.occupancyPct}%</span>
              <span class="nearby-label">Full</span>
            </div>
            <button class="watch-btn" onclick="event.stopPropagation(); window.app.toggleWatch('${v.id}')" style="background:none; border:none; color: ${isWatching ? 'var(--accent-secondary)' : 'var(--text-dim)'}; cursor:pointer; font-size: 1.1rem;" title="${isWatching ? 'Stop watching' : 'Watch for free seats'}">
              <i class="fa-solid fa-bell${isWatching ? '' : '-slash'}"></i>
            </button>
          </div>
        </div>
      `;
    }).join('');
  }

  toggleWatch(venueId) {
    notifManager.toggleWatch(venueId);
    this.renderNearbyVenues();
  }

  getHealthColor(pct) {
    if (pct < 40) return '#22c55e';
    if (pct < 80) return '#f59e0b';
    return '#ef4444';
  }

  toggleAdminMode() {
    const auth = getAuth();
    
    if (this.adminMode) {
      // Turn off admin mode
      this.adminMode = false;
      if (auth && this.user) auth.signOut(); // Log out when leaving admin mode
      
      document.getElementById('adminBanner').classList.add('hidden');
      const btn = document.getElementById('btnToggleAdmin');
      btn.classList.remove('active');
      btn.style.color = 'var(--text-muted)';
      btn.style.borderColor = 'var(--glass-border)';
      btn.innerHTML = '<i class="fa-solid fa-screwdriver-wrench"></i><span>Admin Mode</span>';
      return;
    }

    // Turn on admin mode (show modal if not logged in)
    if (!this.user) {
      document.getElementById('loginModal').classList.remove('hidden');
      return;
    }

    this.activateAdminMode();
  }

  activateAdminMode() {
    this.adminMode = true;
    document.getElementById('adminBanner').classList.remove('hidden');
    document.getElementById('loginModal').classList.add('hidden');
    
    const btn = document.getElementById('btnToggleAdmin');
    btn.classList.add('active');
    btn.style.color = 'var(--accent-primary)';
    btn.style.borderColor = 'var(--accent-primary)';
    btn.innerHTML = '<i class="fa-solid fa-right-from-bracket"></i><span>Exit Admin</span>';
  }

  handleLogin() {
    const email = document.getElementById('loginEmail').value;
    const pass = document.getElementById('loginPassword').value;
    const errEl = document.getElementById('loginError');
    const auth = getAuth();
    
    if (!auth) {
      // Local fallback mode
      if (email === 'admin@seatsense.io' && pass === 'admin123') {
        this.activateAdminMode();
      } else {
        errEl.textContent = 'Invalid local credentials';
        errEl.style.display = 'block';
      }
      return;
    }
    
    // Firebase auth
    auth.signInWithEmailAndPassword(email, pass)
      .then(() => {
        errEl.style.display = 'none';
        this.activateAdminMode();
      })
      .catch(error => {
        errEl.textContent = error.message;
        errEl.style.display = 'block';
      });
  }

  findNearestSeat() {
    const zone = this.currentZone;
    const seats = dataStore.getSeats(this.currentVenue.id, zone.id);
    const vacant = seats.find(s => s.state === SEAT_STATES.VACANT);

    if (vacant) {
      const modal = document.getElementById('findSeatModal');
      document.getElementById('modalSeatInfo').innerHTML = `
        <div style="font-size: 1.2rem; font-weight: 800; margin-bottom: 8px;">SEAT ${vacant.id.toUpperCase()}</div>
        <div style="color: var(--text-muted);">${this.currentVenue.name} • ${this.currentZone.name}</div>
        <div style="margin-top: 12px; color: var(--state-vacant); font-weight: 700;">Status: AVAILABLE</div>
      `;
      modal.classList.remove('hidden');
      
      // Highlight seat in grid briefly
      const seatEl = document.querySelector(`.seat[data-id="${vacant.id}"]`);
      if (seatEl) {
        seatEl.style.boxShadow = '0 0 20px #22c55e';
        setTimeout(() => seatEl.style.boxShadow = '', 3000);
      }
    } else {
      alert("No vacant seats found in this zone!");
    }
  }

  startClock() {
    const el = document.getElementById('headerTime');
    const update = () => {
      el.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };
    update();
    setInterval(update, 1000);
  }

  /**
   * The "Heartbeat" of the application.
   * Periodically triggers the IoT simulation and refreshes the UI
   * only when relevant changes are detected in the current venue.
   */
  startSimulation() {
    setInterval(() => {
      const changes = dataStore.simulateStep();
      
      // Only refresh UI if changes happened in current venue/zone
      let currentNeedsRefresh = false;
      changes.forEach(c => {
        if (c.venueId === this.currentVenue.id) {
           currentNeedsRefresh = true;
        }
      });

      if (currentNeedsRefresh) {
        this.renderStats();
        this.renderSeatGrid();
      }
      
      // Notify if watched venues became free
      notifManager.checkAndNotify(changes);

      // Always update nearby list as it shows all venues
      this.renderNearbyVenues();
      
      document.getElementById('sidebarLastUpdated').textContent = `Last sync: ${new Date().toLocaleTimeString()}`;
    }, 4000);
  }
}

// Global instance
const app = new AppController();
window.app = app;
