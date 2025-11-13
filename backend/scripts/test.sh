#!/bin/bash

# Test Script for Solar Panel Monitor Backend

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

API_URL="${1:-http://localhost:8787}"

echo "🧪 Testing Solar Panel Monitor Backend"
echo "======================================"
echo "API URL: $API_URL"
echo ""

# Test 1: Health Check
echo "Test 1: Health Check"
echo "--------------------"
HEALTH_RESPONSE=$(curl -s "$API_URL/api/health")
if echo "$HEALTH_RESPONSE" | grep -q "healthy"; then
    echo -e "${GREEN}✅ PASS${NC} - Health check successful"
else
    echo -e "${RED}❌ FAIL${NC} - Health check failed"
    echo "Response: $HEALTH_RESPONSE"
fi
echo ""

# Test 2: Submit Sensor Data (Excellent)
echo "Test 2: Submit Excellent Data"
echo "-----------------------------"
SUBMIT_RESPONSE=$(curl -s -X POST "$API_URL/api/sensor-data" \
    -H "Content-Type: application/json" \
    -d '{
        "voltage": 15.5,
        "current": 4.5,
        "lightIntensity": 950,
        "temperature": 28.5
    }')

if echo "$SUBMIT_RESPONSE" | grep -q "excellent"; then
    echo -e "${GREEN}✅ PASS${NC} - Data submitted and classified as excellent"
    SENSOR_ID=$(echo "$SUBMIT_RESPONSE" | grep -oP '"id":"\K[^"]+')
    echo "   Sensor ID: $SENSOR_ID"
else
    echo -e "${RED}❌ FAIL${NC} - Data submission failed"
    echo "Response: $SUBMIT_RESPONSE"
fi
echo ""

# Test 3: Submit Poor Performance Data
echo "Test 3: Submit Poor Data"
echo "------------------------"
POOR_RESPONSE=$(curl -s -X POST "$API_URL/api/sensor-data" \
    -H "Content-Type: application/json" \
    -d '{
        "voltage": 11.5,
        "current": 1.8,
        "lightIntensity": 300,
        "temperature": 55.0
    }')

if echo "$POOR_RESPONSE" | grep -q '"classification":"poor"'; then
    echo -e "${GREEN}✅ PASS${NC} - Data classified as poor"
else
    echo -e "${YELLOW}⚠️  WARN${NC} - Unexpected classification"
    echo "Response: $POOR_RESPONSE"
fi
echo ""

# Test 4: Get Sensor Data
echo "Test 4: Retrieve Sensor Data"
echo "----------------------------"
GET_RESPONSE=$(curl -s "$API_URL/api/sensor-data?limit=5")
if echo "$GET_RESPONSE" | grep -q '"data"'; then
    RECORD_COUNT=$(echo "$GET_RESPONSE" | grep -oP '"total":\K\d+')
    echo -e "${GREEN}✅ PASS${NC} - Retrieved $RECORD_COUNT records"
else
    echo -e "${RED}❌ FAIL${NC} - Failed to retrieve data"
    echo "Response: $GET_RESPONSE"
fi
echo ""

# Test 5: Get Statistics
echo "Test 5: Get Statistics"
echo "---------------------"
STATS_RESPONSE=$(curl -s "$API_URL/api/stats")
if echo "$STATS_RESPONSE" | grep -q '"stats"'; then
    echo -e "${GREEN}✅ PASS${NC} - Statistics retrieved successfully"
    TOTAL=$(echo "$STATS_RESPONSE" | grep -oP '"totalRecords":\K\d+')
    echo "   Total Records: $TOTAL"
else
    echo -e "${RED}❌ FAIL${NC} - Failed to retrieve statistics"
    echo "Response: $STATS_RESPONSE"
fi
echo ""

# Test 6: Get Specific Record
if [ ! -z "$SENSOR_ID" ]; then
    echo "Test 6: Get Specific Record"
    echo "--------------------------"
    SPECIFIC_RESPONSE=$(curl -s "$API_URL/api/sensor-data/$SENSOR_ID")
    if echo "$SPECIFIC_RESPONSE" | grep -q "$SENSOR_ID"; then
        echo -e "${GREEN}✅ PASS${NC} - Specific record retrieved"
    else
        echo -e "${RED}❌ FAIL${NC} - Failed to retrieve specific record"
    fi
    echo ""
fi

# Test 7: Invalid Data
echo "Test 7: Invalid Data Submission"
echo "-------------------------------"
INVALID_RESPONSE=$(curl -s -X POST "$API_URL/api/sensor-data" \
    -H "Content-Type: application/json" \
    -d '{"invalid": "data"}')

if echo "$INVALID_RESPONSE" | grep -q "error"; then
    echo -e "${GREEN}✅ PASS${NC} - Invalid data properly rejected"
else
    echo -e "${RED}❌ FAIL${NC} - Invalid data not rejected"
fi
echo ""

# Test 8: CORS Headers
echo "Test 8: CORS Headers"
echo "-------------------"
CORS_HEADERS=$(curl -s -I "$API_URL/api/health")
if echo "$CORS_HEADERS" | grep -qi "Access-Control-Allow-Origin"; then
    echo -e "${GREEN}✅ PASS${NC} - CORS headers present"
else
    echo -e "${YELLOW}⚠️  WARN${NC} - CORS headers missing"
fi
echo ""

echo "======================================"
echo "🏁 Test Suite Complete"
echo "======================================"
