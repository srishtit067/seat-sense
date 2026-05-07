/**
 * SeatSense Data Engine
 * Manages venue models, seat states, and IoT simulation logic.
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
    this.init();
  }

  init() {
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
            lastUpdated: new Date(Date.now() - Math.random() * 3600000), // Random time in last hour
            occupiedDuration: state === SEAT_STATES.OCCUPIED ? Math.floor(Math.random() * 120) : 0
          });
        }
        this.seatData[venue.id][zone.id] = seats;
      });
    });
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
    return seat;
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
    });
    return changed;
  }
}

const dataStore = new SeatDataStore();
window.dataStore = dataStore;
window.VENUES = VENUES;
window.SEAT_STATES = SEAT_STATES;
