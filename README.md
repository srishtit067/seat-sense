# SeatSense — Smart Public Seat Availability System

SeatSense is a high-fidelity prototype of an IoT-powered seat management system designed for public spaces like parks, bus stands, and libraries. This project demonstrates real-time data synchronization, interactive spatial mapping, and predictive analytics.

> **Live Demo**: **[SeatSense Advanced Prototype](https://srishtit067.github.io/seat-sense/v2/)**

## 🚀 Key Features

-   **Live IoT Simulation**: Simulates real-time sensor data updates every 4 seconds across 5 different venues.
-   **Interactive Spatial Mapping**: A dynamic grid layout that reflects the physical arrangement of seats.
-   **Intelligent Navigation**: A "Find Seat" algorithm that locates the nearest vacant spot instantly.
-   **Predictive Analytics**: Visualizes 24-hour occupancy trends and identifies peak usage hours using heatmaps.
-   **Admin Control Interface**: Allows manual override of seat states for maintenance or testing purposes, protected by authentication.
-   **Push Notifications**: A "Watch" feature that sends live browser push notifications when seats become available at a busy venue.
-   **Progressive Web App (PWA)**: Fully installable on Desktop and Mobile via Service Workers and Web Manifest.
-   **Data Persistence**: Uses local storage and Firebase structure to ensure simulated data survives page refreshes across sessions.
-   **Premium Glassmorphism UI**: A modern, sleek design with smooth transitions and full mobile responsiveness.

## 🛠️ Technical Architecture

### 1. Data Layer (`data.js`)
-   **State Management**: Uses a centralized `SeatDataStore` to manage seat objects, each with a unique ID, status, and metadata.
-   **IoT Simulator**: A periodic function that applies realistic state transition logic.
-   **Persistence**: Automatically saves state locally to prevent data loss.

### 2. Application Logic (`app.js`)
-   **Reactive UI**: Implements a custom "controller" pattern that updates specific DOM elements only when data changes, ensuring high performance.
-   **Auth & Admin**: Validates admin credentials to allow manual interaction with the seat map.

### 3. Progressive Features (`sw.js`, `manifest.json`, `notifications.js`)
-   **Service Worker**: Caches all critical assets using a Stale-While-Revalidate pattern for instantaneous loading and offline capability.
-   **Web Push API**: Requests permissions and triggers system-level toasts to notify users of state changes.

### 4. Visualization (`charts.js`)
-   **Chart.js Integration**: Renders real-time line charts with smooth interpolation (bezier curves) to show occupancy over time.

### 5. Design System (`style.css`)
-   **Glassmorphism**: Utilizes `backdrop-filter: blur()` and semi-transparent layers for a premium "frosted glass" aesthetic.
-   **Responsive Grid**: Uses CSS Grid and Flexbox to ensure the seat map remains usable on both 4K monitors and mobile phones.

## 🏁 Getting Started

1.  Clone or download the project folder.
2.  Navigate to the `/v2` directory.
3.  For the best experience (and to test PWA features), run a local server:
    ```bash
    cd v2
    npx http-server -p 8080 -c-1
    ```
4.  Open your browser and navigate to `http://localhost:8080/`.
