# Remote Desktop App

Bu proje, bir mobil uygulama (Flutter) üzerinden bir bilgisayarı uzaktan kontrol etmenizi sağlayan bir sistemdir.

## Proje Yapısı

- **mobile_app/**: Flutter ile geliştirilen mobil uygulama. Bilgisayarın ekranını görüntüler ve fare/klavye komutlarını gönderir.
- **pc_backend/**: Bilgisayarda çalışan Node.js sunucusu ve istemcisi. Ekran görüntüsü alır ve komutları işler.

## Kurulum

### Mobile App
1. `mobile_app` klasörüne gidin.
2. `flutter pub get` komutunu çalıştırın.
3. Uygulamayı başlatın.

### PC Backend
1. `pc_backend` klasörüne gidin.
2. `npm install` komutunu çalıştırın.
3. `node server.js` ve `node pc-client.js` komutlarını çalıştırın.

## Önemli Not
Mobil uygulamadaki `serverUrl` değişkeninin bilgisayarınızın IP adresi (veya emülatör için `10.0.2.2`) ile doğru ayarlandığından emin olun.
