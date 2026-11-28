# Shot Yolu Online

Monopoly tarzı parti tahta oyunu. Laptop ya da TV **ana ekran** olur, herkes kendi **telefonundan** QR kodu okutup katılır. Zar telefondan atılır, seçimler telefondan yapılır, tahta ana ekranda döner.

## 1) Evde, aynı Wi-Fi üzerinden (en kolayı)

1. Bilgisayara Node.js kur (18 veya üstü): https://nodejs.org
2. Bu klasörde bir terminal aç ve şunları çalıştır:
   ```
   npm install
   npm start
   ```
3. Bilgisayarın tarayıcısında aç: **http://localhost:3000** ve **Oyun kur**'a bas (ya da doğrudan http://localhost:3000/host). Bu ekranı TV'ye yansıtabilirsin.
4. Herkes telefonuyla ekrandaki **QR kodu** okutsun (ya da ekranda yazan adrese girip oda kodunu yazsın).
5. En az 2 kişi katılınca ana ekrandan **Oyunu başlat**.

Telefonlar bilgisayarla **aynı Wi-Fi'da** olmalı.

### Telefon bağlanamıyorsa
- **Windows:** İlk çalıştırmada çıkan güvenlik duvarı penceresinde "Özel ağlar" için izin ver.
- **Mac:** "Gelen bağlantılara izin verilsin mi?" sorusuna izin ver.
- Bazı ev ve okul ağları cihazların birbirini görmesini engeller. Çözümü: bilgisayarı telefonlardan birinin **hotspot**'una bağla, diğer telefonlar da aynı hotspot'a bağlansın.
- Port 3000 doluysa başka bir portla aç: `PORT=4000 npm start` (Windows'ta `set PORT=4000 && npm start`).

## 2) Tek link: internete yükle (önerilen)

Herkes aynı adrese girer. Açılış ekranında iki seçenek var: **Oyun kur** (o cihaz ana ekran olur) ve **Kodla katıl** (telefonlar).

Ücretsiz örnek: **Render.com**
1. Bu klasörü GitHub'a yükle.
2. https://dashboard.render.com adresinde GitHub ile giriş yap.
3. **New → Blueprint** seç ve depoyu göster. `render.yaml` dosyası her şeyi kendisi ayarlar. Ya da **New → Web Service** ile depoyu seç; Build: `npm install`, Start: `npm start`, Plan: Free.
4. Birkaç dakika sonra `https://shot-yolu-xxxx.onrender.com` gibi kalıcı bir adresin olur. Linki arkadaşlarına at, bu kadar.

Ücretsiz planda 15 dakika kimse girmezse sunucu uykuya geçer. Uykudan sonraki ilk açılış 30–60 saniye sürebilir, oyun başlamadan bir kez açıp beklemen yeterli. Sunucu yeniden başlarsa açık oyun sıfırlanır.

## Oyun özellikleri
- 48 karelik Monopoly tahtası, köşelerde Başla / Hapishane / Bar molası / Hapse gir
- Satın alınabilen 8 mekan, renk seti tamamlanınca giriş ücreti ikiye katlanır
- Doğruluk, cesaret, refleks kartları; masa kuralları
- Lobide kişiselleştirme: mekan adlarını değiştir, "Ekstra soru" karesi için kendi sorularını yaz (boşsa örnek sorular çıkar)
- Piyonlar: 8 klasik piyondan seç ya da telefondan fotoğraf yükle (oyun sırasında üstteki piyona dokunup değiştirilebilir)
- Ana ekranda "Kareler ne demek?" sekmesi; tahtadaki kareye tıklayınca açıklaması açılır
- Mini oyunlar: bomba, yazı tura, zar düellosu, taş kağıt makas
- Kalkan, içki eşi, aksan, tur kaybı gibi özel güçler
- Seviyeler: Hafif, Normal, Ağır, Alkolsüz
- Telefon kilitlenip açılınca oyuncu kaldığı yerden devam eder. Bağlantısı kopan oyuncunun seçimleri ana ekrandan yapılabilir.

## Dosyalar
- `server.js` — sunucu ve tüm oyun kuralları (kartları buradan değiştirebilirsin: `TRUTH`, `DARE`, `REFLEX`, `CATS`)
- `public/host.html` — ana ekran
- `public/index.html` — telefon ekranı

Sorumlu için: yanınızda su bulundurun, kimse istemediği bir şeyi yapmak zorunda değil, içtiyseniz araç kullanmayın.
