# 🔑 API Key Setup Guide

## WAQI API Key Configuration

### Step 1: Get WAQI API Key
1. Visit [WAQI API Website](https://aqicn.org/api/)
2. Sign up for a free account
3. Generate your API token
4. Copy the API key

### Step 2: Configure Environment
1. Navigate to `backend/.env` file
2. Add your API key:
```
WAQI_API_KEY=your_actual_api_key_here
```

### Step 3: Verify Setup
Run the test command:
```bash
curl "http://localhost:5000/api/v1/realtime/aqi"
```

### Current Configuration
- **API Provider**: World Air Quality Index (WAQI)
- **Coverage**: Delhi NCR (44+ stations)
- **Update Frequency**: Real-time
- **Rate Limit**: 1000 requests/day (free tier)

### Troubleshooting
- Ensure API key is valid and active
- Check network connectivity
- Verify server is running on port 5000
- Check console logs for API errors

For support, visit: https://aqicn.org/contact/