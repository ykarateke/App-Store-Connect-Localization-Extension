# PRD – Chrome Extension for App Store Connect Localization Automation

## 1. Amaç
Apple App Store Connect üzerinde, aboneliklerin (Subscriptions) **localized display name** ve **description** alanlarını, kullanıcıya basit bir arayüz üzerinden otomatik olarak doldurmayı sağlayacak bir Chrome eklentisi geliştirmek.  

Eklenti, önceden belirlenen mesajları farklı dillerde (örneğin EN, TR, FR, DE, vs.) sisteme otomatik girecek. Kullanıcı, manuel kopyala-yapıştır süreciyle uğraşmadan tek bir panelden yönetim yapabilecek.  

---

## 2. Hedef Kullanıcılar
- **Indie Developerlar**: Tek başına çalışan iOS geliştiriciler.  
- **Küçük / Orta Ölçekli App Şirketleri**: Çoklu dil desteği sunmak isteyen ekipler.  
- **Localization Yöneticileri**: Çeviri dosyalarını hızlıca App Store Connect’e aktarmak isteyenler.  

---

## 3. Kullanıcı Senaryoları

### 3.1. Ana Senaryo
1. Kullanıcı App Store Connect’te ilgili aboneliğin sayfasını açar.  
2. Chrome eklentisi aktif hale gelir.  
3. Kullanıcı eklenti arayüzünde:  
   - Lokalize edilmesi gereken dilleri seçer.  
   - Her dil için tanımlı **Display Name** ve **Description** metinlerini yükler (JSON / CSV / manuel giriş).  
4. Kullanıcı **“Apply”** tuşuna basar.  
5. Eklenti, App Store Connect DOM’unu parse ederek ilgili input alanlarını bulur ve otomatik doldurur.  
6. Kullanıcı sadece **Save** butonuna basarak işlemi tamamlar.  

### 3.2. Alternatif Senaryolar
- Kullanıcı tek dil seçer → sadece o dil için alan doldurulur.  
- Kullanıcı toplu JSON import yapar → eklenti her dile göre input alanlarını doldurur.  
- Kullanıcı mevcut çevirileri export eder (opsiyonel).  

---

## 4. Özellikler

### 4.1. Ana Özellikler
- Çoklu dil desteği (App Store Connect’in desteklediği tüm diller).  
- JSON / CSV import ile toplu veri yükleme.  
- Manuel text input imkanı.  
- Tek tuşla alanları doldurma.  
- Hata durumunda kullanıcıya bildirim (ör. “Dil bulunamadı” veya “DOM değişti”).  

### 4.2. Ek Özellikler (MVP sonrası)
- Kaydedilmiş şablonlar.  
- Otomatik çeviri API entegrasyonu (Google Translate, DeepL).  
- Export (App Store Connect’teki mevcut lokalizasyonları JSON/CSV’ye almak).  
- Takım paylaşımı (Google Drive / Supabase entegrasyonu).  

---

## 5. Teknik Gereksinimler

### 5.1. Chrome Extension Yapısı
- **Manifest v3** uyumlu.  
- Content Script: App Store Connect sayfasındaki input alanlarını bulacak.  
- Popup UI: Kullanıcının JSON/CSV yükleyebileceği veya manuel text girebileceği panel.  
- Background Worker: Veri işleme ve hata loglama.  

### 5.2. Teknolojiler
- **Frontend**: HTML, TailwindCSS, React (opsiyonel).  
- **Dil İşlemleri**: JSON/CSV parser (PapaParse).  
- **Depolama**: Chrome Storage API (şablon kaydetme).  

### 5.3. Güvenlik
- Kullanıcının App Store Connect hesabına doğrudan erişim olmayacak → sadece DOM üzerinde input doldurulacak.  
- Herhangi bir şifre kaydedilmeyecek.  
- Lokal veri Chrome Storage’da saklanacak.  

---

## 6. Başarı Kriterleri
- 1 dakikada 10+ dilde abonelik açıklaması doldurulabilmeli.  
- DOM değişiklikleri sonrası kolay update (örn. selector mapping dosyası).  
- JSON/CSV import ile minimum hata.  
- MVP için en az **5 dil** desteklenmeli.  

---

## 7. MVP Kapsamı
- Manuel giriş + JSON import  
- Çoklu dil desteği  
- Tek tuşla alan doldurma  
- Basit hata mesajları  

---

## 8. Yol Haritası

### Faz 1 – MVP (4 hafta)
- Manifest v3 eklenti setup  
- Content Script ile App Store Connect alanlarını doldurma  
- JSON/CSV import  
- UI (popup) basit tasarım  

### Faz 2 – Geliştirme (6-8 hafta)
- Şablon kaydetme  
- Export özelliği  
- Basit hata raporlama  

### Faz 3 – İleri Seviye
- API çeviri entegrasyonu  
- Takım paylaşımı  
- Chrome Web Store yayını  

---
