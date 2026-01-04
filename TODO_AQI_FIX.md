# AQI Map Stability Fix - TODO List

## Phase 1: Backend Improvements ✅ COMPLETED

### 1.1 Add In-Memory Cache to pollutionService.js ✅
- [x] Implement node-cache for 20-second TTL caching
- [x] Add retry logic with exponential backoff
- [x] Improve error handling for API failures
- [x] Add fallback to simulated data only when absolutely necessary

### 1.2 Enhance realtime.js Route ✅
- [x] Add server-side fallback to last-known database data
- [x] Implement coordinate and AQI validation
- [x] Add proper response structure with metadata
- [x] Ensure always returns valid stations even if APIs fail

### 1.3 Add Data Persistence Strategy ✅
- [x] Store last known good data in memory
- [x] Return cached data when external APIs fail
- [x] Add stale-while-revalidate pattern
- [x] Add Delhi stations as guaranteed fallback

## Phase 2: Frontend Improvements ✅ COMPLETED

### 2.1 Fix MapView.jsx Marker Lifecycle ✅
- [x] Use useCallback for marker functions
- [x] Implement proper cleanup in useEffect
- [x] Add useRef for tracking mounted state
- [x] Prevent race conditions with request tracking
- [x] Add proper AbortController for request cancellation

### 2.2 Add Data Persistence Layer ✅
- [x] Add localStorage for last-known AQI stations
- [x] Implement hydration from localStorage on mount
- [x] Merge fresh data with cached data
- [x] Add graceful degradation when offline

### 2.3 Enhance pollutionStore.js ✅
- [x] Add persistent cache with 30-second TTL
- [x] Implement optimistic updates
- [x] Add data validation before storing
- [x] Track last successful fetch time
- [x] Add isOffline tracking

## Phase 3: Testing & Validation

### 3.1 Verify Fixes
- [ ] Test page refresh - stations should persist
- [ ] Test API failure scenarios - fallback data should show
- [ ] Test map initialization timing
- [ ] Verify all Delhi stations load correctly

### 3.2 Performance Validation
- [ ] Check API response times
- [ ] Verify no memory leaks in marker management
- [ ] Test concurrent request handling

## Installation Required

Run this in backend directory:
```bash
cd backend
npm install
```

## Files Modified

1. `backend/src/services/pollutionService.js` - Added caching, retry logic, fallback
2. `backend/src/routes/realtime.js` - Added validation, Delhi fallback, status endpoint
3. `backend/package.json` - Added node-cache dependency
4. `frontend/src/pages/MapView.jsx` - Fixed marker lifecycle, added persistence
5. `frontend/src/contexts/pollutionStore.js` - Added persistent caching layer

## Status: COMPLETED - Ready for Testing

