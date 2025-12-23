// Mock flood reports for demonstration
const MOCK_FLOOD_REPORTS = [
    {
        id: 1,
        lat: 23.6150,
        lng: 58.5900,
        severity: 'High',
        description: 'Major flooding on Sultan Qaboos Street near Al Khuwair. Water level approximately 1 meter.',
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
        status: 'Verified',
        verified: true,
        verifiedAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
        anonymous: false
    },
    {
        id: 2,
        lat: 23.5800,
        lng: 58.3800,
        severity: 'Medium',
        description: 'Water accumulation on road near Oman Avenues Mall. Cars slowing down.',
        timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(), // 4 hours ago
        status: 'Verified',
        verified: true,
        verifiedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
        anonymous: true
    },
    {
        id: 3,
        lat: 23.6200,
        lng: 58.4200,
        severity: 'Low',
        description: 'Minor water on side of road in Ruwi area. Passable with caution.',
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(), // 1 hour ago
        status: 'Verified',
        verified: true,
        verifiedAt: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
        anonymous: false
    },
    {
        id: 4,
        lat: 24.3700,
        lng: 56.7400,
        severity: 'Critical',
        description: 'Severe flooding in Sohar industrial area. Road completely impassable.',
        timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // 6 hours ago
        status: 'Verified',
        verified: true,
        verifiedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        anonymous: false
    },
    {
        id: 5,
        lat: 17.0200,
        lng: 54.0900,
        severity: 'High',
        description: 'Flooding near Salalah beach road. Avoid area during high tide.',
        timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(), // 8 hours ago
        status: 'Verified',
        verified: true,
        verifiedAt: new Date(Date.now() - 7 * 60 * 60 * 1000).toISOString(),
        anonymous: true
    },
    {
        id: 6,
        lat: 23.2400,
        lng: 56.5000,
        severity: 'Medium',
        description: 'Water crossing road in Ibri. Drive slowly through standing water.',
        timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(), // 3 hours ago
        status: 'Pending',
        verified: false,
        anonymous: false
    },
    {
        id: 7,
        lat: 22.9400,
        lng: 57.5300,
        severity: 'Low',
        description: 'Damp road surface in Nizwa. No standing water.',
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString(), // 30 minutes ago
        status: 'Pending',
        verified: false,
        anonymous: true
    },
    {
        id: 8,
        lat: 23.5950,
        lng: 58.4000,
        severity: 'High',
        description: 'Flood warning: Al Ghubrah area experiencing rapid water accumulation.',
        timestamp: new Date().toISOString(), // Just now
        status: 'Pending',
        verified: false,
        anonymous: false
    }
];

// Translations object (partial - will be loaded from separate files)
window.translations = {
    en: {
        // Will be loaded from en.js
    },
    ar: {
        // Will be loaded from ar.js
    }
};