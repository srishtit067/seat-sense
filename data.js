/**
 * SeatSense Data Engine
 * Manages venue models, seat states, and IoT simulation logic.
 * Supports Firebase Firestore for persistence with local fallback.
 */

const SEAT_STATES = {
  VACANT: 'vacant',
  OCCUPIED: 'occupied',
  RESERVED: 'reserved',
  MAINTENANCE: 'maintenance'
};

const VENUES = [
  {
    id: 'central-park',
    name: 'Central City Park',
    description: 'Main public garden and recreational area.',
    icon: 'fa-tree',
    distance: '0.4 km',
    zones: [
      { id: 'cp-lake', name: 'Lake Front', rows: 4, cols: 6 },
      { id: 'cp-fountain', name: 'Grand Fountain', rows: 3, cols: 8 },
      { id: 'cp-kids', name: 'Kids Play Zone', rows: 2, cols: 10 }
    ],
    baseOccupancy: 45
  },
  {
    id: 'metro-bus',
    name: 'Metro Bus Stand',
    description: 'Main transit hub with high passenger turnover.',
    icon: 'fa-bus',
    distance: '1.2 km',
    zones: [
      { id: 'mb-p1', name: 'Platform 1 (North)', rows: 4, cols: 8 },
      { id: 'mb-p2', name: 'Platform 2 (South)', rows: 4, cols: 8 },
      { id: 'mb-waiting', name: 'VIP Waiting Hall', rows: 5, cols: 6 }
    ],
    baseOccupancy: 78
  },
  {
    id: 'city-lib',
    name: 'Central Library',
    description: 'Quiet study area and research section.',
    icon: 'fa-book',
    distance: '0.8 km',
    zones: [
      { id: 'cl-reading', name: 'General Reading', rows: 8, cols: 10 },
      { id: 'cl-ref', name: 'Reference Section', rows: 4, cols: 6 },
      { id: 'cl-comp', name: 'Digital Lab', rows: 3, cols: 12 }
    ],
    baseOccupancy: 62
  },
  {
    id: 'hosp-wait',
    name: 'City General Hospital',
    description: 'Main OPD waiting area and emergency lobby.',
    icon: 'fa-hospital',
    distance: '2.5 km',
    zones: [
      { id: 'hw-opd', name: 'OPD Waiting', rows: 6, cols: 12 },
      { id: 'hw-emer', name: 'Emergency Lobby', rows: 4, cols: 8 }
    ],
    baseOccupancy: 85
  },
  {
    id: 'rail-stat',
    name: 'Central Railway Station',
    description: 'Terminal station with multiple platforms.',
    icon: 'fa-train',
    distance: '3.1 km',
    zones: [
      { id: 'rs-p1', name: 'Platform 1', rows: 5, cols: 15 },
      { id: 'rs-p2', name: 'Platform 2', rows: 5, cols: 15 },
      { id: 'rs-concourse', name: 'Main Concourse', rows: 10, cols: 10 }
    ],
    baseOccupancy: 92
  }
];

class SeatDataStore {
  constructor() {
    this.seatData = {}; // venueId -> zoneId -> seatList
    this.db = null;
    this.useFirestore = false;
    this.listeners = []; // Change listeners for real-time sync
    this.init();
  }

  init() {
    // Try to load from localStorage first (persistence without Firebase)
    const saved = localStorage.getItem('ss_seatData');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // Restore Date objects
        Object.values(parsed).forEach(zones => {
          Object.values(zones).forEach(seats => {
            seats.forEach(s => {
              s.lastUpdated = new Date(s.lastUpdated);
            });
          });
        });
        this.seatData = parsed;
        console.log("📂 Loaded seat data from localStorage.");
        return;
      } catch (e) {
        console.warn("Failed to parse saved data, generating fresh.");
      }
    }

    // Generate fresh data
    this.generateFreshData();
  }

  generateFreshData() {
    VENUES.forEach(venue => {
      this.seatData[venue.id] = {};
      venue.zones.forEach(zone => {
        const seats = [];
        const total = zone.rows * zone.cols;
        
        for (let i = 0; i < total; i++) {
          const rand = Math.random() * 100;
          let state = SEAT_STATES.VACANT;
          
          if (rand < venue.baseOccupancy) state = SEAT_STATES.OCCUPIED;
          else if (rand < venue.baseOccupancy + 5) state = SEAT_STATES.RESERVED;
          else if (rand < venue.baseOccupancy + 8) state = SEAT_STATES.MAINTENANCE;

          seats.push({
            id: `${zone.id}-${i + 1}`,
            state: state,
            lastUpdated: new Date(Date.now() - Math.random() * 3600000),
            occupiedDuration: state === SEAT_STATES.OCCUPIED ? Math.floor(Math.random() * 120) : 0
          });
        }
        this.seatData[venue.id][zone.id] = seats;
      });
    });
    this.persist();
  }

  /**
   * Connect to Firestore if available.
   * Sets up real-time listeners for live sync across tabs/devices.
   */
  async connectFirestore() {
    if (!firebaseReady) return;
    
    try {
      this.db = getFirestore();
      if (!this.db) return;

      // Check if data exists in Firestore
      const doc = await this.db.collection('venues').doc('central-park').get();
      
      if (!doc.exists) {
        // Seed Firestore with current local data
        console.log("🌱 Seeding Firestore with initial data...");
        await this.seedFirestore();
      } else {
        // Load from Firestore
        console.log("☁️ Loading data from Firestore...");
        await this.loadFromFirestore();
      }

      this.useFirestore = true;
      this.setupRealtimeListeners();
      console.log("✅ Firestore connected with real-time sync.");
    } catch (error) {
      console.warn("⚠️ Firestore connection failed, using local mode:", error);
      this.useFirestore = false;
    }
  }

  async seedFirestore() {
    const batch = this.db.batch();
    
    VENUES.forEach(venue => {
      venue.zones.forEach(zone => {
        const seats = this.seatData[venue.id][zone.id];
        const ref = this.db.collection('venues').doc(venue.id)
          .collection('zones').doc(zone.id);
        
        batch.set(ref, {
          seats: seats.map(s => ({
            ...s,
            lastUpdated: s.lastUpdated.toISOString()
          }))
        });
      });

      // Venue metadata
      batch.set(this.db.collection('venues').doc(venue.id), {
        name: venue.name,
        baseOccupancy: venue.baseOccupancy,
        updatedAt: new Date().toISOString()
      });
    });

    await batch.commit();
  }

  async loadFromFirestore() {
    for (const venue of VENUES) {
      this.seatData[venue.id] = {};
      for (const zone of venue.zones) {
        const doc = await this.db.collection('venues').doc(venue.id)
          .collection('zones').doc(zone.id).get();
        
        if (doc.exists) {
          const data = doc.data();
          this.seatData[venue.id][zone.id] = data.seats.map(s => ({
            ...s,
            lastUpdated: new Date(s.lastUpdated)
          }));
        }
      }
    }
    this.persist();
  }

  setupRealtimeListeners() {
    VENUES.forEach(venue => {
      venue.zones.forEach(zone => {
        this.db.collection('venues').doc(venue.id)
          .collection('zones').doc(zone.id)
          .onSnapshot(doc => {
            if (doc.exists) {
              const data = doc.data();
              this.seatData[venue.id][zone.id] = data.seats.map(s => ({
                ...s,
                lastUpdated: new Date(s.lastUpdated)
              }));
              // Notify listeners
              this.listeners.forEach(fn => fn(venue.id, zone.id));
            }
          });
      });
    });
  }

  /**
   * Register a change listener for real-time UI updates.
   */
  onChange(callback) {
    this.listeners.push(callback);
  }

  /**
   * Persist data to localStorage for offline support.
   */
  persist() {
    try {
      localStorage.setItem('ss_seatData', JSON.stringify(this.seatData));
    } catch (e) {
      // localStorage might be full
      console.warn("Failed to persist to localStorage");
    }
  }

  getSeats(venueId, zoneId) {
    return this.seatData[venueId][zoneId];
  }

  getVenueStats(venueId) {
    let total = 0, vacant = 0, occupied = 0, reserved = 0;
    
    Object.values(this.seatData[venueId]).forEach(zoneSeats => {
      zoneSeats.forEach(s => {
        total++;
        if (s.state === SEAT_STATES.VACANT) vacant++;
        else if (s.state === SEAT_STATES.OCCUPIED) occupied++;
        else if (s.state === SEAT_STATES.RESERVED) reserved++;
      });
    });

    return { total, vacant, occupied, reserved, occupancyPct: Math.round((occupied / total) * 100) };
  }

  toggleSeat(venueId, zoneId, seatId) {
    const seat = this.seatData[venueId][zoneId].find(s => s.id === seatId);
    if (!seat) return;

    if (seat.state === SEAT_STATES.VACANT) {
      seat.state = SEAT_STATES.OCCUPIED;
      seat.occupiedDuration = 0;
    } else {
      seat.state = SEAT_STATES.VACANT;
      seat.occupiedDuration = 0;
    }
    seat.lastUpdated = new Date();
    
    this.persist();
    this.syncToFirestore(venueId, zoneId);
    
    return seat;
  }

  /**
   * Sync a zone's data to Firestore.
   */
  async syncToFirestore(venueId, zoneId) {
    if (!this.useFirestore || !this.db) return;
    
    try {
      const seats = this.seatData[venueId][zoneId];
      await this.db.collection('venues').doc(venueId)
        .collection('zones').doc(zoneId)
        .set({
          seats: seats.map(s => ({
            ...s,
            lastUpdated: s.lastUpdated.toISOString()
          }))
        });
    } catch (error) {
      console.warn("Firestore sync failed:", error);
    }
  }

  simulateStep() {
    // Randomly change a few seats across all venues
    const changed = [];
    VENUES.forEach(venue => {
      const zone = venue.zones[Math.floor(Math.random() * venue.zones.length)];
      const seats = this.seatData[venue.id][zone.id];
      const count = Math.floor(Math.random() * 2) + 1; // 1-2 changes per venue per tick

      for (let i = 0; i < count; i++) {
        const idx = Math.floor(Math.random() * seats.length);
        const seat = seats[idx];
        
        // Logical transitions
        if (seat.state === SEAT_STATES.OCCUPIED && Math.random() > 0.7) {
           seat.state = SEAT_STATES.VACANT;
        } else if (seat.state === SEAT_STATES.VACANT && Math.random() > 0.8) {
           seat.state = SEAT_STATES.OCCUPIED;
        }

        seat.lastUpdated = new Date();
        if (seat.state === SEAT_STATES.OCCUPIED) seat.occupiedDuration += 1;
        
        changed.push({ venueId: venue.id, zoneId: zone.id, seat });
      }

      // Sync changed zone to Firestore
      this.syncToFirestore(venue.id, zone.id);
    });
    
    // Persist locally
    this.persist();
    
    return changed;
  }
}

const dataStore = new SeatDataStore();
window.dataStore = dataStore;
window.VENUES = VENUES;
window.SEAT_STATES = SEAT_STATES;
