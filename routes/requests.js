const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const requestsFile = path.join(__dirname, '../data/requests.json');

// Helper function to read requests
function readRequests() {
  try {
    const data = fs.readFileSync(requestsFile, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

// Helper function to write requests
function writeRequests(requests) {
  fs.writeFileSync(requestsFile, JSON.stringify(requests, null, 2));
}

// Generate request ID
function generateRequestId() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `YU-${timestamp}-${random}`.toUpperCase();
}

// Submit new request
router.post('/submit', (req, res) => {
  try {
    const { name, itemName, description, location, date, email } = req.body;
    
    const requests = readRequests();
    const requestId = generateRequestId();
    
    const newRequest = {
      id: requestId,
      name,
      itemName,
      description,
      location,
      date,
      email,
      status: 'pending',
      foundLocation: null,
      createdAt: new Date().toISOString(),
      fileUrl: null,
      fileName: null
    };
    
    requests.push(newRequest);
    writeRequests(requests);
    
    res.json({ 
      success: true, 
      requestId,
      message: 'Request submitted successfully!' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error submitting request' 
    });
  }
});

// Get request by ID
router.get('/:id', (req, res) => {
  try {
    const requests = readRequests();
    const request = requests.find(req => req.id === req.params.id);
    
    if (request) {
      res.json({ success: true, request });
    } else {
      res.status(404).json({ success: false, message: 'Request not found' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching request' });
  }
});

// Get all requests (for admin)
router.get('/', (req, res) => {
  try {
    const requests = readRequests();
    res.json({ success: true, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching requests' });
  }
});

module.exports = router;