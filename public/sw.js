const CACHE_NAME = 'medcare-assistant-v1';
const urlsToCache = [
  '/',
  '/src/main.tsx',
  '/src/index.css',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
];

// Install event - cache essential resources
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Opened cache');
        return cache.addAll(urlsToCache);
      })
  );
});

// Fetch event - serve from cache when offline
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip cross-origin requests
  if (!event.request.url.startsWith(self.location.origin)) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // Return cached version if available
        if (response) {
          return response;
        }

        // Clone the request because it can only be used once
        const fetchRequest = event.request.clone();

        return fetch(fetchRequest).then((response) => {
          // Check if valid response
          if (!response || response.status !== 200 || response.type !== 'basic') {
            return response;
          }

          // Clone the response because it can only be used once
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then((cache) => {
              cache.put(event.request, responseToCache);
            });

          return response;
        }).catch(() => {
          // Return offline page for navigation requests
          if (event.request.mode === 'navigate') {
            return caches.match('/');
          }
        });
      })
  );
});

// Background sync for medication reminders
self.addEventListener('sync', (event) => {
  if (event.tag === 'medication-reminder') {
    event.waitUntil(processPendingReminders());
  }
  
  if (event.tag === 'voice-command') {
    event.waitUntil(processPendingVoiceCommands());
  }
});

// Push notifications for medication reminders
self.addEventListener('push', (event) => {
  let options = {
    body: 'Time for your medication reminder',
    icon: '/icon-192.png',
    badge: '/badge-72.png',
    tag: 'medication-reminder',
    requireInteraction: true,
    actions: [
      {
        action: 'taken',
        title: 'Mark as Taken',
        icon: '/check-icon.png'
      },
      {
        action: 'snooze',
        title: 'Remind in 15 min',
        icon: '/snooze-icon.png'
      }
    ],
    data: {
      medication: 'Default Medication',
      patient: 'Default Patient'
    }
  };

  if (event.data) {
    try {
      const payload = event.data.json();
      options = {
        ...options,
        body: `Time to take ${payload.medication}`,
        data: payload
      };
    } catch (e) {
      console.error('Error parsing push payload:', e);
    }
  }

  event.waitUntil(
    self.registration.showNotification('Medication Reminder', options)
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'taken') {
    // Send medication taken event to server
    event.waitUntil(
      fetch('/api/medication-logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          medicationId: event.notification.data.medicationId,
          patientId: event.notification.data.patientId,
          status: 'taken',
          takenAt: new Date().toISOString(),
          confirmationMethod: 'push_notification'
        })
      }).catch(error => {
        console.error('Failed to log medication:', error);
        // Store in IndexedDB for retry later
        return storeOfflineMedicationLog(event.notification.data);
      })
    );
  } else if (event.action === 'snooze') {
    // Schedule another notification in 15 minutes
    setTimeout(() => {
      self.registration.showNotification('Medication Reminder (Snoozed)', {
        ...event.notification.options,
        body: `Reminder: Time to take ${event.notification.data.medication}`
      });
    }, 15 * 60 * 1000); // 15 minutes
  } else {
    // Open the app
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

// Process pending medication reminders when back online
async function processPendingReminders() {
  try {
    // Get pending reminders from IndexedDB
    const pendingReminders = await getStoredReminders();
    
    for (const reminder of pendingReminders) {
      await fetch('/api/medication-logs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(reminder)
      });
    }
    
    // Clear processed reminders
    await clearStoredReminders();
  } catch (error) {
    console.error('Error processing pending reminders:', error);
  }
}

// Process pending voice commands when back online
async function processPendingVoiceCommands() {
  try {
    const pendingCommands = await getStoredVoiceCommands();
    
    for (const command of pendingCommands) {
      await fetch('/api/voice/process-command', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify(command)
      });
    }
    
    await clearStoredVoiceCommands();
  } catch (error) {
    console.error('Error processing pending voice commands:', error);
  }
}

// IndexedDB helpers for offline functionality
function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('medcare-offline', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      if (!db.objectStoreNames.contains('reminders')) {
        db.createObjectStore('reminders', { keyPath: 'id', autoIncrement: true });
      }
      
      if (!db.objectStoreNames.contains('voiceCommands')) {
        db.createObjectStore('voiceCommands', { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

async function storeOfflineMedicationLog(data) {
  try {
    const db = await openDB();
    const tx = db.transaction(['reminders'], 'readwrite');
    const store = tx.objectStore('reminders');
    await store.add({
      ...data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Failed to store offline medication log:', error);
  }
}

async function getStoredReminders() {
  try {
    const db = await openDB();
    const tx = db.transaction(['reminders'], 'readonly');
    const store = tx.objectStore('reminders');
    return await store.getAll();
  } catch (error) {
    console.error('Failed to get stored reminders:', error);
    return [];
  }
}

async function clearStoredReminders() {
  try {
    const db = await openDB();
    const tx = db.transaction(['reminders'], 'readwrite');
    const store = tx.objectStore('reminders');
    await store.clear();
  } catch (error) {
    console.error('Failed to clear stored reminders:', error);
  }
}

async function getStoredVoiceCommands() {
  try {
    const db = await openDB();
    const tx = db.transaction(['voiceCommands'], 'readonly');
    const store = tx.objectStore('voiceCommands');
    return await store.getAll();
  } catch (error) {
    console.error('Failed to get stored voice commands:', error);
    return [];
  }
}

async function clearStoredVoiceCommands() {
  try {
    const db = await openDB();
    const tx = db.transaction(['voiceCommands'], 'readwrite');
    const store = tx.objectStore('voiceCommands');
    await store.clear();
  } catch (error) {
    console.error('Failed to clear stored voice commands:', error);
  }
}

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});

// Message handling for real-time updates
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
