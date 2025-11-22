const express = require('express');
const fs = require('fs');
const path = require('path');
const router = express.Router();

const requestsFile = path.join(__dirname, '../data/requests.json');

function readRequests() {
  try {
    const data = fs.readFileSync(requestsFile, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

function writeRequests(requests) {
  fs.writeFileSync(requestsFile, JSON.stringify(requests, null, 2));
}

// Admin login
router.post('/login', (req, res) => {
  const { username, password } = req.body;
  
  if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
    res.json({ success: true, message: 'Login successful' });
  } else {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
});

// Update request status
router.put('/update-status', (req, res) => {
  try {
    const { requestId, status, foundLocation } = req.body;
    
    const requests = readRequests();
    const requestIndex = requests.findIndex(req => req.id === requestId);
    
    if (requestIndex === -1) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    
    requests[requestIndex].status = status;
    if (foundLocation) {
      requests[requestIndex].foundLocation = foundLocation;
    }
    
    writeRequests(requests);
    
    res.json({ 
      success: true, 
      message: 'Status updated successfully',
      request: requests[requestIndex]
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating status' });
  }
});

module.exports = router;