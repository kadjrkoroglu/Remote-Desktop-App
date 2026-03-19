import 'package:flutter/material.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'dart:convert';
import 'dart:typed_data';

void main() {
  runApp(const RemoteDesktopApp());
}

class RemoteDesktopApp extends StatelessWidget {
  const RemoteDesktopApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Uzak Masaüstü',
      theme: ThemeData(primarySwatch: Colors.blue, useMaterial3: true),
      home: const RemoteDesktopScreen(),
    );
  }
}

class RemoteDesktopScreen extends StatefulWidget {
  const RemoteDesktopScreen({super.key});

  @override
  State<RemoteDesktopScreen> createState() => _RemoteDesktopScreenState();
}

class _RemoteDesktopScreenState extends State<RemoteDesktopScreen> {
  late IO.Socket socket;
  Uint8List? screenImage;
  bool isConnected = false;
  bool isPCOnline = false;
  String statusMessage = 'Bağlanıyor...';

  final String serverUrl = 'http://10.0.2.2:8000'; // Cloudflare URL'e değiştir
  final String mobileDeviceId = 'mobile_001';
  final String pcDeviceId = 'pc_001';

  @override
  void initState() {
    super.initState();
    _initializeSocket();
  }

  void _initializeSocket() {
    socket = IO.io(
      serverUrl,
      IO.OptionBuilder()
          .setTransports(['websocket'])
          .disableAutoConnect()
          .build(),
    );

    // Bağlantı başarılı
    socket.on('connect', (_) {
      setState(() {
        isConnected = true;
        statusMessage = 'Sunucuya bağlandı';
      });

      // Kendini kaydet
      socket.emit('register_mobile', {
        'device_id': mobileDeviceId,
        'pc_device_id': pcDeviceId,
      });

      // Ekran isteklerini başlat
      _startRequestingScreens();
    });

    // PC bağlantı durumu
    socket.on('pc_status', (data) {
      setState(() {
        isPCOnline = data['status'] == 'online';
        statusMessage = isPCOnline ? 'PC: ÇEVRİMİÇİ' : 'PC: ÇEVRİMDIŞI';
      });
    });

    // Ekran frame aldı
    socket.on('screen_frame', (data) {
      try {
        final frameBase64 = data['frame'];
        final decodedBytes = base64Decode(frameBase64);

        setState(() {
          screenImage = decodedBytes;
        });
      } catch (e) {
        print('Ekran decode hatası: $e');
      }
    });

    // Bağlantı kesildi
    socket.on('disconnect', (_) {
      setState(() {
        isConnected = false;
        isPCOnline = false;
        statusMessage = 'Bağlantı kesildi';
      });
    });

    socket.on('error', (error) {
      setState(() {
        statusMessage = 'Hata: $error';
      });
    });

    socket.connect();
  }

  void _startRequestingScreens() {
    // Her 33ms'de ekran iste (~30 FPS)
    Future.doWhile(() async {
      if (isConnected && isPCOnline) {
        socket.emit('get_screen', {
          'device_id': mobileDeviceId,
          'pc_device_id': pcDeviceId,
        });
      }
      await Future.delayed(const Duration(milliseconds: 33));
      return true;
    });
  }

  void _onScreenTap(TapDownDetails details) {
    if (!isPCOnline) return;

    // Ekran boyutunu al
    final screenSize = MediaQuery.of(context).size;

    // Tıklama pozisyonunu ekran koordinatlarına çevir
    final x = (details.globalPosition.dx / screenSize.width * 1920).toInt();
    final y = (details.globalPosition.dy / screenSize.height * 1080).toInt();

    socket.emit('mouse_click', {
      'device_id': mobileDeviceId,
      'pc_device_id': pcDeviceId,
      'x': x,
      'y': y,
      'button': 'left',
    });

    print('Fare tıklaması: ($x, $y)');
  }

  void _onScreenLongPress(LongPressStartDetails details) {
    if (!isPCOnline) return;

    final screenSize = MediaQuery.of(context).size;
    final x = (details.globalPosition.dx / screenSize.width * 1920).toInt();
    final y = (details.globalPosition.dy / screenSize.height * 1080).toInt();

    socket.emit('mouse_click', {
      'device_id': mobileDeviceId,
      'pc_device_id': pcDeviceId,
      'x': x,
      'y': y,
      'button': 'right',
    });
  }

  void _sendKeyboardInput(String text) {
    if (!isPCOnline) return;

    socket.emit('keyboard_input', {
      'device_id': mobileDeviceId,
      'pc_device_id': pcDeviceId,
      'text': text,
    });
  }

  @override
  void dispose() {
    socket.disconnect();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Uzak Masaüstü'),
        elevation: 0,
        actions: [
          Padding(
            padding: const EdgeInsets.all(16.0),
            child: Center(
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 12,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: isPCOnline
                      ? Colors.green
                      : Colors
                            .red, // Kept original color logic, as ColorScheme.fromSeed is for Theme, not direct BoxDecoration color
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  isPCOnline ? '● ÇEVRİMİÇİ' : '● ÇEVRİMDIŞI',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 12,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          // Status bar
          Container(
            color: Colors.grey[200],
            padding: const EdgeInsets.all(12),
            child: Text(statusMessage, style: const TextStyle(fontSize: 12)),
          ),
          // Ekran
          Expanded(
            child: screenImage == null
                ? Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        const CircularProgressIndicator(),
                        const SizedBox(height: 16),
                        Text(statusMessage),
                      ],
                    ),
                  )
                : GestureDetector(
                    onTapDown: _onScreenTap,
                    onLongPressStart: _onScreenLongPress,
                    child: Image.memory(
                      screenImage!,
                      fit: BoxFit.contain,
                      gaplessPlayback: true,
                    ),
                  ),
          ),
          // Kontrol butonları
          Container(
            color: Colors.grey[100],
            padding: const EdgeInsets.all(12),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceEvenly,
              children: [
                ElevatedButton.icon(
                  onPressed: isPCOnline
                      ? () => _sendKeyboardInput('Super_L')
                      : null,
                  icon: const Icon(Icons.home),
                  label: const Text('Home'),
                ),
                ElevatedButton.icon(
                  onPressed: isPCOnline
                      ? () => _sendKeyboardInput('Return')
                      : null,
                  icon: const Icon(Icons.subdirectory_arrow_left),
                  label: const Text('Enter'),
                ),
                ElevatedButton.icon(
                  onPressed: isPCOnline
                      ? () => _sendKeyboardInput('Escape')
                      : null,
                  icon: const Icon(Icons.close),
                  label: const Text('Esc'),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
