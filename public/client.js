// EmailJS Configuration
const EMAILJS_PUBLIC_KEY = "l045bu6RiGy4IVFQX";
const EMAILJS_SERVICE_ID = "service_1acenli";  
const EMAILJS_TEMPLATE_ID = "template_gezb5hj";

// Initialize EmailJS
(function() {
    if (EMAILJS_PUBLIC_KEY) {
        emailjs.init(EMAILJS_PUBLIC_KEY);
        console.log('✅ EmailJS initialized');
    }
})();

// DOM Ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 YU Claimed Client Loaded');
    initDarkMode();
    initFileUpload();
    setupForms();
});

// Dark Mode
function initDarkMode() {
    const darkModeToggle = document.getElementById('darkModeToggle');
    const darkModeState = localStorage.getItem('darkMode') === 'true';
    
    if (darkModeState) {
        document.body.classList.add('dark-mode');
    }
    
    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', function() {
            document.body.classList.toggle('dark-mode');
            localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
        });
    }
}

// File Upload
function initFileUpload() {
    const fileInput = document.getElementById('fileUpload');
    const fileNameDisplay = document.getElementById('fileName');
    
    if (fileInput && fileNameDisplay) {
        fileInput.addEventListener('change', function(e) {
            if (this.files && this.files[0]) {
                const file = this.files[0];
                fileNameDisplay.textContent = `Selected file: ${file.name}`;
                fileNameDisplay.classList.add('show');
            } else {
                fileNameDisplay.classList.remove('show');
            }
        });
    }
}

// Email sending function using EmailJS
async function sendFoundNotification(request, foundLocation) {
    console.log('📧 Sending email to:', request.email);
    
    try {
        const templateParams = {
            to_email: request.email,
            to_name: request.name,
            item_name: request.item_name || request.itemName,
            found_location: foundLocation,
            request_id: request.id,
            from_name: "YU Claimed",
            reply_to: "noreply@yu.edu.sa"
        };

        console.log('📧 EmailJS template params:', templateParams);

        const result = await emailjs.send(
            EMAILJS_SERVICE_ID,
            EMAILJS_TEMPLATE_ID,
            templateParams
        );
        
        console.log('✅ Email sent successfully:', result);
        alert(`✅ Email notification sent to: ${request.email}`);
        return true;
    } catch (error) {
        console.error('❌ Email sending failed:', error);
        
        // Show detailed error information
        if (error.text) {
            alert(`❌ Failed to send email: ${error.text}`);
        } else {
            alert('❌ Failed to send email notification. Please check console for details.');
        }
        return false;
    }
}

// Form Submissions
function setupForms() {
    // New Request Form
    const requestForm = document.getElementById('requestForm');
    if (requestForm) {
        requestForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const submitBtn = this.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting...';
            submitBtn.disabled = true;
            
            const formData = new FormData();
            formData.append('name', document.getElementById('name').value);
            formData.append('itemName', document.getElementById('itemName').value);
            formData.append('description', document.getElementById('description').value);
            formData.append('location', document.getElementById('location').value);
            formData.append('date', document.getElementById('date').value);
            formData.append('email', document.getElementById('email').value);
            
            // Add file if selected
            const fileInput = document.getElementById('fileUpload');
            if (fileInput.files[0]) {
                formData.append('fileUpload', fileInput.files[0]);
            }
            
            try {
                const response = await fetch('/api/requests/submit', {
                    method: 'POST',
                    body: formData
                });
                
                const result = await response.json();
                
                if (result.success) {
                    showRequestId(result.requestId);
                    requestForm.reset();
                    document.getElementById('fileName')?.classList.remove('show');
                } else {
                    alert('Error: ' + result.message);
                }
            } catch (error) {
                console.error('Submit error:', error);
                alert('Error submitting request. Please try again.');
            } finally {
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }
    
    // Status Check Form
    const statusForm = document.getElementById('statusForm');
    if (statusForm) {
        statusForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const requestId = document.getElementById('requestId').value.trim();
            if (!requestId) {
                alert('Please enter a request ID');
                return;
            }
            
            const searchBtn = this.querySelector('button[type="submit"]');
            const originalText = searchBtn.innerHTML;
            searchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Searching...';
            searchBtn.disabled = true;
            
            try {
                const response = await fetch(`/api/requests/${requestId}`);
                const result = await response.json();
                
                const requestDetails = document.getElementById('requestDetails');
                
                if (result.success) {
                    displayRequestDetails(result.request, requestDetails);
                } else {
                    requestDetails.innerHTML = `
                        <div style="text-align: center; padding: 20px;">
                            <h3>Request Not Found</h3>
                            <p>No request found with ID: ${requestId}</p>
                        </div>
                    `;
                    requestDetails.style.display = 'block';
                }
            } catch (error) {
                console.error('Search error:', error);
                alert('Error searching for request.');
            } finally {
                searchBtn.innerHTML = originalText;
                searchBtn.disabled = false;
            }
        });
    }
    
    // Admin Login Form
    const adminLoginForm = document.getElementById('adminLoginForm');
    if (adminLoginForm) {
        adminLoginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const username = document.getElementById('adminUsername').value;
            const password = document.getElementById('adminPassword').value;
            
            try {
                const response = await fetch('/api/admin/login', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({ username, password })
                });
                
                const result = await response.json();
                
                if (result.success) {
                    window.location.href = '/admin-dashboard';
                } else {
                    alert('Invalid username or password');
                }
            } catch (error) {
                console.error('Login error:', error);
                alert('Login error. Please try again.');
            }
        });
    }
    
    // Admin Dashboard
    if (window.location.pathname.includes('admin-dashboard')) {
        initAdminDashboard();
    }
}

// Show Request ID after submission
function showRequestId(requestId) {
    const display = document.getElementById('requestIdDisplay');
    if (display) {
        display.innerHTML = `
            <h3>Request Submitted Successfully!</h3>
            <p>Your request ID is:</p>
            <div class="request-id">${requestId}</div>
            <div style="margin: 15px 0;">
                <button class="btn copy-request-id" onclick="copyRequestId('${requestId}')" style="background: #17a2b8;">
                    <i class="fas fa-copy"></i> Copy ID to Clipboard
                </button>
            </div>
            <p>Please save this ID to check your request status later.</p>
            <a href="/request-status" class="btn">Check Status</a>
        `;
        display.style.display = 'block';
    }
}

// Copy Request ID
function copyRequestId(requestId) {
    navigator.clipboard.writeText(requestId).then(function() {
        const copyBtn = document.querySelector('.copy-request-id');
        if (copyBtn) {
            const originalText = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
            copyBtn.style.background = '#28a745';
            
            setTimeout(() => {
                copyBtn.innerHTML = originalText;
                copyBtn.style.background = '#17a2b8';
            }, 2000);
        }
    }).catch(function(err) {
        alert('Failed to copy to clipboard. Please manually copy the ID.');
    });
}

// Display Request Details
function displayRequestDetails(request, container) {
    const foundLocation = request.found_location;
    
    let collectionMessage = '';
    if (request.status === 'found' && foundLocation) {
        collectionMessage = `
            <div class="collection-message">
                <h3 style="color: #28a745; text-align: center; margin: 20px 0;">
                    <i class="fas fa-check-circle"></i> Your item has been found!
                </h3>
                <div class="collection-instruction">
                    <p style="text-align: center; font-size: 1.2rem; font-weight: bold; color: #d69b61;">
                        Please collect it from: ${foundLocation}
                    </p>
                    <p style="text-align: center; margin-top: 10px;">
                        An email notification has been sent to your registered email address.
                    </p>
                </div>
            </div>
        `;
    }
    
    let fileSection = '';
    if (request.file_url) {
        fileSection = `
            <tr>
                <th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Uploaded File:</th>
                <td style="padding: 10px; border-bottom: 1px solid #ddd;">
                    <a href="${request.file_url}" target="_blank" class="btn-outline">
                        <i class="fas fa-download"></i> Download File
                    </a>
                </td>
            </tr>
        `;
    }

    container.innerHTML = `
        ${collectionMessage}
        <h3>Request Details</h3>
        <table style="width: 100%; border-collapse: collapse;">
            <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Request ID:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.id}</td></tr>
            <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Name:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.name}</td></tr>
            <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Item:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.item_name}</td></tr>
            <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Description:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.description}</td></tr>
            <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Location:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${request.location}</td></tr>
            <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Date Lost:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;">${new Date(request.date_lost).toLocaleDateString()}</td></tr>
            ${fileSection}
            <tr><th style="text-align: left; padding: 10px; border-bottom: 1px solid #ddd;">Status:</th><td style="padding: 10px; border-bottom: 1px solid #ddd;"><span class="status-badge status-${request.status}">${request.status}</span></td></tr>
            <tr><th style="text-align: left; padding: 10px;">Date Reported:</th><td style="padding: 10px;">${new Date(request.created_at).toLocaleDateString()}</td></tr>
        </table>
    `;
    container.style.display = 'block';
}

// ==================== ADMIN DASHBOARD FIXES ====================

// Admin Dashboard Functions - FIXED VERSION
async function initAdminDashboard() {
    console.log('🛠️ Initializing Admin Dashboard...');
    await loadDashboardRequests();
    setupRequestInteractions();
}

async function loadDashboardRequests() {
    try {
        const response = await fetch('/api/requests');
        const result = await response.json();
        
        if (result.success) {
            const requests = result.requests;
            console.log('📋 Total requests loaded:', requests.length);
            
            // Group requests by date
            const groupedRequests = groupRequestsByDate(requests);
            
            // Clear existing content
            const todayContainer = document.getElementById('todayRequests');
            const yesterdayContainer = document.getElementById('yesterdayRequests');
            
            todayContainer.innerHTML = '';
            yesterdayContainer.innerHTML = '';
            
            // Remove existing older requests container if it exists
            const existingOlderContainer = document.getElementById('olderRequestsContainer');
            if (existingOlderContainer) {
                existingOlderContainer.remove();
            }
            
            // Display today's requests
            if (groupedRequests.today && groupedRequests.today.length > 0) {
                todayContainer.innerHTML = groupedRequests.today.map(request => createRequestItem(request)).join('');
            } else {
                todayContainer.innerHTML = '<div class="request-item">No requests today</div>';
            }
            
            // Display yesterday's requests
            if (groupedRequests.yesterday && groupedRequests.yesterday.length > 0) {
                yesterdayContainer.innerHTML = groupedRequests.yesterday.map(request => createRequestItem(request)).join('');
            } else {
                yesterdayContainer.innerHTML = '<div class="request-item">No requests yesterday</div>';
            }
            
            // Display older requests
            displayOlderRequests(groupedRequests.older);
            
            // Load first request details if available
            if (requests.length > 0) {
                const firstRequest = document.querySelector('.request-item');
                if (firstRequest) {
                    firstRequest.classList.add('active');
                    const requestId = firstRequest.getAttribute('data-request-id');
                    loadRequestDetailsById(requestId);
                }
            }
        }
    } catch (error) {
        console.error('Error loading dashboard:', error);
        alert('Error loading requests. Please check console for details.');
    }
}

function groupRequestsByDate(requests) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const grouped = {
        today: [],
        yesterday: [],
        older: []
    };
    
    requests.forEach(request => {
        const requestDate = new Date(request.created_at);
        requestDate.setHours(0, 0, 0, 0);
        
        if (requestDate.getTime() === today.getTime()) {
            grouped.today.push(request);
        } else if (requestDate.getTime() === yesterday.getTime()) {
            grouped.yesterday.push(request);
        } else {
            grouped.older.push(request);
        }
    });
    
    return grouped;
}

function displayOlderRequests(olderRequests) {
    if (!olderRequests || olderRequests.length === 0) {
        return;
    }
    
    const dashboardSection = document.querySelector('.dashboard-section');
    const viewMoreSection = document.querySelector('.view-more');
    
    // Create container for older requests
    const olderRequestsContainer = document.createElement('div');
    olderRequestsContainer.id = 'olderRequestsContainer';
    
    // Insert before the "View More" section
    if (viewMoreSection) {
        dashboardSection.insertBefore(olderRequestsContainer, viewMoreSection);
    } else {
        dashboardSection.appendChild(olderRequestsContainer);
    }
    
    // Group older requests by date
    const dateGroups = {};
    olderRequests.forEach(request => {
        const requestDate = new Date(request.created_at).toLocaleDateString('en-GB', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
        
        if (!dateGroups[requestDate]) {
            dateGroups[requestDate] = [];
        }
        dateGroups[requestDate].push(request);
    });
    
    // Sort dates in descending order (newest first)
    const sortedDates = Object.keys(dateGroups).sort((a, b) => {
        return new Date(b.split('/').reverse().join('-')) - new Date(a.split('/').reverse().join('-'));
    });
    
    // Create sections for each date group
    sortedDates.forEach(date => {
        const sectionHeader = document.createElement('div');
        sectionHeader.className = 'section-header';
        sectionHeader.innerHTML = `
            <div class="date-filter">
                <span>${date}</span>
                <div class="divider"></div>
            </div>
        `;
        
        const requestsList = document.createElement('div');
        requestsList.className = 'requests-list';
        requestsList.innerHTML = dateGroups[date].map(request => createRequestItem(request)).join('');
        
        olderRequestsContainer.appendChild(sectionHeader);
        olderRequestsContainer.appendChild(requestsList);
    });
}

function createRequestItem(request) {
    const statusClass = `status-${request.status}`;
    const formattedDate = new Date(request.date_lost || request.date).toLocaleDateString('en-GB');
    
    return `
        <div class="request-item" data-request-id="${request.id}">
            <div class="request-main-info">
                <div class="request-name-item">
                    <span class="name">${request.name}</span>
                    <span class="item">${request.item_name || request.itemName}</span>
                </div>
                <span class="status-badge ${statusClass}">${request.status}</span>
            </div>
            <div class="request-date">Date Lost: ${formattedDate}</div>
            ${request.found_location ? `<div class="found-location">Found at: ${request.found_location}</div>` : ''}
        </div>
    `;
}

async function loadRequestDetailsById(requestId) {
    try {
        const response = await fetch(`/api/requests/${requestId}`);
        const result = await response.json();
        
        if (result.success) {
            loadRequestDetail(result.request);
        } else {
            console.error('Failed to load request details');
        }
    } catch (error) {
        console.error('Error loading request details:', error);
    }
}

function loadRequestDetail(request) {
    console.log('📱 Loading request details for:', request.id);
    
    // Use created_at if date is not available
    const requestDate = request.created_at || new Date().toISOString();
    document.getElementById('detailRequestDate').textContent = new Date(requestDate).toLocaleDateString('en-GB');
    document.getElementById('detailName').textContent = request.name;
    document.getElementById('detailStatus').textContent = request.status;
    document.getElementById('detailStatus').className = `status-badge status-${request.status}`;
    document.getElementById('detailItem').textContent = request.item_name || request.itemName;
    document.getElementById('detailDateLost').textContent = new Date(request.date_lost || request.date).toLocaleDateString('en-GB');
    document.getElementById('detailEmail').textContent = request.email;
    document.getElementById('detailLastSeen').textContent = request.location;
    document.getElementById('detailDescription').textContent = request.description;
    
    const foundLocationElement = document.getElementById('detailFoundLocation');
    if (foundLocationElement) {
        if (request.found_location) {
            foundLocationElement.innerHTML = `<strong>Collection Point:</strong> ${request.found_location}`;
            foundLocationElement.style.display = 'block';
        } else {
            foundLocationElement.style.display = 'none';
        }
    }
    
    const viewFileBtn = document.getElementById('viewUploadedFile');
    if (viewFileBtn) {
        if (request.file_url) {
            viewFileBtn.innerHTML = '<i class="fas fa-file-image"></i> View Uploaded File';
            viewFileBtn.onclick = () => window.open(request.file_url, '_blank');
            viewFileBtn.disabled = false;
        } else {
            viewFileBtn.innerHTML = '<i class="fas fa-file"></i> No File Uploaded';
            viewFileBtn.disabled = true;
        }
    }

    // Show control section on mobile
    const controlSection = document.querySelector('.control-section');
    if (controlSection && window.innerWidth <= 768) {
        console.log('📱 Showing control section on mobile');
        controlSection.classList.add('mobile-visible');
        
        // Scroll to the control section on mobile
        setTimeout(() => {
            controlSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    }
}

function setupRequestInteractions() {
    console.log('🛠️ Setting up request interactions...');
    
    // Click handler for request items
    document.addEventListener('click', async function(e) {
        const requestItem = e.target.closest('.request-item');
        if (requestItem) {
            console.log('📱 Request item clicked:', requestItem);
            
            const requestId = requestItem.getAttribute('data-request-id');
            
            // Remove active class from all requests
            document.querySelectorAll('.request-item').forEach(item => {
                item.classList.remove('active');
            });
            
            // Add active class to clicked request
            requestItem.classList.add('active');
            
            // Load the request details
            await loadRequestDetailsById(requestId);
        }
    });
    
    // Mark as Found button
    document.getElementById('markAsFound')?.addEventListener('click', function() {
        const activeRequest = document.querySelector('.request-item.active');
        if (activeRequest) {
            const requestId = activeRequest.getAttribute('data-request-id');
            const modal = document.getElementById('foundLocationModal');
            modal.setAttribute('data-request-id', requestId);
            modal.style.display = 'flex';
        }
    });
    
    // Close Request button
    document.getElementById('closeRequest')?.addEventListener('click', async function() {
        const activeRequest = document.querySelector('.request-item.active');
        if (activeRequest) {
            const requestId = activeRequest.getAttribute('data-request-id');
            await updateRequestStatus(requestId, 'closed');
        }
    });

    // Close detail view on mobile
    document.getElementById('closeDetail')?.addEventListener('click', function() {
        const controlSection = document.querySelector('.control-section');
        if (controlSection) {
            controlSection.classList.remove('mobile-visible');
            
            // Scroll back to top on mobile
            if (window.innerWidth <= 768) {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }
    });
    
    setupFoundLocationModal();
}

function setupFoundLocationModal() {
    const modal = document.getElementById('foundLocationModal');
    const closeBtn = modal?.querySelector('.modal-close');
    const confirmBtn = document.getElementById('confirmFoundLocation');
    const cancelBtn = document.getElementById('cancelFoundLocation');
    
    closeBtn?.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    cancelBtn?.addEventListener('click', () => {
        modal.style.display = 'none';
    });
    
    confirmBtn?.addEventListener('click', async () => {
        const locationSelect = document.getElementById('foundLocationSelect');
        const selectedLocation = locationSelect.value;
        const requestId = modal.getAttribute('data-request-id');
        
        if (selectedLocation && requestId) {
            await updateRequestStatus(requestId, 'found', selectedLocation);
            modal.style.display = 'none';
            locationSelect.value = '';
        } else {
            alert('Please select a location where the item was found.');
        }
    });
    
    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

async function updateRequestStatus(requestId, status, foundLocation = null) {
    try {
        const response = await fetch('/api/admin/update-status', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ 
                requestId, 
                status, 
                foundLocation 
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            await loadDashboardRequests();
            const activeRequest = document.querySelector('.request-item.active');
            if (activeRequest && activeRequest.getAttribute('data-request-id') === requestId) {
                loadRequestDetail(result.request);
            }
            
            // Send email notification if item is found
            if (status === 'found' && foundLocation) {
                await sendFoundNotification(result.request, foundLocation);
            }
            
            if (status === 'found') {
                // Email notification handled above
            } else {
                alert('Status updated successfully!');
            }
        } else {
            alert('Error updating status: ' + result.message);
        }
    } catch (error) {
        console.error('Update error:', error);
        alert('Error updating status. Please try again.');
    }
}

function loadMoreRequests() {
    alert('All requests are now displayed in the dashboard.');
}

// Make functions available globally
window.copyRequestId = copyRequestId;
window.loadMoreRequests = loadMoreRequests;