# SeatSense — Smart Public Seat Availability System

SeatSense is a high-fidelity prototype of an IoT-powered seat management system designed for public spaces like parks, bus stands, and libraries. This project demonstrates real-time data synchronization, interactive spatial mapping, and predictive analytics.

> **Note**: This repository contains two versions of the project.
> - **[Version 1 (Main/Group Link)](https://srishtit067.github.io/seat-sense/)**: The core HTML/JS prototype with simulated IoT data.
> - **[Version 2 (Advanced/Demo Link)](https://srishtit067.github.io/seat-sense/v2/)**: The upgraded version featuring PWA Installation, Push Notifications, Admin Authentication, and Data Persistence.

## 🚀 Key Features

-   **Live IoT Simulation**: Simulates real-time sensor data updates every 4 seconds across 5 different venues.
-   **Interactive Spatial Mapping**: A dynamic grid layout that reflects the physical arrangement of seats.
-   **Intelligent Navigation**: A "Find Seat" algorithm that locates the nearest vacant spot instantly.
-   **Predictive Analytics**: Visualizes 24-hour occupancy trends and identifies peak usage hours using heatmaps.
-   **Admin Control Interface (v2)**: Allows manual override of seat states for maintenance or testing purposes, protected by authentication.
-   **Push Notifications (v2)**: A "Watch" feature that sends live browser push notifications when seats become available at a busy venue.
-   **Progressive Web App (v2)**: Fully installable on Desktop and Mobile via Service Workers and Web Manifest.
-   **Data Persistence (v2)**: Uses local storage (and Firebase) to ensure simulated data survives page refreshes.
-   **Premium Glassmorphism UI**: A modern, sleek design with smooth transitions and full mobile responsiveness.

## 🛠️ Technical Architecture

### 1. Data Layer (`data.js`)
-   **State Management**: Uses a centralized `SeatDataStore` to manage seat objects, each with a unique ID, status, and metadata.
-   **IoT Simulator**: A periodic function that applies realistic state transition logic.
-   **Persistence (v2)**: Automatically saves state locally to prevent data loss.

### 2. Application Logic (`app.js`)
-   **Reactive UI**: Implements a custom "controller" pattern that updates specific DOM elements only when data changes, ensuring high performance.
-   **Auth & Admin (v2)**: Validates admin credentials to allow manual interaction with the seat map.

### 3. Progressive Features (`sw.js`, `manifest.json`, `notifications.js` in v2)
-   **Service Worker**: Caches all critical assets using a Stale-While-Revalidate pattern for instantaneous loading and offline capability.
-   **Web Push API**: Requests permissions and triggers system-level toasts to notify users of state changes.

### 4. Visualization (`charts.js`)
-   **Chart.js Integration**: Renders real-time line charts with smooth interpolation (bezier curves) to show occupancy over time.

### 5. Design System (`style.css`)
-   **Glassmorphism**: Utilizes `backdrop-filter: blur()` and semi-transparent layers for a premium "frosted glass" aesthetic.
-   **Responsive Grid**: Uses CSS Grid and Flexbox to ensure the seat map remains usable on both 4K monitors and mobile phones.

## 📂 Project Structure

```
seat-sense/
├── index.html     # Entry point (v1)
├── app.js         # Core Application Controller (v1)
├── style.css      # Design System & Layout (v1)
├── data.js        # IoT Simulation & Data Engine (v1)
├── charts.js      # Analytics & Visualization (v1)
├── README.md      
└── v2/            # Advanced Upgraded Version
    ├── index.html 
    ├── app.js         # Now includes Auth Hooks
    ├── notifications.js # Push Notification Engine
    ├── firebase-config.js # Firebase integration logic
    ├── manifest.json  # PWA Web Manifest
    ├── sw.js          # Service Worker
    ├── icons/         # App icons (192px and 512px)
    └── (other assets)
```

## 🏁 Getting Started

1.  Clone or download the project folder.
2.  Open `index.html` (for v1) or `v2/index.html` (for v2) in any modern web browser.
3.  (Optional) For the best experience (and to test PWA features in v2), run a local server:
    ```bash
    npx http-server -p 8080 -c-1
    ```
4.  Navigate to `http://localhost:8080/v2/`.
