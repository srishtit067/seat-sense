# SeatSense — Smart Public Seat Availability System

SeatSense is a high-fidelity prototype of an IoT-powered seat management system designed for public spaces like parks, bus stands, and libraries. This project demonstrates real-time data synchronization, interactive spatial mapping, and predictive analytics.

## 🚀 Key Features

-   **Live IoT Simulation**: Simulates real-time sensor data updates every 4 seconds across 5 different venues.
-   **Interactive Spatial Mapping**: A dynamic grid layout that reflects the physical arrangement of seats.
-   **Intelligent Navigation**: A "Find Seat" algorithm that locates the nearest vacant spot instantly.
-   **Predictive Analytics**: Visualizes 24-hour occupancy trends and identifies peak usage hours using heatmaps.
-   **Admin Control Interface**: Allows manual override of seat states for maintenance or testing purposes.
-   **Premium Glassmorphism UI**: A modern, sleek design with smooth transitions and full mobile responsiveness.

## 🛠️ Technical Architecture

### 1. Data Layer (`data.js`)
-   **State Management**: Uses a centralized `SeatDataStore` to manage seat objects, each with a unique ID, status, and metadata (last updated time, duration).
-   **IoT Simulator**: A periodic function that applies realistic state transition logic (e.g., a vacant seat is more likely to become occupied than a maintenance seat).
-   **Multi-Venue Schema**: Supports hierarchical data (Venue -> Zone -> Seat) allowing for complex spatial modeling.

### 2. Application Logic (`app.js`)
-   **Reactive UI**: Implements a custom "controller" pattern that updates specific DOM elements only when data changes, ensuring high performance.
-   **Dynamic Rendering**: Generates HTML grids and components on the fly based on the selected venue's configuration.
-   **Event Orchestration**: Manages complex interactions like tooltips, modals, and sidebar toggling.

### 3. Visualization (`charts.js`)
-   **Chart.js Integration**: Renders real-time line charts with smooth interpolation (bezier curves) to show occupancy over time.
-   **Heatmap Engine**: Generates a 24-cell grid representing the 24 hours of the day, with color intensity reflecting historical occupancy data.

### 4. Design System (`style.css`)
-   **Glassmorphism**: Utilizes `backdrop-filter: blur()` and semi-transparent layers for a premium "frosted glass" aesthetic.
-   **Responsive Grid**: Uses CSS Grid and Flexbox to ensure the seat map remains usable on both 4K monitors and mobile phones.
-   **Accessibility**: High-contrast state colors (Green for Vacant, Red for Occupied) for clear visual communication.

## 📂 Project Structure

```
seat-sense/
├── index.html     # Entry point & App Shell
├── style.css      # Design System & Layout
├── data.js        # IoT Simulation & Data Engine
├── charts.js      # Analytics & Visualization
├── app.js         # Core Application Controller
└── README.md      # Project Documentation
```

## 🏁 Getting Started

1.  Clone or download the project folder.
2.  Open `index.html` in any modern web browser.
3.  (Optional) For the best experience, run a local server:
    ```bash
    npx serve .
    ```
4.  Navigate to `http://localhost:3000`.
