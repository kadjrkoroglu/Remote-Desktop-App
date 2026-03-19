const io = require('socket.io-client');
const screenshot = require('screenshot-desktop');
const fs = require('fs');

// Ayarlar
const SERVER_URL = 'http://localhost:8000'; // Cloudflare Tunnel URL'e değiştir
const DEVICE_ID = 'pc_001';
const SCREEN_QUALITY = 60; // JPEG kalitesi (1-100)

let socket;
let screenshotInterval;
let lastScreenshot = null;

// === SOCKET.IO BAĞLANTISI ===

function connectToServer() {
  socket = io(SERVER_URL, {
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: 5
  });

  socket.on('connect', () => {
    console.log('✅ Sunucuya bağlandı');
    
    // Kendini kaydet
    socket.emit('register_pc', {
      device_id: DEVICE_ID
    });

    // Ekran göndermeye başla
    startSendingScreens();
  });

  socket.on('screen_request', (data) => {
    console.log('📸 Ekran isteniyor...');
    sendScreenshot();
  });

  socket.on('disconnect', () => {
    console.log('❌ Sunucudan bağlantı kesildi');
    stopSendingScreens();
  });

  socket.on('error', (error) => {
    console.error('Socket hatası:', error);
  });
}

// === EKRAN YAKALAMA ===

async function sendScreenshot() {
  try {
    const img = await screenshot();
    const base64 = img.toString('base64');

    // Eğer ekran değişmediyse gönderme
    if (lastScreenshot === base64) {
      return;
    }

    lastScreenshot = base64;

    socket.emit('send_screen', {
      mobile_device_id: 'mobile_001',
      frame: base64,
      width: 1920,
      height: 1080
    });

    console.log('📸 Ekran gönderildi');
  } catch (error) {
    console.error('Ekran yakalama hatası:', error.message);
  }
}

function startSendingScreens() {
  // Her 100ms'de ekran gönder (10 FPS)
  screenshotInterval = setInterval(() => {
    sendScreenshot();
  }, 100);
  
  console.log('📡 Ekran gönderimi başladı');
}

function stopSendingScreens() {
  if (screenshotInterval) {
    clearInterval(screenshotInterval);
    console.log('🛑 Ekran gönderimi durduruldu');
  }
}

// === BAŞLAT ===

console.log('🚀 PC Client başlıyor...');
connectToServer();

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Kapatılıyor...');
  stopSendingScreens();
  socket.disconnect();
  process.exit(0);
});