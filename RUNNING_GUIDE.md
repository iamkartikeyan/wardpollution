# WardWise Pollution Dashboard - Running Guide

## Quick Start (Mock Data - No API Key Required)

### Option 1: Using Mock Server (Recommended for Development)

```bash
# Terminal 1: Start the mock API server (runs on port 5000)
cd /Users/kartikeyansahani/Downloads/WardWise_Pollution_Dashboard_COMPLETE
node mock-server.js

# Terminal 2: Start the frontend (runs on port 5173)
cd frontend
npm run dev
```

**Access the dashboard:**
- Frontend: http://localhost:5173
- API: http://localhost:5000/api/v1

---

## Running with Real-Time API Data

### Step 1: Get a Free WAQI API Key

1. Go to: https://aqicn.org/data-platform/token/
2. Fill out the form with your name, email, and project description
3. Accept the terms (free for non-commercial use)
4. You'll receive an API token via email (e.g., `abc123def456ghi789`)

### Step 2: Configure the API Key

#### Option A: Use real-api-server.js (Recommended)

Edit `/Users/kartikeyansahani/Downloads/WardWise_Pollution_Dashboard_COMPLETE/real-api-server.js`:

```javascript
const WAQI_API_KEY = 'YOUR_ACTUAL_API_KEY_HERE';  // Line 8
```

#### Option B: Use environment variable

Create a `.env` file in the backend directory:

```env
WAQI_API_KEY=your_api_key_here
```

### Step 3: Start the Real API Server

```bash
# Terminal 1: Start the real API server
cd /Users/kartikeyansahani/Downloads/WardWise_Pollution_Dashboard_COMPLETE
node real-api-server.js

# Terminal 2: Start the frontend
cd frontend
npm run dev
```

---

## Project Structure

```
WardWise_Pollution_Dashboard_COMPLETE/
├── mock-server.js              # Mock API server (simulated data)
├── real-api-server.js          # Real API server (WAQI API)
├── backend/                    # Express API
│   ├── src/
│   │   ├── routes/
│   │   │   └── realtime.js    # Real-time AQI endpoints
│   │   ├── services/
│   │   │   └── pollutionService.js  # API integration
│   │   └── index.js
│   └── package.json
├── frontend/                   # React + Vite
│   ├── src/
│   │   ├── pages/
│   │   │   └── MapView.jsx    # Interactive map with Leaflet
│   │   ├── services/
│   │   │   └── api.js         # API client
│   │   └── contexts/
│   │       └── pollutionStore.js
│   └── package.json
└── README.md
```

---

## Available Endpoints

### Real-Time AQI Data

| Endpoint | Description |
|----------|-------------|
| `GET /api/v1/realtime/aqi` | Get all stations with AQI data |
| `GET /api/v1/realtime/station/:id` | Get specific station details |
| `GET /api/v1/city/summary` | City-wide pollution summary |
| `GET /api/v1/alerts` | Active pollution alerts |

### Example Response

```json
{
  "success": true,
  "data": [
    {
      "id": "station_6001",
      "location_name": "Delhi - ITO",
      "latitude": 28.6342,
      "longitude": 77.2410,
      "aqi": 165,
      "pm25": 99,
      "pm10": 132,
      "category": "Poor",
      "color": "#f97316",
      "timestamp": "2024-01-15T10:30:00.000Z"
    }
  ]
}
```

---

## Map Features

The MapView component (`frontend/src/pages/MapView.jsx`) provides:

- ✅ **Real-time markers** showing AQI values
- ✅ **Color-coded indicators** (Green=Good, Red=Severe)
- ✅ **Auto-refresh** every 10 seconds
- ✅ **Station sidebar** with clickable entries
- ✅ **Detail modals** with hourly charts
- ✅ **Offline fallback** with simulated data
- ✅ **Dark mode** support

---

## AQI Categories

| AQI Range | Category | Color | Health Advisory |
|-----------|----------|-------|-----------------|
| 0-50 | Good | 🟢 Green | Safe for all activities |
| 51-100 | Satisfactory | 🟢 Light Green | Minor discomfort to sensitive groups |
| 101-200 | Moderate | 🟡 Yellow | Sensitive groups should reduce outdoor activity |
| 201-300 | Poor | 🟠 Orange | Avoid outdoor exercise |
| 301-400 | Very Poor | 🔴 Red | Stay indoors, use air purifiers |
| 401-500 | Severe | 🟣 Maroon | Emergency conditions |

---

## Troubleshooting

### Port Already in Use

```bash
# Kill process on port 5000
lsof -ti:5000 | xargs kill -9

# Kill process on port 5173
lsof -ti:5173 | xargs kill -9
```

### API Key Not Working

1. Verify your API key at: https://aqicn.org/data-platform/token/
2. Check that the key is correctly set in `real-api-server.js`
3. Restart the server after changing the key

### Map Not Loading

1. Ensure you're running the backend server first
2. Check browser console for CORS errors
3. Verify the backend URL in MapView.jsx: `const BACKEND_URL = 'http://localhost:5000';`

### No Data on Map

1. Check if the backend server is running
2. Try accessing http://localhost:5000/api/v1/realtime/aqi directly
3. If using mock-server.js, data should load automatically
4. If using real-api-server.js, ensure WAQI API key is set

---

## Development Mode Commands

```bash
# Install all dependencies
cd backend && npm install
cd ../frontend && npm install

# Run backend with auto-reload
cd backend && npm run dev

# Run frontend with hot reload
cd frontend && npm run dev

# Build for production
cd frontend && npm run build

# Run tests
cd backend && npm test
cd frontend && npm test
```

---

## Default Login (Mock Server)

```
Email: admin@wardwise.com
Password: admin123
```

---

## Coverage

The dashboard covers these areas:
- **Delhi**: All major zones (Central, North, South, East, West)
- **NCR Cities**: Gurgaon, Noida, Faridabad, Ghaziabad
- **Total Stations**: 35+ monitoring locations

