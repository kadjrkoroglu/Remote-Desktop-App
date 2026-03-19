const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const screenshot = require('screenshot-desktop');
const fs = require('fs');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIO(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 8000;

// Bağlı cihazları sakla
const connectedDevices = {};

// === SOCKET.IO EVENTS ===

io.on('connection', (socket) => {
  console.log(`✅ Yeni bağlantı: ${socket.id}`);

  // PC kendini kaydeder
  socket.on('register_pc', (data) => {
    const deviceId = data.device_id;
    connectedDevices[deviceId] = {
      socket_id: socket.id,
      type: 'pc',
      connected_at: new Date()
    };
    console.log(`📱 PC kaydı: ${deviceId}`);
    
    // Bağlı mobileleri bilgilendir
    io.emit('pc_status', {
      device_id: deviceId,
      status: 'online'
    });
  });

  // Mobile kendini kaydeder
  socket.on('register_mobile', (data) => {
    const deviceId = data.device_id;
    connectedDevices[deviceId] = {
      socket_id: socket.id,
      type: 'mobile',
      connected_at: new Date()
    };
    console.log(`📲 Mobile kaydı: ${deviceId}`);
    
    // Bağlantı state'ini gönder
    const pcDeviceId = data.pc_device_id;
    const isPcOnline = connectedDevices[pcDeviceId] ? true : false;
    
    socket.emit('connection_status', {
      pc_online: isPcOnline
    });
  });

  // Mobile ekran istiyor
  socket.on('get_screen', (data) => {
    const pcDeviceId = data.pc_device_id;
    
    if (!connectedDevices[pcDeviceId]) {
      socket.emit('error', { message: 'PC offline' });
      return;
    }

    const pcSocketId = connectedDevices[pcDeviceId].socket_id;
    
    // PC'ye ekran gönder diye söyle
    io.to(pcSocketId).emit('screen_request', {
      mobile_device_id: data.mobile_device_id
    });
  });

  // PC ekran gönderir
  socket.on('send_screen', (data) => {
    const mobileDeviceId = data.mobile_device_id;
    
    if (!connectedDevices[mobileDeviceId]) {
      return;
    }

    const mobileSocketId = connectedDevices[mobileDeviceId].socket_id;
    
    // Mobile'a ekran gönder
    io.to(mobileSocketId).emit('screen_frame', {
      frame: data.frame, // base64 image
      width: data.width,
      height: data.height
    });
  });

  // Mobile fare tıklama
  socket.on('mouse_click', (data) => {
    const pcDeviceId = data.pc_device_id;
    
    if (!connectedDevices[pcDeviceId]) {
      return;
    }

    const pcSocketId = connectedDevices[pcDeviceId].socket_id;
    
    // PC'ye tıklama komutunu gönder
    io.to(pcSocketId).emit('mouse_click', {
      x: data.x,
      y: data.y,
      button: data.button || 'left'
    });
  });

  // Mobile klavye giriş
  socket.on('keyboard_input', (data) => {
    const pcDeviceId = data.pc_device_id;
    
    if (!connectedDevices[pcDeviceId]) {
      return;
    }

    const pcSocketId = connectedDevices[pcDeviceId].socket_id;
    
    // PC'ye klavye komutunu gönder
    io.to(pcSocketId).emit('keyboard_input', {
      key: data.key,
      text: data.text
    });
  });

  // Mobile fare hareketi
  socket.on('mouse_move', (data) => {
    const pcDeviceId = data.pc_device_id;
    
    if (!connectedDevices[pcDeviceId]) {
      return;
    }

    const pcSocketId = connectedDevices[pcDeviceId].socket_id;
    
    io.to(pcSocketId).emit('mouse_move', {
      x: data.x,
      y: data.y
    });
  });

  // Bağlantı koputu
  socket.on('disconnect', () => {
    // Bağlantısı kesilen cihazı bul ve sil
    let disconnectedDeviceId = null;
    for (const [deviceId, device] of Object.entries(connectedDevices)) {
      if (device.socket_id === socket.id) {
        disconnectedDeviceId = deviceId;
        break;
      }
    }

    if (disconnectedDeviceId) {
      const deviceType = connectedDevices[disconnectedDeviceId].type;
      delete connectedDevices[disconnectedDeviceId];
      console.log(`❌ ${deviceType} bağlantısı kesildi: ${disconnectedDeviceId}`);
      
      // Diğer cihazlara bildir
      io.emit('device_disconnected', {
        device_id: disconnectedDeviceId,
        type: deviceType
      });
    }
  });
});

// === EXPRESS ROUTES ===

app.get('/', (req, res) => {
  res.send({
    message: 'Remote Desktop Server çalışıyor',
    devices: connectedDevices
  });
});

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date(),
    connected_devices: Object.keys(connectedDevices).length
  });
});

// === SERVER START ===

server.listen(PORT, () => {
  console.log(`🚀 Server başladı: http://localhost:${PORT}`);
  console.log(`📡 Socket.IO dinliyor...`);
});
