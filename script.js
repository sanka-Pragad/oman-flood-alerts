// ====== GLOBAL VARIABLES ======
let map;
let markers = L.markerClusterGroup();
let currentLanguage = 'en';
let userLocation = null;
let selectedRoute = null;
let currentSeverity = null;
let floodReports = [];
let routeLayer = null;

// Severity colors
const SEVERITY_COLORS = {
    'Low': '#4CAF50',
    'Medium': '#FF9800',
    'High': '#F44336',
    'Critical': '#B71C1C'
};

// Oman major cities coordinates
const OMAN_CITIES = {
    'Muscat': [23.5880, 58.3829],
    'Sohar': [24.3640, 56.7464],
    'Salalah': [17.0189, 54.0924],
    'Ibri': [23.2350, 56.4970],
    'Nizwa': [22.9333, 57.5333],
    'Sur': [22.5667, 59.5289]
};

// ====== INITIALIZATION ======
document.addEventListener('DOMContentLoaded', function() {
    initializeMap();
    initializeEventListeners();
    loadMockData();
    updateWeatherWidget();
    updateSystemStatus();
    
    // Check if PWA should be installed
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('service-worker.js')
            .then(() => console.log('Service Worker Registered'))
            .catch(err => console.log('Service Worker Error:', err));
    }
    
    // Request notification permission
    if ('Notification' in window) {
        Notification.requestPermission();
    }
});

// ====== MAP FUNCTIONS ======
function initializeMap() {
    // Initialize map centered on Oman
    map = L.map('floodMap').setView([21.4735, 55.9754], 7);
    
    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 18
    }).addTo(map);
    
    // Add marker cluster group
    map.addLayer(markers);
    
    // Add click event to map for report location
    map.on('click', function(e) {
        if (window.reportModalOpen) {
            document.getElementById('report-lat').value = e.latlng.lat;
            document.getElementById('report-lng').value = e.latlng.lng;
            reverseGeocode(e.latlng);
        }
    });
    
    // Add legend
    addMapLegend();
}

function addMapLegend() {
    const legend = L.control({ position: 'bottomright' });
    
    legend.onAdd = function() {
        const div = L.DomUtil.create('div', 'legend');
        div.innerHTML = `
            <h4>Severity Levels</h4>
            <div><span style="background:${SEVERITY_COLORS.Low}"></span> Low</div>
            <div><span style="background:${SEVERITY_COLORS.Medium}"></span> Medium</div>
            <div><span style="background:${SEVERITY_COLORS.High}"></span> High</div>
            <div><span style="background:${SEVERITY_COLORS.Critical}"></span> Critical</div>
        `;
        return div;
    };
    
    legend.addTo(map);
}

function zoomToOman() {
    map.setView([21.4735, 55.9754], 7);
}

function useMyLocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }
    
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            userLocation = { lat, lng };
            map.setView([lat, lng], 13);
            
            // Add user location marker
            L.marker([lat, lng], {
                icon: L.divIcon({
                    className: 'user-location-marker',
                    html: '<i class="fas fa-user-circle fa-2x text-primary"></i>',
                    iconSize: [30, 30]
                })
            }).addTo(map);
            
            showSuccess('Location updated successfully');
        },
        function(error) {
            showError('Unable to retrieve your location: ' + error.message);
        }
    );
}

// ====== REPORT FUNCTIONS ======
function openReportModal() {
    window.reportModalOpen = true;
    
    // Reset form
    document.getElementById('floodReportForm').reset();
    document.getElementById('photo-preview').innerHTML = '';
    document.getElementById('char-count').textContent = '500';
    document.getElementById('anonymous-report').checked = false;
    
    // Clear severity selection
    document.querySelectorAll('.severity-btn').forEach(btn => btn.classList.remove('active'));
    currentSeverity = null;
    document.getElementById('report-severity').value = '';
    
    // Set default location if user location exists
    if (userLocation) {
        document.getElementById('report-lat').value = userLocation.lat;
        document.getElementById('report-lng').value = userLocation.lng;
        reverseGeocode({ lat: userLocation.lat, lng: userLocation.lng });
    }
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('reportModal'));
    modal.show();
}

function getCurrentLocationForReport() {
    if (!navigator.geolocation) {
        showError('Geolocation not supported');
        return;
    }
    
    navigator.geolocation.getCurrentPosition(
        function(position) {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;
            
            document.getElementById('report-lat').value = lat;
            document.getElementById('report-lng').value = lng;
            reverseGeocode({ lat, lng });
        },
        function(error) {
            showError('Unable to get location: ' + error.message);
        }
    );
}

function reverseGeocode(latlng) {
    // In a real app, you would use a geocoding service
    // For demo, we'll use a simple approximation
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latlng.lat}&lon=${latlng.lng}&zoom=18&addressdetails=1`;
    
    fetch(url)
        .then(response => response.json())
        .then(data => {
            let locationName = 'Unknown Location';
            if (data.address) {
                if (data.address.road) locationName = data.address.road;
                if (data.address.city) locationName += ', ' + data.address.city;
                if (data.address.state) locationName += ', ' + data.address.state;
            }
            document.getElementById('report-location').value = locationName;
        })
        .catch(() => {
            document.getElementById('report-location').value = `Lat: ${latlng.lat.toFixed(4)}, Lng: ${latlng.lng.toFixed(4)}`;
        });
}

// Handle severity button clicks
document.querySelectorAll('.severity-btn').forEach(button => {
    button.addEventListener('click', function() {
        // Remove active class from all buttons
        document.querySelectorAll('.severity-btn').forEach(btn => {
            btn.classList.remove('active');
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-outline-' + getSeverityColorClass(btn.dataset.severity));
        });
        
        // Add active class to clicked button
        this.classList.add('active');
        this.classList.remove('btn-outline-' + getSeverityColorClass(this.dataset.severity));
        this.classList.add('btn-primary');
        
        // Update hidden input
        currentSeverity = this.dataset.severity;
        document.getElementById('report-severity').value = currentSeverity;
    });
});

function getSeverityColorClass(severity) {
    switch(severity) {
        case 'Low': return 'success';
        case 'Medium': return 'warning';
        case 'High': return 'danger';
        case 'Critical': return 'danger';
        default: return 'secondary';
    }
}

// Character count for description
document.getElementById('report-description').addEventListener('input', function() {
    const remaining = 500 - this.value.length;
    document.getElementById('char-count').textContent = remaining;
});

// Photo preview
document.getElementById('report-photo').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    if (!file.type.startsWith('image/')) {
        showError('Please select an image file');
        this.value = '';
        return;
    }
    
    if (file.size > 5 * 1024 * 1024) {
        showError('Image must be less than 5MB');
        this.value = '';
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(event) {
        const preview = document.getElementById('photo-preview');
        preview.innerHTML = `
            <img src="${event.target.result}" alt="Preview" class="img-fluid">
            <button type="button" class="btn btn-sm btn-danger mt-2" onclick="removePhoto()">
                <i class="fas fa-times"></i> Remove
            </button>
        `;
    };
    reader.readAsDataURL(file);
});

function removePhoto() {
    document.getElementById('report-photo').value = '';
    document.getElementById('photo-preview').innerHTML = '';
}

function submitReport() {
    // Validate form
    const lat = document.getElementById('report-lat').value;
    const lng = document.getElementById('report-lng').value;
    const severity = document.getElementById('report-severity').value;
    const description = document.getElementById('report-description').value.trim();
    
    if (!lat || !lng) {
        showError('Please select a location on the map or use your current location');
        return;
    }
    
    if (!severity) {
        showError('Please select a severity level');
        return;
    }
    
    if (!description) {
        showError('Please provide a description');
        return;
    }
    
    // Create report object
    const report = {
        id: Date.now(),
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        severity: severity,
        description: description,
        timestamp: new Date().toISOString(),
        status: 'Pending',
        verified: false,
        anonymous: document.getElementById('anonymous-report').checked
    };
    
    // Handle photo if uploaded
    const photoInput = document.getElementById('report-photo');
    if (photoInput.files.length > 0) {
        const reader = new FileReader();
        reader.onload = function(event) {
            report.photo = event.target.result;
            saveReport(report);
        };
        reader.readAsDataURL(photoInput.files[0]);
    } else {
        saveReport(report);
    }
}

function saveReport(report) {
    // Save to localStorage
    const reports = JSON.parse(localStorage.getItem('floodReports') || '[]');
    reports.unshift(report); // Add to beginning
    localStorage.setItem('floodReports', JSON.stringify(reports.slice(0, 100))); // Keep only last 100
    
    // Add marker to map
    addReportMarker(report);
    
    // Update UI
    updateAlertsList();
    updateRecentReports();
    updateSystemStatus();
    
    // Show success message
    showSuccess('Report submitted successfully! It will be reviewed soon.');
    
    // Send notification to "admin" (console log for demo)
    console.log('New flood report:', report);
    
    // Close modal
    bootstrap.Modal.getInstance(document.getElementById('reportModal')).hide();
    
    // Simulate "verification" after 5 seconds
    setTimeout(() => {
        verifyReport(report.id);
    }, 5000);
}

function verifyReport(reportId) {
    const reports = JSON.parse(localStorage.getItem('floodReports') || '[]');
    const reportIndex = reports.findIndex(r => r.id === reportId);
    
    if (reportIndex !== -1) {
        reports[reportIndex].status = 'Verified';
        reports[reportIndex].verified = true;
        reports[reportIndex].verifiedAt = new Date().toISOString();
        localStorage.setItem('floodReports', JSON.stringify(reports));
        
        // Update marker
        updateMarkers();
        
        // Show notification
        if (Notification.permission === 'granted') {
            new Notification('Flood Report Verified', {
                body: `A flood report has been verified and is now public`,
                icon: 'assets/images/icon-192.png'
            });
        }
    }
}

// ====== ROUTE CALCULATOR ======
function calculateSafeRoute() {
    const start = document.getElementById('startLocation').value;
    const end = document.getElementById('endLocation').value;
    
    if (!start || !end) {
        showError('Please enter both start and destination locations');
        return;
    }
    
    // Clear previous route
    clearRoute();
    
    // In a real app, you would use a routing API
    // For demo, we'll simulate a route
    const startCoords = OMAN_CITIES[start] || [23.5880, 58.3829]; // Default to Muscat
    const endCoords = OMAN_CITIES[end] || [24.3640, 56.7464]; // Default to Sohar
    
    // Simulate route calculation with flood avoidance
    const routeCoordinates = calculateAvoidanceRoute(startCoords, endCoords);
    
    // Draw route on map
    routeLayer = L.polyline(routeCoordinates, {
        color: '#2196F3',
        weight: 4,
        opacity: 0.7,
        dashArray: '10, 10'
    }).addTo(map);
    
    // Add markers for start and end
    L.marker(startCoords, {
        icon: L.divIcon({
            className: 'route-marker',
            html: '<i class="fas fa-map-marker-alt fa-2x text-success"></i>',
            iconSize: [30, 30]
        })
    }).addTo(map).bindPopup('Start: ' + start);
    
    L.marker(endCoords, {
        icon: L.divIcon({
            className: 'route-marker',
            html: '<i class="fas fa-flag-checkered fa-2x text-danger"></i>',
            iconSize: [30, 30]
        })
    }).addTo(map).bindPopup('Destination: ' + end);
    
    // Show route info
    const distance = calculateDistance(routeCoordinates);
    const duration = Math.round(distance / 60 * 60); // 60 km/h average speed
    
    document.getElementById('route-results').innerHTML = `
        <div class="route-option selected">
            <h6>Safe Route via Flood-Free Roads</h6>
            <p><i class="fas fa-road"></i> Distance: ${distance.toFixed(1)} km</p>
            <p><i class="fas fa-clock"></i> Estimated Time: ${duration} minutes</p>
            <p><i class="fas fa-shield-alt"></i> Safety Level: High</p>
            <button class="btn btn-sm btn-success mt-2" onclick="startNavigation()">
                <i class="fas fa-play"></i> Start Navigation
            </button>
        </div>
    `;
    
    // Fit map to show entire route
    const bounds = routeLayer.getBounds();
    map.fitBounds(bounds, { padding: [50, 50] });
    
    showSuccess('Safe route calculated successfully!');
}

function calculateAvoidanceRoute(start, end) {
    // Simple route calculation with avoidance of reported flood areas
    const reports = getFloodReports();
    const floodAreas = reports.filter(r => r.severity === 'High' || r.severity === 'Critical');
    
    // Basic Bézier curve to avoid flood areas
    const midPoint = [
        (start[0] + end[0]) / 2,
        (start[1] + end[1]) / 2
    ];
    
    // If there are flood areas, adjust the route
    if (floodAreas.length > 0) {
        // Find the center of flood areas
        const floodCenter = floodAreas.reduce((acc, report) => {
            return [acc[0] + report.lat, acc[1] + report.lng];
        }, [0, 0]);
        
        floodCenter[0] /= floodAreas.length;
        floodCenter[1] /= floodAreas.length;
        
        // Adjust midpoint away from flood center
        const awayFromFlood = [
            midPoint[0] + (midPoint[0] - floodCenter[0]) * 0.3,
            midPoint[1] + (midPoint[1] - floodCenter[1]) * 0.3
        ];
        
        return [start, awayFromFlood, end];
    }
    
    return [start, midPoint, end];
}

function calculateDistance(coordinates) {
    // Simplified distance calculation (Haversine formula)
    let totalDistance = 0;
    for (let i = 1; i < coordinates.length; i++) {
        const lat1 = coordinates[i-1][0];
        const lon1 = coordinates[i-1][1];
        const lat2 = coordinates[i][0];
        const lon2 = coordinates[i][1];
        
        const R = 6371; // Earth's radius in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
                Math.sin(dLon/2) * Math.sin(dLon/2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        totalDistance += R * c;
    }
    return totalDistance;
}

function clearRoute() {
    if (routeLayer) {
        map.removeLayer(routeLayer);
        routeLayer = null;
    }
    document.getElementById('route-results').innerHTML = '';
    document.getElementById('startLocation').value = '';
    document.getElementById('endLocation').value = '';
}

function startNavigation() {
    showSuccess('Navigation started! Follow the blue route on the map.');
    
    // In a real app, you would use device orientation and GPS
    if ('vibrate' in navigator) {
        navigator.vibrate(200); // Vibrate for 200ms
    }
}

// ====== DATA MANAGEMENT ======
function loadMockData() {
    // Load from localStorage or use mock data
    const savedReports = localStorage.getItem('floodReports');
    
    if (savedReports) {
        floodReports = JSON.parse(savedReports);
    } else {
        // Load initial mock data
        floodReports = MOCK_FLOOD_REPORTS;
        localStorage.setItem('floodReports', JSON.stringify(floodReports));
    }
    
    // Add markers to map
    updateMarkers();
    
    // Update lists
    updateAlertsList();
    updateRecentReports();
}

function updateMarkers() {
    // Clear existing markers
    markers.clearLayers();
    
    // Get severity filters
    const showLow = document.getElementById('filter-low').checked;
    const showMedium = document.getElementById('filter-medium').checked;
    const showHigh = document.getElementById('filter-high').checked;
    
    // Add markers for each report
    floodReports.forEach(report => {
        // Check if this severity should be shown
        if ((report.severity === 'Low' && !showLow) ||
            (report.severity === 'Medium' && !showMedium) ||
            (report.severity === 'High' && !showHigh)) {
            return;
        }
        
        // Create custom icon based on severity
        const icon = L.divIcon({
            className: 'custom-marker',
            html: `
                <div class="marker-container" style="color: ${SEVERITY_COLORS[report.severity]}">
                    <i class="fas fa-water fa-2x"></i>
                    <div class="marker-severity">${report.severity.charAt(0)}</div>
                </div>
            `,
            iconSize: [40, 40],
            iconAnchor: [20, 40]
        });
        
        // Create marker
        const marker = L.marker([report.lat, report.lng], { icon: icon });
        
        // Add popup
        const popupContent = `
            <div class="marker-popup">
                <h5>${report.severity} Severity Flood</h5>
                <p>${report.description}</p>
                <p><small>Reported: ${formatTime(report.timestamp)}</small></p>
                <p><small>Status: <span class="badge bg-${report.verified ? 'success' : 'warning'}">
                    ${report.verified ? 'Verified' : 'Pending'}
                </span></small></p>
                ${report.photo ? `<img src="${report.photo}" alt="Flood photo" style="max-width: 200px; margin-top: 10px;">` : ''}
            </div>
        `;
        
        marker.bindPopup(popupContent);
        
        // Add to cluster group
        markers.addLayer(marker);
    });
}

function updateAlertsList() {
    const container = document.getElementById('alerts-container');
    const verifiedReports = floodReports.filter(r => r.verified);
    
    if (verifiedReports.length === 0) {
        container.innerHTML = `
            <div class="alert alert-info">
                <i class="fas fa-info-circle"></i>
                <span data-i18n="no_active_alerts">No active alerts at this time</span>
            </div>
        `;
        document.getElementById('alert-count').textContent = '0';
        return;
    }
    
    let html = '';
    verifiedReports.slice(0, 10).forEach(report => {
        html += `
            <div class="alert-item ${report.severity.toLowerCase()}" onclick="zoomToReport(${report.lat}, ${report.lng})">
                <div class="d-flex justify-content-between">
                    <strong>${report.severity} Flood</strong>
                    <span class="badge bg-${getSeverityColorClass(report.severity)}">
                        ${report.severity}
                    </span>
                </div>
                <p class="mb-1">${truncateText(report.description, 50)}</p>
                <div class="alert-time">
                    <i class="far fa-clock"></i> ${formatTime(report.timestamp)}
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
    document.getElementById('alert-count').textContent = verifiedReports.length;
}

function updateRecentReports() {
    const container = document.getElementById('reports-container');
    const recentReports = floodReports.slice(0, 5);
    
    if (recentReports.length === 0) {
        container.innerHTML = `
            <div class="text-center text-muted">
                <i class="fas fa-inbox fa-2x mb-2"></i>
                <p data-i18n="no_reports_yet">No reports yet</p>
            </div>
        `;
        return;
    }
    
    let html = '';
    recentReports.forEach(report => {
        html += `
            <div class="recent-report-item" onclick="zoomToReport(${report.lat}, ${report.lng})">
                <div class="d-flex align-items-center">
                    <span class="severity-dot ${report.severity.toLowerCase()}"></span>
                    <div class="ms-2">
                        <strong>${report.severity} Flood</strong>
                        <div class="text-muted small">${formatTime(report.timestamp)}</div>
                    </div>
                    <span class="ms-auto badge bg-${report.verified ? 'success' : 'warning'}">
                        ${report.verified ? '✓' : '...'}
                    </span>
                </div>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function updateSystemStatus() {
    const today = new Date().toDateString();
    const reportsToday = floodReports.filter(r => 
        new Date(r.timestamp).toDateString() === today
    ).length;
    
    document.getElementById('reports-today').textContent = reportsToday;
    document.getElementById('last-updated').textContent = 'Just now';
}

function zoomToReport(lat, lng) {
    map.setView([lat, lng], 14);
    
    // Open popup if there's a marker at this location
    markers.getLayers().forEach(layer => {
        if (layer.getLatLng().lat === lat && layer.getLatLng().lng === lng) {
            layer.openPopup();
        }
    });
}

// ====== WEATHER FUNCTIONS ======
function updateWeatherWidget() {
    // In a real app, you would fetch from a weather API
    // For demo, we'll use mock weather data
    const weather = getMockWeather();
    
    document.getElementById('temperature').textContent = weather.temperature + '°C';
    document.getElementById('weather-desc').textContent = weather.description;
    document.getElementById('rain-chance').innerHTML = `
        <i class="fas fa-tint"></i>
        <span data-i18n="rain_chance">Rain Chance:</span> ${weather.rainChance}%
    `;
    
    const floodRiskElem = document.getElementById('flood-risk');
    floodRiskElem.innerHTML = `
        <i class="fas fa-water"></i>
        <span data-i18n="flood_risk">Flood Risk:</span> 
        <span class="risk-${weather.floodRisk.toLowerCase()}">${weather.floodRisk}</span>
    `;
    
    // Update weather icon
    const iconElem = document.getElementById('weather-icon');
    iconElem.innerHTML = `<i class="fas fa-${weather.icon} fa-3x"></i>`;
}

function getMockWeather() {
    const conditions = [
        { icon: 'sun', description: 'Sunny', temperature: 32, rainChance: 10, floodRisk: 'Low' },
        { icon: 'cloud-sun', description: 'Partly Cloudy', temperature: 30, rainChance: 20, floodRisk: 'Low' },
        { icon: 'cloud', description: 'Cloudy', temperature: 28, rainChance: 40, floodRisk: 'Medium' },
        { icon: 'cloud-rain', description: 'Light Rain', temperature: 26, rainChance: 60, floodRisk: 'High' },
        { icon: 'cloud-showers-heavy', description: 'Heavy Rain', temperature: 24, rainChance: 90, floodRisk: 'Critical' }
    ];
    
    // Return random condition for demo
    return conditions[Math.floor(Math.random() * conditions.length)];
}

// ====== LANGUAGE FUNCTIONS ======
function switchLanguage(lang) {
    currentLanguage = lang;
    
    // Update HTML direction for Arabic
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    
    // Update active button
    document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`lang-${lang}`).classList.add('active');
    
    // Update all translatable elements
    updateTranslations();
}

function updateTranslations() {
    const translations = window.translations[currentLanguage];
    
    // Update elements with data-i18n attribute
    document.querySelectorAll('[data-i18n]').forEach(element => {
        const key = element.getAttribute('data-i18n');
        if (translations[key]) {
            element.textContent = translations[key];
        }
    });
    
    // Update placeholders
    document.querySelectorAll('[data-i18n-placeholder]').forEach(element => {
        const key = element.getAttribute('data-i18n-placeholder');
        if (translations[key]) {
            element.placeholder = translations[key];
        }
    });
    
    // Update titles and other attributes
    document.querySelectorAll('[data-i18n-title]').forEach(element => {
        const key = element.getAttribute('data-i18n-title');
        if (translations[key]) {
            element.title = translations[key];
        }
    });
}

// ====== HELPER FUNCTIONS ======
function formatTime(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    if (diffHours < 24) return `${diffHours} hours ago`;
    if (diffDays < 7) return `${diffDays} days ago`;
    
    return date.toLocaleDateString();
}

function truncateText(text, maxLength) {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
}

function showSuccess(message) {
    document.getElementById('successMessage').textContent = message;
    const toast = new bootstrap.Toast(document.getElementById('successToast'));
    toast.show();
}

function showError(message) {
    document.getElementById('errorMessage').textContent = message;
    const toast = new bootstrap.Toast(document.getElementById('errorToast'));
    toast.show();
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('d-none');
    sidebar.classList.toggle('d-md-block');
}

function showAbout() {
    alert('Oman Flood Alert System\n\nThis is a demonstration system created for educational purposes.\n\nFeatures:\n• Real-time flood reporting\n• Interactive map with alerts\n• Safe route calculation\n• Bilingual support (English/Arabic)\n\nNote: This is a frontend-only demo using mock data.');
}

function showPrivacy() {
    alert('Privacy Policy\n\nThis demo system does not collect or store personal information.\n\nIn a real system, we would:\n1. Only collect necessary information\n2. Encrypt all data\n3. Allow users to delete their data\n4. Never share information without consent');
}

function showTerms() {
    alert('Terms of Use\n\nThis is a demonstration system only.\n\n• Use at your own risk\n• Information is not real\n• Not for actual flood guidance\n• Educational purpose only');
}

// ====== EVENT LISTENERS ======
function initializeEventListeners() {
    // Severity filter checkboxes
    document.getElementById('filter-low').addEventListener('change', updateMarkers);
    document.getElementById('filter-medium').addEventListener('change', updateMarkers);
    document.getElementById('filter-high').addEventListener('change', updateMarkers);
    
    // Notification toggle
    document.getElementById('notification-toggle').addEventListener('change', function() {
        if (this.checked && Notification.permission === 'granted') {
            showSuccess('Notifications enabled');
        }
    });
    
    // Location search
    document.getElementById('locationSearch').addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchLocation(this.value);
        }
    });
    
    // Auto-update every 30 seconds
    setInterval(() => {
        updateSystemStatus();
    }, 30000);
}

function searchLocation(query) {
    if (!query.trim()) return;
    
    // Check if it's an Omani city
    if (OMAN_CITIES[query]) {
        const coords = OMAN_CITIES[query];
        map.setView(coords, 12);
        showSuccess(`Zoomed to ${query}`);
        return;
    }
    
    // Try to geocode using OpenStreetMap
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}+Oman&limit=1`;
    
    fetch(url)
        .then(response => response.json())
        .then(data => {
            if (data.length > 0) {
                const result = data[0];
                map.setView([result.lat, result.lon], 12);
                showSuccess(`Found: ${result.display_name}`);
            } else {
                showError('Location not found');
            }
        })
        .catch(() => {
            showError('Search service unavailable');
        });
}

function getFloodReports() {
    return JSON.parse(localStorage.getItem('floodReports') || '[]');
}

function addReportMarker(report) {
    const icon = L.divIcon({
        className: 'custom-marker',
        html: `
            <div class="marker-container" style="color: ${SEVERITY_COLORS[report.severity]}">
                <i class="fas fa-water fa-2x"></i>
                <div class="marker-severity">${report.severity.charAt(0)}</div>
            </div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 40]
    });
    
    const marker = L.marker([report.lat, report.lng], { icon: icon });
    marker.bindPopup(`
        <div class="marker-popup">
            <h5>${report.severity} Severity Flood</h5>
            <p>${report.description}</p>
            <p><small>Reported: Just now</small></p>
            <p><small>Status: <span class="badge bg-warning">Pending</span></small></p>
        </div>
    `);
    
    markers.addLayer(marker);
}