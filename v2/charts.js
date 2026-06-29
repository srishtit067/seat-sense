/**
 * SeatSense Charting Engine
 * Wrappers for Chart.js and Heatmap rendering.
 */

class ChartEngine {
  constructor() {
    this.trendChart = null;
    this.currentVenueId = null;
  }

  initTrendChart() {
    const ctx = document.getElementById('trendChart').getContext('2d');
    
    // Create gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, 180);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.4)');
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0)');

    this.trendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: this.getTimelineLabels(),
        datasets: [{
          label: 'Occupancy %',
          data: this.generateRandomTrend(50),
          borderColor: '#6366f1',
          borderWidth: 3,
          backgroundColor: gradient,
          fill: true,
          tension: 0.4,
          pointRadius: 0,
          pointHoverRadius: 6,
          pointBackgroundColor: '#6366f1'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            mode: 'index',
            intersect: false,
            backgroundColor: '#1e293b',
            titleColor: '#94a3b8',
            bodyColor: '#fff',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            displayColors: false
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#64748b', font: { size: 10 } }
          },
          y: {
            min: 0,
            max: 100,
            grid: { color: 'rgba(255,255,255,0.05)' },
            ticks: { 
              color: '#64748b', 
              font: { size: 10 },
              callback: value => value + '%'
            }
          }
        }
      }
    });
  }

  updateTrendData(basePct) {
    if (!this.trendChart) return;
    const newData = this.generateRandomTrend(basePct);
    this.trendChart.data.datasets[0].data = newData;
    this.trendChart.update('none'); // Update without animation for performance
  }

  getTimelineLabels() {
    const labels = [];
    const now = new Date();
    for (let i = 24; i >= 0; i -= 2) {
      const d = new Date(now.getTime() - i * 3600000);
      labels.push(d.getHours() + ':00');
    }
    return labels;
  }

  generateRandomTrend(base) {
    const points = [];
    for (let i = 0; i <= 12; i++) {
      const noise = (Math.random() - 0.5) * 20;
      points.push(Math.max(5, Math.min(98, base + noise)));
    }
    return points;
  }

  renderHeatmap() {
    const grid = document.getElementById('heatmapGrid');
    grid.innerHTML = '';
    
    // 24 cells for 24 hours
    for (let i = 0; i < 24; i++) {
      const cell = document.createElement('div');
      cell.className = 'heatmap-cell';
      
      // Simulate intensity (0-1)
      // Higher intensity during daytime (8am to 8pm)
      let intensity = 0.1;
      if (i >= 8 && i <= 20) {
        intensity = 0.4 + Math.random() * 0.6;
      } else if (i > 20 || i < 8) {
        intensity = Math.random() * 0.3;
      }

      cell.style.background = `rgba(0, 212, 170, ${intensity})`;
      cell.setAttribute('data-time', `${i}:00`);
      grid.appendChild(cell);
    }
  }
}

const charts = new ChartEngine();
window.charts = charts;
