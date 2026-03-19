# Cloudflare Tunnel ile Node.js Server Expose Etme

## 🚀 Kurulum Adımları

### 1. Cloudflare Hesabı Oluştur
```
https://dash.cloudflare.com/sign-up
```
- Mail ve şifre gir
- Domain ekle (cloudflare.com üzerinde free domain alabilirsin)

### 2. Cloudflared Yükle

**Windows:**
```powershell
# Download
Invoke-WebRequest https://github.com/cloudflare/cloudflared/releases/download/2023.12.1/cloudflared-windows-amd64.exe -OutFile cloudflared.exe

# Çalıştır
.\cloudflared.exe tunnel login
```

**macOS:**
```bash
brew install cloudflare/cloudflare/cloudflared
cloudflared tunnel login
```

**Linux:**
```bash
wget https://github.com/cloudflare/cloudflared/releases/download/2023.12.1/cloudflared-linux-amd64
chmod +x cloudflared-linux-amd64
sudo mv cloudflared-linux-amd64 /usr/local/bin/cloudflared
cloudflared tunnel login
```

### 3. Tunnel Oluştur

```bash
# Tunnel oluştur (ilk kez)
cloudflared tunnel create remote-desktop

# Output:
# Tunnel credentials written to ...
# Created tunnel remote-desktop with id: xxxxx
```

### 4. Tunnel Yapılandır

`~/.cloudflared/config.yml` dosyasını oluştur:

```yaml
tunnel: remote-desktop
credentials-file: /path/to/credentials/xxxxx.json

ingress:
  - hostname: remote-desktop.your-domain.com
    service: http://localhost:8000
  - service: http_status:404
```

### 5. DNS Kaydı Ekle

Cloudflare Dashboard'da:
```
DNS → Yeni Kayıt Ekle
- Type: CNAME
- Name: remote-desktop
- Content: remote-desktop.cfargotunnel.com
- Proxy: Proxied
```

### 6. Tunnel Başlat

```bash
# Test et
cloudflared tunnel run remote-desktop

# Eğer başarılıysa, background'da çalıştır:
# Windows:
.\cloudflared.exe tunnel run remote-desktop

# Linux/macOS:
cloudflared tunnel run remote-desktop &
```

---

## 📝 Flutter'da Server URL'sini Değiştir

`flutter_main.dart` dosyasında:

```dart
final String serverUrl = 'https://remote-desktop.your-domain.com';
// İnternetten erişilecek URL
```

---

## ✅ Kontrol Et

Terminal'de:
```bash
curl https://remote-desktop.your-domain.com
# Çıktı: {"message":"Remote Desktop Server çalışıyor",...}
```

---

## 🔒 Güvenlik İpuçları

1. **Authentication ekle** (server.js'e):
```javascript
// Token kontrol et
socket.on('register_mobile', (data) => {
  if (data.token !== process.env.SECRET_TOKEN) {
    socket.disconnect();
    return;
  }
  // ...
});
```

2. **Rate limiting** ekle

3. **HTTPS kullan** (Cloudflare otomatik yapar)

4. **Firewall kuralları** ekle

---

## 🆘 Sorun Giderme

**Tunnel bağlanmıyor?**
```bash
cloudflared tunnel info remote-desktop
```

**Port 8000 kullanılıyor?**
```bash
# Lsof ile kontrol et
lsof -i :8000

# Başka port kullan
PORT=9000 node server.js
```

**Localhost'tan çalışıyor ama tunnel üzerinden değil?**
```bash
# Yeniden başlat
cloudflared tunnel run remote-desktop --force
```

---

## 📱 Internetten Test

1. Evde: `node server.js` çalışıyor mu?
2. Evde: `cloudflared tunnel run remote-desktop` çalışıyor mu?
3. Dışarı: `https://remote-desktop.your-domain.com` açıp test et
4. Mobile: Flutter app'i aç, bağlan

**Hazırsan, başlayabilirsin!** 🚀
