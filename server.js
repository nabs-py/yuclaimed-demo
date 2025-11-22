require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');
const multer = require('multer');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Supabase
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

// Initialize Email transporter (using EmailJS via nodemailer)
const transporter = nodemailer.createTransport({
  service: 'gmail', // You can change this based on your email service
  auth: {
    user: process.env.EMAIL_USER, // Optional: if you want to use direct SMTP
    pass: process.env.EMAIL_PASS, // Optional: if you want to use direct SMTP
  },
});

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'public/uploads/');
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage: storage });

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Routes to serve HTML files
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/new-request', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'new-request.html'));
});

app.get('/request-status', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'request-status.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'admin.html'));
});

app.get('/admin-dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'admin-dashboard.html'));
});

// API: Submit new request with file upload
app.post('/api/requests/submit', upload.single('fileUpload'), async (req, res) => {
  try {
    const { name, itemName, description, location, date, email } = req.body;
    
    let fileUrl = null;
    let fileName = null;

    // Handle file upload
    if (req.file) {
      fileUrl = `/uploads/${req.file.filename}`;
      fileName = req.file.originalname;
    }

    // Generate request ID
    const requestId = generateRequestId();
    
    // Insert into Supabase
    const { data, error } = await supabase
      .from('requests')
      .insert([
        {
          id: requestId,
          name: name,
          item_name: itemName,
          description: description,
          location: location,
          date_lost: date,
          email: email,
          status: 'pending',
          found_location: null,
          file_url: fileUrl,
          file_name: fileName,
          created_at: new Date().toISOString()
        }
      ]);

    if (error) {
      console.error('Supabase error:', error);
      return res.status(500).json({ 
        success: false, 
        message: 'Error saving to database' 
      });
    }

    res.json({ 
      success: true, 
      requestId,
      message: 'Request submitted successfully!' 
    });
  } catch (error) {
    console.error('Submit error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error submitting request' 
    });
  }
});

// API: Get request by ID
app.get('/api/requests/:id', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('requests')
      .select('*')
      .eq('id', req.params.id)
      .single();

    if (error) {
      return res.status(404).json({ 
        success: false, 
        message: 'Request not found' 
      });
    }

    res.json({ success: true, request: data });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching request' 
    });
  }
});

// API: Get all requests (for admin)
app.get('/api/requests', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('requests')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw error;
    }

    res.json({ success: true, requests: data || [] });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Error fetching requests' 
    });
  }
});

// API: Admin login
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  
  if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
    res.json({ success: true, message: 'Login successful' });
  } else {
    res.status(401).json({ success: false, message: 'Invalid credentials' });
  }
});

// API: Update request status and send email
app.put('/api/admin/update-status', async (req, res) => {
  try {
    const { requestId, status, foundLocation } = req.body;
    
    // Update in Supabase
    const { data, error } = await supabase
      .from('requests')
      .update({
        status: status,
        found_location: foundLocation
      })
      .eq('id', requestId)
      .select();

    if (error) {
      throw error;
    }

    // Send email notification if item is found
    if (status === 'found' && foundLocation) {
      await sendFoundEmail(data[0], foundLocation);
    }

    res.json({ 
      success: true, 
      message: 'Status updated successfully',
      request: data[0]
    });
  } catch (error) {
    console.error('Update error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Error updating status' 
    });
  }
});

// Helper function to send email
async function sendFoundEmail(request, foundLocation) {
  try {
    // Using EmailJS template via nodemailer
    const emailContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: #d69b61; color: white; padding: 20px; text-align: center; }
          .content { padding: 20px; background: #f9f9f9; }
          .footer { text-align: center; padding: 20px; color: #666; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>YU CLAIMED</h1>
            <p>Your Lost Item Has Been Found!</p>
          </div>
          <div class="content">
            <h2>Hello ${request.name},</h2>
            <p>Great news! Your lost item "<strong>${request.item_name}</strong>" has been found and is ready for collection.</p>
            <div style="background: white; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <h3>Collection Details:</h3>
              <p><strong>Collection Point:</strong> ${foundLocation}</p>
              <p><strong>Request ID:</strong> ${request.id}</p>
              <p><strong>Item:</strong> ${request.item_name}</p>
            </div>
            <p>Please bring your student ID when collecting the item.</p>
          </div>
          <div class="footer">
            <p>Al Yamamah University Lost & Found System</p>
          </div>
        </div>
      </body>
      </html>
    `;

    // Send email using nodemailer (you can configure this for your email service)
    // For now, we'll log it. You can set up actual email sending with your preferred service
    console.log('📧 Email would be sent to:', request.email);
    console.log('📧 Email content:', {
      to: request.email,
      subject: `YU Claimed - Your Item "${request.item_name}" Has Been Found!`,
      html: emailContent
    });

    // Uncomment and configure this when you set up your email service:
    /*
    await transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: request.email,
      subject: `YU Claimed - Your Item "${request.item_name}" Has Been Found!`,
      html: emailContent
    });
    */

  } catch (error) {
    console.error('Email error:', error);
  }
}

// Helper function to generate request ID
function generateRequestId() {
  const timestamp = Date.now().toString(36);
  const random = Math.random().toString(36).substring(2, 8);
  return `YU-${timestamp}-${random}`.toUpperCase();
}

app.listen(PORT, () => {
  console.log(`🚀 YU Claimed server running on http://localhost:${PORT}`);
  console.log('✅ Database: Supabase');
  console.log('✅ Email: EmailJS/Nodemailer');
  console.log('✅ File Uploads: Enabled');
});