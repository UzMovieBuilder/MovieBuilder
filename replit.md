# 🎬 MOVIEBUILDER — TO'LIQ LOYIHA REJASI

**Holat:** Rejalashtirish bosqichi tugadi (kod yozish boshlanmagan)  
**Sana:** 30-aprel, 2026  
**Til:** O'zbek tili (rasmiy)  
**Slogan:** HAR KIM KINOTEATR EGASI

---

## 📋 MUNDARIJA

1. [Loyiha haqida](#1-loyiha-haqida)
2. [BLOK 1 — Veb-sayt](#2-blok-1--veb-sayt)
3. [BLOK 2 — Telegram bot](#3-blok-2--telegram-bot)
4. [BLOK 3 — Mini App](#4-blok-3--mini-app)
5. [BLOK 4 — Texnik va ish](#5-blok-4--texnik-va-ish)
6. [Foydalanish shartnomasi](#6-foydalanish-shartnomasi)
7. [Texnik xulosa](#7-texnik-xulosa)
7B. [Dizayn tizimi (PEAK CREATIVE)](#7b-dizayn-tizimi-peak-creative)
8. [Keyingi qadamlar](#8-keyingi-qadamlar)

---

## 1. LOYIHA HAQIDA

### 1.1 Qisqacha

**MovieBuilder** — Telegram bot fabrikasi. O'zbekistondagi har kim oson, tez va arzon kino/serial bot egasi bo'lishi uchun yaratiladi. Owner'lar kontent yuklaydi, viewer'lar Premium sotib oladi, MovieBuilder vositachi sifatida pul oqimi va texnik ishlashni boshqaradi.

### 1.2 Brand

- **Nom:** MovieBuilder
- **Slogan:** HAR KIM KINOTEATR EGASI
- **Logo:** 3D ko'k "M" + oq "B" + naushnik/play ikonkasi
- **Palitra:**
  - Asosiy: Cyan `#1FB6E0`
  - Fon: Dark `#0A0E1A`

### 1.3 Texnologiya stek

| Qatlam | Texnologiya |
|---|---|
| Runtime | Node.js 24 |
| Til | TypeScript 5.9 |
| Bot | Telegraf v4 |
| Server | Express 5 |
| Ma'lumotlar bazasi | PostgreSQL |
| ORM | Drizzle |
| Frontend | React + Vite |
| Tashqi API | TMDB |
| Fayl saqlash | Telegram file_id (bepul) |

### 1.4 Maqsadli auditoriya

- **Owner:** O'zbek tilli, 18-45 yosh, kichik biznes egalari
- **Viewer:** O'zbek tilli, 14-50 yosh, kino/serial muxlislari
- **Bozor:** O'zbekiston

### 1.5 Asosiy printsiplar

- ✅ Ko'p akkaunt qurilmasiz (multi-device)
- ✅ Mahalliy to'lov (HUMO)
- ✅ Bepul saqlash (Telegram file_id)
- ✅ Mobile-first dizayn
- ✅ Sodda til (texnik jargon yo'q)
- ✅ Firibgarlikka qarshi qattiq nazorat

---

## 2. BLOK 1 — VEB-SAYT

### 2.1 Tariflar

| Tarif | Narx (oylik) | Kanallar | Kontent | Viewer |
|---|---|---|---|---|
| **BEPUL** | 0 UZS | 1 | Cheksiz | Cheksiz |
| **CORE** | 17,450 UZS | 3 | Cheksiz | Cheksiz |
| **PLUS** | 35,250 UZS | 5 | Cheksiz | Cheksiz |
| **BUSINESS** | 53,250 UZS | 10 | Cheksiz | Cheksiz |

**Maxsus:** Har yangi owner — **5 kun BUSINESS bepul** (1 marta).

### 2.2 Komissiya tartibi

Owner'ning oylik premium sotuvi bo'yicha pog'onalangan komissiya:

| Premium sotuv (oyiga) | Komissiya |
|---|---|
| 0 – 50,000 UZS | 20% |
| 50,001 – 150,000 UZS | 15% |
| 150,001 – 250,000 UZS | 10% |
| 250,001 – 500,000 UZS | 7% |
| 500,000+ UZS | 5% |

### 2.3 To'lov sxemasi

**Asosiy qoida:** Viewer'lar Premium uchun pulni **MovieBuilder kartasiga** to'laydi (owner'ga emas).

```
💳 9860 1766 0919 4467
   MovieBuilder rasmiy karta
```

**Owner ulushi:**
- Har oyning **1-sanasi** va **15-sanasi** owner kartasiga jo'natiladi
- Minimal to'lov: **50,000 UZS**
- Bundan kam summa keyingi davrga **o'tib boradi**

### 2.4 Tizim oqimi

```
Landing sahifa
    ↓
Telegram orqali kirish (faqat shu yo'l)
    ↓
Dashboard "Oilam" (barcha botlar)
    ↓
Bot tanlash → "oila a'zosi" (per-bot panel)
```

### 2.5 Sayt sahifalari

1. **Landing** — hero + "HAR KIM KINOTEATR EGASI" + 4 tarif + "Qanday ishlaydi" 3 qadam
2. **Dashboard "Oilam"** — barcha owner botlari ro'yxati
3. **Bot paneli** — kontent, statistika, sozlamalar
4. **Statistika** — tariflarga qarab (B+C, pastda batafsil)
5. **Sozlamalar** — bot konfiguratsiyasi
6. **Tarif** — joriy tarif va o'zgartirish

### 2.6 Statistika ko'rsatish

**BEPUL & CORE tarif:**
- Bugun / Hafta / Oy / 3 oy / Jami (raqamlar)

**PLUS tarif:**
- Yuqorisi + asosiy grafik (viewer + daromad o'sishi)

**BUSINESS tarif:**
- Yuqorisi + to'liq grafik to'plami:
  - Viewer/kun chizmasi
  - Daromad/oy chizmasi
  - Eng ko'p ko'rilgan janrlar (pirog)
  - Premium konversiya nisbati
  - Vaqt taqsimoti (faol soatlar)

### 2.7 Hisob tiklash (Telegram yo'qolsa)

3 darajali tizim:

1. **Asosiy:** Telegram orqali kirish
2. **Zaxira 1 — Ishonchli vakil:** Owner oldindan 1 do'stini tanlaydi (uning Telegram ID saqlanadi). Yo'qolsa → vakildan tasdiq
3. **Zaxira 2 — Hujjat:** Vakil ham yo'q bo'lsa: HUMO oxirgi 4 raqami + pasport skrinshoti + selfie pasport bilan → 24 soat ichida qo'lda tasdiq

---

## 3. BLOK 2 — TELEGRAM BOT

### 3.1 Viewer oqimi

```
/start
    ↓
Majburiy obuna oqimi (har /start'da tekshiriladi)
    ↓
Default: Mini App ochiladi
    (owner sozlamada boshqa rejimga
     o'zgartirishi mumkin: salomlash matni
     yoki kontent ro'yxati)
```

**Kanallar tariflarga qarab:**
- BEPUL: 1 ta
- CORE: 3 ta
- PLUS: 5 ta
- BUSINESS: 10 ta

**Faqat kanallar** (gruppa yo'q). Salomlash — **faqat matn**.

### 3.2 Owner buyruqlari (6 ta)

```
1. /start       — Botni boshlash / asosiy menyu
2. /admin       — 🎛 Boshqaruv paneli (tugmalar)
3. /broadcast   — 📢 Hammaga xabar
4. /stats       — 📊 Tezkor statistika
5. /admins      — 👥 Admin'larni boshqarish
6. /yordam      — ❓ Yordam va aloqa

Plus: /settings (sayt'ga olib boradi)
```

**MUHIM — Olib tashlangan buyruqlar (firibgarlikning oldini olish):**
- ❌ `/yukla` — yo'q (faqat Mini App'da)
- ❌ `/ban` — yo'q (faqat sayt'da, qattiq nazorat)
- ❌ `/unban` — yo'q (faqat sayt'da)

### 3.3 Admin tizimi

**3 ta rol:**
- **OWNER** — barcha huquqlar
- **MENEJER** — kontent + viewer + statistika
- **KONTENT** — faqat kontent yuklash

**Admin qo'shish:**
- ❌ Username orqali — yo'q
- ✅ **Faqat HAVOLA orqali** (xavfsizlik)

**Admin chegarasi:**
- BEPUL: 1 ta
- CORE: 2 ta
- PLUS: 4 ta
- BUSINESS: 6 ta

### 3.4 Boshqa funksiyalar

- **Bildirishnomalar:** yoqish/o'chirish + sokin rejim
- **Dushanba 9:00:** avto-haftalik xulosa (har owner)
- **Broadcast:** cheksiz, tasdiqsiz (erkinlik)
- **Ko'p qurilma:** to'liq qo'llab-quvvatlanadi
- **Premium narx:** faqat sayt'dan o'zgartirish, eski viewer'lar eski narxda qoladi

### 3.5 Bot token va texnik

**Token olish:**
1. Owner @BotFather oladi
2. /newbot → nom + username
3. Tokenni nusxalaydi
4. Saytga yopishtiradi
5. Sayt avto-tekshiradi

**Video yuklash (2 GB cheklov):**
- Owner Telegram → "Saqlangan xabarlar" → video yuklaydi
- Videoni bot'ga "forward" qiladi
- Bot file_id oladi → Mini App'da metadata to'ldiriladi
- Saqlash: Telegram serverida (bepul, cheksiz)

### 3.6 Owner ketsa nima bo'ladi

- Bot @BotFather'dan o'chirilmaguncha **aktiv qoladi**
- Owner saytga kirmasa ham bot ishlayveradi
- Owner butunlay ketsa:
  1. Yangi premium sotuv to'xtaydi
  2. Mavjud premium obunalar tugashi kutiladi
  3. Eng oxirgi premium tugagach → MovieBuilder bot'ni o'chiradi
  4. Viewer'larga **tasodifiy** boshqa bot tavsiya qilinadi
  5. + MovieBuilder reklamasi: "5 KUN BEPUL — siz ham kinoteatr egasi bo'ling!"

### 3.7 Ban firibgarlikdan himoya

**Ban faqat sayt'da, MovieBuilder nazorati ostida.**

**BEPUL viewer'ni ban qilish:**
- Sabab yozish majburiy
- Bepul (jarima yo'q)

**PREMIUM viewer'ni ban qilish — maxsus modal:**

```
⚠️ DIQQAT!

Aziz — PREMIUM viewer
Tarif: 1 oy (qoldi: 23 kun)
To'langan: 30,000 UZS

Agar ban qilsangiz:
 • Aziz'ga 23,000 UZS qaytariladi
 • Qaytarish PUL SIZNING ULUSHINGIZDAN tutib qolinadi
 • Ban sababi yozilgan bo'lishi kerak (kamida 50 belgi)

Sabab: [_________________________]

[Bekor qilish]  [✅ Tasdiqlayman]
```

**Yolg'on ban — jarima:**
- 1-marta: ogohlantirish + viewer'ga pul qaytariladi
- 2-marta: 100,000 UZS jarima
- 3-marta: bot YOPILADI

**Avto-aniqlash:**
- Owner 1 hafta ichida 5+ premium viewer ban qilsa → qizil signal → biz tekshiramiz

---

## 4. BLOK 3 — MINI APP

### 4.1 Brand boshlanishi (har bot uchun)

Har owner bot Mini App'i tepasida:
1. Owner LOGOSI
2. Owner SLOGANI

(MovieBuilder logo emas — har owner o'z brendi)

### 4.2 Bosh sahifa

Tartib (yuqoridan pastga):
1. Owner logo + slogan
2. **"Sizga tavsiya"** — viewer ko'rgan janr asosida
3. **"Eng yuqori bahosi"** — top reytingli kinolar
4. **"Yangi qo'shilganlar"** — oxirgi yuklangan
5. **Animatsiyalangan dinamik premium banner** (owner'ning narxi ko'rsatiladi)
6. MovieBuilder watermark (pastda kichik)

### 4.3 Pastki navigatsiya (5 ta tab)

```
🏠 Home  |  📺 Serial  |  🔍 Qidir  |  ❤️ Sevimli  |  👤 Profil
```

### 4.4 Kino sahifasi (CinemagicHD-style)

**Tarkib:**
- Poster + meta (yil, davlat, til, davomiyligi)
- Pills (janrlar)
- 4 ta tugma:
  - **[▶ Watch Now]**
  - **[🎬 Trailer]**
  - **[⬇ Download]** — faqat premium; yuklab olingan video
    qurilmada 2 daqiqadan keyin avto-o'chiriladi
    (qaroqchilikning oldini olish uchun)
  - **[📤 Share]**
- 3 ta tab:
  - **Overview** — tavsif
  - **Reviews** — sharhlar (faqat 50%+ ko'rgan viewer'lar yozadi, faqat matn)
  - **Recommended** — janr bo'yicha tavsiyalar

### 4.5 Player

- Yarim ekran rejim (asosiy)
- Asosiy tugmalar + 10 sek skip
- Resume so'rovi: "47:23 dan davom etamizmi?"

### 4.6 Premium kontent qoidasi

**KINO uchun (avto-aniqlash, sifat bo'yicha):**

| Sifat | Status |
|---|---|
| 480p | BEPUL |
| 720p | BEPUL |
| 1080p | PREMIUM |
| 4K | PREMIUM |

Owner istasa qo'lda o'zgartirishi mumkin
(masalan: 1080p kinoni BEPUL qilishi).

**SERIAL uchun (owner tanlaydi):**

- Butun SERIAL bittada Premium yoki Bepul
  (4.13 bo'limga qarang)
- Sifat avto-aniqlash bu yerda qo'llanmaydi

### 4.7 Sevimli tab

- **BEPUL viewer:** kuniga 10 ta saqlash
- **PREMIUM viewer:** cheksiz
- 2 bo'limga bo'lingan: **Kinolar** | **Seriallar**

### 4.8 Profil tab

- Telegram avatari + ismi
- LV (daraja) — pastda batafsil
- Ko'rilgan kinolar ro'yxati
- Sevimli ro'yxati
- Premium tarixi
- MovieBuilder watermark

### 4.9 Qidiruv tab

- Tepada: "Qidiruv..." input + 🎚 filter modal (janr/yil/reyting)
- Pastda: oxirgi qidiruvlar + so'nggi ko'rilganlar
- Qidiruv: tugma bilan ishga tushadi (har harf emas)

### 4.10 Premium sotib olish oqimi

```
3 qadam:
  1. Tarif tanlash (comparison kartochkalar)
  2. HUMO karta + QR + qo'llanma
  3. To'lov tasdiqi → @MovieBuilderSupport_Bot ga yo'l
```

**4 ta tarif (avto-hisoblanadi owner oylik narxidan):**
- 1 hafta: oylik ÷ 3
- 1 oy: asos
- 3 oy: oylik × 2.5
- 1 yil: oylik × 9

**Owner narx chegarasi:**
- Eng past: 5,000 UZS/oy
- Eng yuqori: 25,000 UZS/oy
- Tavsiya: 15,000 - 20,000 UZS

### 4.11 To'lov tasdiqi oqimi

```
Viewer Mini App'da Premium tanladi
    ↓
Sayt: HUMO karta + [📤 To'lov qilish] tugma
    ↓
Telegram avto-ochiladi → @MovieBuilderSupport_Bot
    ↓
Bot: "Skrinshot yuboring 👇"
    ↓
Viewer skrinshot yuboradi
    ↓
Bot: "✅ Qabul qildim, sabr qiling 🙏"
    ↓
SIZGA PUSH:
┌──────────────────────────────────┐
│ 💰 #347 — Yangi to'lov           │
│ 👤 Aziz (@aziz_uz)               │
│ 🤖 @KinoOL — 1 oy Premium        │
│ 💵 30,000 UZS                    │
│ 📷 [Skrinshot ko'rish]           │
│ [✅ Tasdiqla]  [❌ Rad et]      │
└──────────────────────────────────┘
    ↓
[✅] → 3 tomonga avto-xabar (Viewer, Owner, Mini App)
[❌] → siz erkin sabab yozasiz → viewer'ga yetadi
```

### 4.12 Serial yuklash (smart auto)

```
Owner videoni Mini App orqali yuklaydi
    ↓
"Mavjud seriallarimdan" dropdown
    ↓ tanlaydi
Mavsum: oxirgisi (avto)
Qism:   +1 (avto)
Sarlavha: TMDB (avto)
    ↓
Owner faqat: Premium/Bepul tanlaydi
    ↓
✅ 15 sekundda yuklandi
```

### 4.13 Serial qoidalari

| Daraja | Qoida |
|---|---|
| **Premium/Bepul** | Butun SERIAL bittada |
| **Til/Sifat** | Butun SERIAL bittada |
| **Poster** | 3 darajali: SERIAL + har MAVSUM + har QISM |
| **Status** | 🟢 Davom etmoqda / ✅ Yakunlangan + "Keyingi qism: 5-may" |

**Poster file_id:** Telegram har faylga (rasm/video) alohida ID beradi. Owner istasa o'z posterini, istamasa TMDB avto-yuklanadi.

### 4.14 Trailer

- Faqat kino sahifasidagi tugmada
- Alohida feed/sahifa yo'q

### 4.15 Episode tugashi

- Avto-keyingi qism YO'Q
- To'xtaydi → viewer o'zi tanlaydi

---

## 5. BLOK 4 — TEXNIK VA ISH

### 5.1 LV (daraja) tizimi

**Faqat VIEWER'lar uchun** (Owner'lar uchun yo'q).

**Kunlik vazifalar (har kuni bir xil):**

| Vazifa | XP |
|---|---|
| 📺 Kino/qism ko'r | 3-10 XP |
| ❤️ Sevimliga qo'sh | 3-10 XP |
| 📤 Do'stga ulash | 3-10 XP |
| 🔗 Do'st chaqirish (1 video ko'rsa) | 15-20 XP |

**Qoidalar:**
- ❌ Kunlik XP cheklovi YO'Q (qancha faol bo'lsa, shuncha XP)
- ✅ Do'st chaqirish XP — **1 marta** (per do'st)
- ❌ Streak yo'q (keyinroq qaytamiz)

**Daraja jadvali (LV 1-50, ~1 yil faol viewer):**

| Zona | Darajalar | XP/level | Jami XP | Vaqt |
|---|---|---|---|---|
| 🟢 Oson | 1-15 | 5-80 | ~500 | 1 oy |
| 🟡 O'rta | 16-30 | 100-400 | ~3,500 | 3-4 oy |
| 🔴 Qiyin | 31-50 | 500-1,500 | ~14,000 | 7-8 oy |
| **Jami** | | | **~18,000 XP** | **~1 yil** |

**Ko'rsatish:** Faqat Profil sahifasida (toza).

**Sovg'alar:** Hozir aytmaymiz, viewer'lar ko'paygach birga rejalashtirilamiz.

### 5.2 Anti-fraud (firibgarlikka qarshi)

**Do'st chaqirishda avto-himoya:**
- ✅ Bitta telefon raqam = 1 marta
- ✅ Bitta IP'dan 5+ akkaunt = bloklanadi
- ✅ "1 video ko'rgan" deb tan olish: kamida 5 daqiqa

### 5.3 Ban firibgarligi

(BLOK 2 — 3.7 bo'limida tasvirlangan)

### 5.4 Support tizimi

**Bot:** @MovieBuilderSupport_Bot

**Oqim:**
```
Viewer/Owner kiradi
    ↓
Bot: "Salom! Muammoyingiz?"
     [💸 Pul] [📺 Video] [🤖 Bot] [Boshqa]
    ↓
Bot kategoriyaga qarab aniq savol so'raydi
    ↓
Sizga tartibli xabar:
┌──────────────────────────────────┐
│ #142 — Pul muammosi              │
│ Aziz (Viewer) — Bot @KinoOL      │
│ 30K Premium oldi, video yo'q     │
│ [✅ Hal] [🔄 Owner] [⚠️ Tekshir] │
└──────────────────────────────────┘
    ↓
Tunda? Bot: "Ertaga 09:00 javob beramiz"
```

### 5.5 Marketing rejasi

**Birinchi 10 owner:** User'ning shaxsiy ishi. MovieBuilder texnik tomondan tayyor.

**Maxsus istisno:** MovieBuilder asoschisi (siz) — abadiy bepul 1 ta BUSINESS bot oladi (o'zingizning loyihangiz).

### 5.6 Marketing ekotizimi (avto)

Har yopilgan owner bot = 2 ta yangi reklama:
1. Boshqa owner viewer oladi (do'stga yordam)
2. MovieBuilder yangi owner topadi (5 KUN BEPUL!)

### 5.7 Til

**Faqat O'ZBEK** — sodda, tez, mahalliy. Rus tili kelajakda qo'shilishi mumkin.

---

## 6. FOYDALANISH SHARTNOMASI

**Joylashuv:** Sayt'da "Bot ochish" bosgandan so'ng katta modal, "Roziman ✓" tugma.

**Bog'lanish:**
- 📱 Telegram: **@MovieBuilderSupport**
- (Email yo'q — barcha murojaatlar Telegram orqali)

### To'liq matn

```
📜 MOVIEBUILDER FOYDALANISH SHARTNOMASI

1. TOMONLAR
   1.1. MovieBuilder ("Platforma" yoki "Biz")
        Owner ("Foydalanuvchi" yoki "Siz")
   1.2. "Roziman" tugmasini bosish — to'liq qabul qilish.

2. TA'RIFLAR
   • Platforma — MovieBuilder veb-sayti, Mini App va xizmatlar
   • Bot — Owner tomonidan Telegram'da yaratilgan kino bot
   • Kontent — video, audio, rasm, matn
   • Viewer — bot'ga obuna bo'lgan foydalanuvchi
   • Tarif — obuna paketi (BEPUL/CORE/PLUS/BUSINESS)
   • Komissiya — Premium sotuvdan Platformaga qoladigan ulush

3. OWNER MAJBURIYATLARI
   3.1. Owner qabul qiladi:
        a) Faqat qonuniy kontentni yuklash
        b) Avtorlik huquqi uchun shaxsan javobgar
        c) Viewer'lar bilan halol munosabat
        d) Premium va'dalarini bajarish
        e) Aldamaslik
   3.2. Owner Platformaning vakili emas — mustaqil tadbirkor.

4. PLATFORMA MAJBURIYATLARI
   a) Bot va Mini App texnik ishlashi
   b) Tarif imkoniyatlari ochiq
   c) Pul oqimi shaffof
   d) Owner ma'lumotlari maxfiy
   e) Viewer'lar uchun ishonchli platforma
   f) Owner ulushini o'z vaqtida to'lash (1 va 15-sana)

5. TO'LOVLAR VA KOMISSIYA
   5.1. Owner tariflari (oylik):
        BEPUL: 0 UZS (1 kanal)
        CORE: 17,450 UZS (3 kanal)
        PLUS: 35,250 UZS (5 kanal)
        BUSINESS: 53,250 UZS (10 kanal)
   
   5.2. 5 KUN BEPUL BUSINESS — har yangi Owner uchun 1 marta
   
   5.3. Komissiya tartibi:
        0 – 50,000 UZS:        20%
        50,001 – 150,000 UZS:  15%
        150,001 – 250,000 UZS: 10%
        250,001 – 500,000 UZS:  7%
        500,000+ UZS:           5%
   
   5.4. To'lov sxemasi:
        • Viewer'lar pulni MOVIEBUILDER kartasiga to'laydi:
          💳 9860 1766 0919 4467
        • Pul Owner'ga to'g'ridan-to'g'ri o'tmaydi
        • Owner ulushi har oyning 1 va 15-sanasi
        • Minimal: 50,000 UZS (kam summa o'tib boradi)
   
   5.5. Owner viewer Premium'ni BOSHQARMAYDI:
        Ko'rishi mumkin: ism, tarif, qoldi, summa
        QILA OLMAYDI: bekor qilish, uzaytirish, narx 
                     o'zgartirish, pul qaytarish, karta ko'rish
   
   5.6. Pul qaytarish:
        • 5-kunlik sinov ichida — qaytarish kerak emas
        • Tarif sotib olingach pul qaytarilmaydi
        • BEPUL'ga qaytish mumkin (kontent saqlanadi)

6. AVTOR HUQUQI
   6.1. Owner faqat yuklashi mumkin:
        a) O'zi yaratgan
        b) Litsenziya sotib olingan
        c) Jamoat mulki
        d) Avtor ruxsati bilan
   6.2. PIRAT KONTENT TAQIQLANADI:
        1-shikoyat: ogohlantirish + o'chirish
        2-shikoyat: 3 kunga to'xtatish
        3-shikoyat: BUTUNLAY YOPILADI + 50% jarima
   6.3. Avtor shikoyat qilsa — kontent darhol o'chiriladi.

7. TA'QIQLANGAN KONTENT
   a) Pornografiya, erotika
   b) Zo'ravonlik, terror
   c) Bolalarga zarar
   d) Giyohvand modda, qurol targ'iboti
   e) Diniy, milliy nafrat
   f) O'zbekiston qonunlariga zid material
   g) Firibgarlik
   
   → Buzgan Owner ogohlantirishsiz yopiladi, pul qaytmaydi

8. HISOBNI TO'XTATISH
   8.1. Platforma to'xtatishi mumkin:
        a) Shartnoma buzilishi
        b) Spam, firibgarlik
        c) Tarif 30 kun to'lanmasa
        d) Boshqa foydalanuvchilarga zarar
        e) Sud talabi
   8.2. Owner ketsa:
        • Bot @BotFather'dan o'chirilmaguncha aktiv
        • Owner ketsa — premium tugashi kutiladi
        • Keyin bot o'chiriladi, viewer'ga boshqa bot tavsiya

9. VIEWER HUQUQLARI
   9.1. Viewer'lar haqli:
        a) Premium shartlarini to'liq bilish
        b) Sotib olingan muddatigacha foydalanish
        c) Owner aldagan taqdirda shikoyat qilish
   9.2. Shikoyatlar 48 soat ichida ko'rib chiqiladi.
        Owner aybdor → MovieBuilder hisobidan 
        kompensatsiya → keyin Owner to'lovidan tutiladi.

10. JAVOBGARLIK CHEKLOVI
    10.1. Platforma javobgar EMAS:
          a) Owner kontentidagi qonunbuzarlik
          b) Owner-viewer nizolari
          c) Telegram bloklash
          d) Internet muammolari
          e) Bank muammolari
          f) Texnik nosozliklar
    10.2. Maksimal javobgarlik — Owner tomonidan 
          oxirgi 3 oyda to'langan tarif summasi.

11. MAXFIYLIK
    11.1. Saqlaymiz:
          • Telegram ID, ism, username
          • Bot token (shifrlangan)
          • HUMO karta (faqat oxirgi 4 raqam ko'rinadi)
          • To'lov tarixi
    11.2. HECH QACHON:
          a) Ma'lumotlarni sotmaymiz
          b) Bot ichidagi suhbatlarni o'qimaymiz
          c) Kontentni ruxsatsiz tarqatmaymiz
    11.3. Sud talab qilsa — qonun bo'yicha beramiz.

12. SHARTNOMAGA O'ZGARISHLAR
    12.1. Platforma o'zgartirishi mumkin. Muhim 
          o'zgarishlar 7 kun oldin Telegram orqali.
    12.2. Owner rozi bo'lmasa — 30 kun ichida hisobni 
          yopib, qolgan tarif puli qaytarib olishi mumkin.

13. NIZOLARNI HAL ETISH
    13.1. Avval muloqot orqali.
    13.2. Hal etilmasa — O'zbekiston qonunchiligiga 
          muvofiq Toshkent shahar sudida.

14. YAKUNIY QOIDALAR
    14.1. Shartnoma o'zbek tilida rasmiydir.
    14.2. Bog'lanish: 📱 Telegram: @MovieBuilderSupport
    14.3. Bandlardan biri haqiqiy bo'lmasa — qolganlari 
          kuchda qoladi.

┌─────────────────────────────────────┐
│  ✅ Men shartnomani o'qib chiqdim   │
│     va to'liq qabul qilaman         │
│                                     │
│        [ ROZIMAN ]                  │
└─────────────────────────────────────┘
```

---

## 7. TEXNIK XULOSA

### 7.1 Texnologiya stek

| Qatlam | Texnologiya |
|---|---|
| Runtime | Node.js 24 |
| Til | TypeScript 5.9 |
| Bot | Telegraf v4 |
| Server | Express 5 |
| Ma'lumotlar bazasi | PostgreSQL |
| ORM | Drizzle |
| Frontend | React + Vite |
| Tashqi API | TMDB |
| Fayl saqlash | Telegram file_id |

### 7.2 Tarmoq oqimi

```
👤 Viewer
   ↓
🤖 Telegram bot (faqat /start)
   ↓
📱 Mini App (asosiy interfeys)
   ↓
🌐 React frontend
   ↓
⚙️  Express API
   ↓
🗄  PostgreSQL (ma'lumotlar)
   +
📡 Telegram (fayl_id orqali video)
   +
🎬 TMDB (poster, metadata)
```

### 7.3 Ma'lumotlar bazasi sxemasi (asosiy jadvallar)

- `owners` — owner profili, tarif, HUMO karta
- `bots` — har owner bot, token, sozlamalar
- `viewers` — viewer profili, premium status, LV/XP
- `content` — kino/serial, file_id, metadata
- `series` — serial → mavsum → qism iyerarxiyasi
- `premium_subscriptions` — viewer premium tarixi
- `payments` — to'lov tarixi, tasdiq holatlari
- `commissions` — owner to'lov hisobi
- `admins` — admin role va huquqlari
- `bans` — ban tarixi va sabab
- `support_tickets` — yordam so'rovlari
- `referrals` — do'st chaqirish va anti-fraud

### 7.4 Tashqi xizmatlar

- **Telegram Bot API** — bot va Mini App
- **TMDB API** — kino/serial metadata, posterlar
- **HUMO Bank** (kelajakda) — avto-tasdiq

### 7.5 Joylashtirish (deploy)

- Boshlanish: bepul `.replit.app` domain
- Kelajak: o'zbek `.com` domain (~125,000 UZS, Cloudflare)

---

## 7B. DIZAYN TIZIMI (PEAK CREATIVE)

### 7B.1 Falsafa

> **"Premium kinoteatr hissi, lekin har kim qo'lida"**

MovieBuilder dizayni 3 ta his bilan qurilgan:
- 🌑 **Kinematografik** — qora teatr zali kabi, kontent porlaydi
- 💎 **Premium** — Apple TV / Netflix qadar tozalik
- ⚡ **Tezkor** — har tugma "javob beradi" (mikro-animatsiya)

---

### 7B.2 Rang tizimi (kengaytirilgan)

#### Asosiy palitra

| Rol | HEX | Foydalanish |
|---|---|---|
| **Cyan-500** (asosiy) | `#1FB6E0` | CTA tugmalari, brand aksentlar |
| **Cyan-400** (yorqin) | `#3DCFEC` | Hover, glow effektlari |
| **Cyan-600** (chuqur) | `#0E8FB8` | Bosilgan holat, tugma soyasi |
| **Dark-900** (asosiy fon) | `#0A0E1A` | Asosiy fon (deep space blue) |
| **Dark-800** (kartochka) | `#131829` | Kartochka, modal foni |
| **Dark-700** (panel) | `#1C2238` | Hover holati, ajratuvchi |
| **Dark-600** (chiziq) | `#2A3149` | Chegara, ajratish chiziqlari |

#### Qo'shimcha (semantic)

| Rol | HEX | Foydalanish |
|---|---|---|
| **Premium gold** | `#FFD15C` | Premium badge, LV 50 toj |
| **Success green** | `#22D67D` | Tasdiqlash, qabul |
| **Warning amber** | `#FFB547` | Ogohlantirish, ban modal |
| **Danger red** | `#FF5470` | Xato, rad etish, ban |
| **Premium purple** | `#A855F7` | Premium kontent kartochkalar (oltin emas, sirli) |
| **Text-primary** | `#FFFFFF` | Asosiy matn |
| **Text-secondary** | `#9BA3B7` | Yordamchi matn, meta |
| **Text-muted** | `#5A6378` | Inactive, placeholder |

#### Gradientlar (signature)

**1. Brand gradient (CTA tugmalar):**
```
linear-gradient(135deg, #1FB6E0 0%, #3DCFEC 100%)
   + Box-shadow: 0 8px 24px rgba(31, 182, 224, 0.35)
```

**2. Premium gradient (oltin):**
```
linear-gradient(135deg, #FFD15C 0%, #FFA947 100%)
   + Glow: 0 0 20px rgba(255, 209, 92, 0.5)
```

**3. Premium kartochka (sirli):**
```
linear-gradient(135deg, #A855F7 0%, #1FB6E0 100%)
   + Animated shimmer (3s loop)
```

**4. Fon gradient (subtle depth):**
```
radial-gradient(ellipse at top, #131829 0%, #0A0E1A 70%)
```

**5. Poster overlay (matn o'qilishi uchun):**
```
linear-gradient(180deg, transparent 40%, rgba(10, 14, 26, 0.95) 100%)
```

**6. Banner gradient (dynamic, animated):**
```
linear-gradient(120deg, #0E8FB8, #1FB6E0, #A855F7, #1FB6E0)
   background-size: 300% 300%
   animation: gradient-shift 8s ease infinite
```

---

### 7B.3 O'lcham tizimi (spacing)

**8-pixel grid** — har narsa 4 yoki 8 ning ko'paytmasi:

| Token | Px | Foydalanish |
|---|---|---|
| `xs` | 4px | Ikonalar oralig'i |
| `sm` | 8px | Kichik gap (icon + text) |
| `md` | 12px | Standart gap |
| `lg` | 16px | Kartochka padding |
| `xl` | 24px | Bo'lim oralig'i |
| `2xl` | 32px | Katta oraliq |
| `3xl` | 48px | Hero bo'lim padding |
| `4xl` | 64px | Sahifa o'rtasi |

**Sahifa marginlari (mobile):**
- Chap/o'ng: `16px` (mobile), `24px` (tablet+)
- Yuqori: `12px` (header'dan keyin)
- Pastki: `80px` (bottom nav uchun bo'sh joy)

---

### 7B.4 Burchak radiusi (border-radius)

| Token | Px | Foydalanish |
|---|---|---|
| `sm` | 8px | Kichik tugmalar, badge |
| `md` | 12px | Standart tugmalar, input |
| `lg` | 16px | Kartochkalar |
| `xl` | 20px | Modal, katta kartochka |
| `2xl` | 24px | Premium kartochka |
| `full` | 9999px | Pill, avatar, dumaloq tugma |

---

### 7B.5 Soya tizimi (shadows)

**Yumshoq soyalar (standart):**
```
sm:  0 2px 4px rgba(0, 0, 0, 0.2)
md:  0 4px 12px rgba(0, 0, 0, 0.3)
lg:  0 8px 24px rgba(0, 0, 0, 0.4)
xl:  0 16px 48px rgba(0, 0, 0, 0.5)
```

**Colored glow shadows (signature):**
```
cyan-glow:    0 0 24px rgba(31, 182, 224, 0.4)
gold-glow:    0 0 20px rgba(255, 209, 92, 0.5)
purple-glow:  0 0 28px rgba(168, 85, 247, 0.45)
danger-glow:  0 0 16px rgba(255, 84, 112, 0.4)
```

**Inset shadow (chuqurlik):**
```
inset 0 1px 0 rgba(255, 255, 255, 0.08)
```

---

### 7B.6 Animatsiya tizimi

#### Vaqt (duration)

| Token | Vaqt | Foydalanish |
|---|---|---|
| `instant` | 100ms | Hover holati |
| `fast` | 200ms | Tugma bosilishi |
| `medium` | 300ms | Modal ochilishi |
| `slow` | 500ms | Sahifalar o'tish |
| `slower` | 800ms | Banner animatsiyasi |
| `loop` | 8s | Gradient shift, shimmer |

#### Easing (ohanglik)

```
standard:  cubic-bezier(0.4, 0, 0.2, 1)        [oddiy]
bounce:    cubic-bezier(0.68, -0.55, 0.27, 1.55) [tugma bosilishi]
smooth:    cubic-bezier(0.25, 0.46, 0.45, 0.94)  [premium his]
```

#### Mikro-animatsiyalar (har joyda)

**Tugma bosilishi:**
```
hover:  scale(1.02) + glow ortadi (200ms)
active: scale(0.98) + glow kamayadi (100ms)
```

**Kartochka hover:**
```
transform: translateY(-4px)
box-shadow: lg → xl
border: cyan-500/30 ko'rinadi
duration: 300ms smooth
```

**Sevimliga qo'shish (yurak ❤️):**
```
1. Yurak chizadi (50ms)
2. Yurak shishadi 1.4x → qaytadi (300ms bounce)
3. Atrofdan kichkina uchqun chiqadi (500ms)
```

**Premium tasdiq (✅):**
```
1. Yashil tasvir paydo bo'ladi (200ms)
2. ✓ chizilib boradi (400ms)
3. Confetti dasht (1s) — oltin va cyan
```

**Player ochilishi:**
```
0% → poster blur 0px, kichik
100% → poster blur 20px, fade out
Player slide up bottom'dan (400ms smooth)
```

**LV daraja oshishi:**
```
1. Eski LV raqami pastga tushadi
2. Yangi LV raqami yuqoridan tushadi (bounce)
3. XP bar yashil rangda chiqadi
4. "🎉 LV [N]!" toast paydo bo'ladi (3s)
```

---

### 7B.7 Glassmorphism (oyna effekti)

**Modal va overlay'larda:**
```
background: rgba(19, 24, 41, 0.7)
backdrop-filter: blur(20px) saturate(180%)
border: 1px solid rgba(255, 255, 255, 0.1)
box-shadow: lg
```

**Pastki navigatsiya:**
```
background: rgba(10, 14, 26, 0.85)
backdrop-filter: blur(24px)
border-top: 1px solid rgba(255, 255, 255, 0.08)
```

---

### 7B.8 Komponentlar — TUGMALAR

#### Asosiy CTA (primary)

```
Background: brand gradient (cyan)
Text: white, 16px, weight 600
Padding: 14px 24px
Radius: md (12px)
Shadow: cyan-glow
Hover: scale 1.02 + glow ortadi
Active: scale 0.98
```

#### Ikkilamchi (secondary)

```
Background: dark-700
Text: white, 14px
Border: 1px solid dark-600
Radius: md (12px)
Hover: border cyan-500/40, background dark-600
```

#### Ghost (uchinchilamchi)

```
Background: transparent
Text: cyan-500, 14px
Hover: background rgba(31, 182, 224, 0.1)
```

#### Premium tugma (oltin)

```
Background: premium gradient (oltin)
Text: dark-900, 16px, weight 700
Icon: ⭐ chap tomonda
Shadow: gold-glow
Hover: pulse animation (2s loop)
```

#### Danger (rad etish, ban)

```
Background: danger-red
Text: white
Hover: shake animation kichik (100ms)
```

#### Icon tugma (dumaloq)

```
Width/Height: 44px (mobile-friendly)
Radius: full
Background: dark-800/60 + blur
Hover: dark-700, scale 1.1
```

---

### 7B.9 Komponentlar — KARTOCHKALAR

#### Kino kartochkasi (vertical)

```
Aspect ratio: 2:3 (kino poster)
Width: 140px (mobile), 180px (tablet)
Radius: lg (16px)
Background: dark-800
Border: 1px solid dark-700
Overflow: hidden

Tarkib:
   • Poster (background-image, cover)
   • Pastki gradient overlay (matn ko'rinadi)
   • Sarlavha (yuqori, 14px, weight 600)
   • Yil + reyting (12px, secondary text)
   • PREMIUM badge yuqori-o'ng burchakda (oltin)

Hover (mobile: tap):
   • translateY(-4px)
   • Cyan glow paydo bo'ladi
   • Poster ozgina kattalashadi (1.05x, 600ms)
```

#### Serial kartochkasi

Kino kartochkasi kabi, lekin:
- Pastida "📺 [N] mavsum" yoziladi
- Status badge: 🟢 yoki ✅ (yuqori-chap)

#### Banner (premium reklama)

```
Width: 100% (sahifa keng)
Height: 180px
Radius: xl (20px)
Background: animated banner gradient (yuqorida)
Inside: Owner narxi + "PREMIUM OL" tugmasi
Padding: lg (16px)
Position: bosh sahifa o'rtasida
```

---

### 7B.10 Komponentlar — KINO SAHIFASI

#### Yuqori bo'lim (Hero)

```
Height: 60vh (mobile), 70vh (tablet)
Background: poster (cover) + dark gradient overlay
Tarkib:
   • Yuqori chap: ◀ orqaga (icon button, 44x44)
   • Yuqori o'ng: ⋮ menyu (icon button)
   • Pastki qism (gradient ustida):
      - Sarlavha: 28px, weight 700
      - Meta pills (yil • janr • davlat • davomiyligi)
      - 4 ta tugma qator:
         [▶ Watch Now]  primary, kengligi 60%
         [🎬 Trailer]  secondary, kengligi 40%
         [⬇ Download] icon button (premium-only)
         [📤 Share]   icon button
```

#### Tab navigatsiya

```
3 ta tab: Overview • Reviews • Recommended
Style: pastki cyan chiziq aktiv tab ostida
Padding: 12px 16px
Animation: chiziq slide qiladi (300ms smooth)
```

#### Sharh kartochkasi

```
Background: dark-800
Radius: lg
Padding: 16px
Avatar (40x40, dumaloq) + ism + LV badge + sana
Matn (4 qatorgacha, "Yana" tugmasi)
Pastida: ⏱ "1 hafta oldin" + ❤️ like soni
```

---

### 7B.11 Komponentlar — PLAYER

```
Kelish animatsiyasi: pastdan slide up (500ms smooth)
Background: pure black (#000)

Yarim ekran rejim:
   Height: 56vh (16:9 aspect)
   Tepada qora panel (32px) — 〇〇〇 tortish indikatori

To'liq ekran rejim:
   Height: 100vh
   Sweep gesture bilan o'tish

Boshqaruv qoplamasi (controls overlay):
   • Yuqori-chap: ◀ orqaga + sarlavha
   • Yuqori-o'ng: ⚙️ sifat + 📤 cast
   • O'rta: ⏪10  ⏯  10⏩
   • Pastki: timeline (cyan progress) + 00:23 / 1:42
   
Tugmalar 3 sek tegmasangiz fade out (auto-hide)
```

#### Resume promt

```
Modal pastdan slide up
Tarkib:
   "47:23 dan davom etamizmi?"
   [Boshidan]   ghost
   [✓ Davom]   primary, glow
Avto-yopilish: 5 soniya (boshlanadi)
```

---

### 7B.12 Komponentlar — PASTKI NAVIGATSIYA

```
Position: fixed, bottom 0
Height: 72px + safe-area-inset-bottom
Background: glassmorphism (yuqorida)
Border-top: 1px solid white/8

5 ta tab (teng kenglik):
   🏠 Home  |  📺 Serial  |  🔍 Qidir  |  ❤️ Sevimli  |  👤 Profil

Har tab:
   • Icon: 24x24
   • Label: 11px, weight 500
   • Inactive: text-muted (#5A6378)
   • Active: cyan-500 + label cyan
   • Active indicator: cyan dumaloq nuqta yuqorida (4x4)
   
Bosilish:
   • Scale 0.95 (100ms)
   • Icon ozgina sakraydi (300ms bounce)
   
Maxsus: 🔍 Qidir o'rtada — biroz katta (28x28)
```

---

### 7B.13 Komponentlar — MODAL

```
Overlay: rgba(0, 0, 0, 0.6) + blur(8px)
Modal:
   Width: 90% (mobile), max 480px
   Background: dark-800 (glassmorphism)
   Radius: xl (20px)
   Padding: 24px
   Border: 1px solid white/10
   Shadow: xl

Animation:
   Overlay: fade in (200ms)
   Modal: scale 0.95 → 1.0 + fade in (300ms smooth)
   
Tepada: ✕ yopish (yuqori-o'ng, icon button)
Tarkib: sarlavha (20px, weight 600) + matn + tugmalar
Pastida: tugmalar (Bekor + Tasdiqlash)
```

#### Premium ban modal (warning style)

```
Border-top: 4px solid danger-red
Yuqorida: ⚠️ ikon (32px, danger-red)
Tarkib: viewer ma'lumotlari (formatted)
Pastida:
   [Bekor qilish]    ghost
   [✅ Tasdiqlayman] danger
Sabab maydoni: textarea, 4 qator, dark-700 fon
```

---

### 7B.14 Komponentlar — INPUT

#### Text input

```
Background: dark-800
Border: 1px solid dark-600
Radius: md (12px)
Padding: 14px 16px
Text: 16px (mobile zoom oldini olish)
Placeholder: text-muted

Focus:
   border: cyan-500
   shadow: 0 0 0 4px rgba(31, 182, 224, 0.15)
   
Xato:
   border: danger-red
   shadow: 0 0 0 4px rgba(255, 84, 112, 0.15)
   Pastida: "Xato matni" (12px, danger-red)
```

#### Filter modal (Qidiruv)

```
Pastdan slide up
Tarkib:
   • "Janr" — 3 qator chip (multi-select)
   • "Yil" — slider (1990-2026)
   • "Reyting" — 5 yulduz tanlash
   • Pastida: [Tozalash] [✓ Qo'llash]
```

---

### 7B.15 Komponentlar — BANNER VA AKSENTLAR

#### Premium banner (dynamic, animated)

```
Tarkib (kartochka ichida):
   • Chap: animatsiyalangan ⭐ icon
   • O'rta: "PREMIUM — 30,000 UZS/oy" 
            (owner narxi avto)
   • O'ng: → strelka (animatsion, sekin chap-o'ng)
   
Background: banner gradient (animated, 8s loop)
Tagida: kichik shimmer (3s loop)
Hover/tap: scale 1.02 + glow

Maxsus: viewer scrolling paytida banner 
        sekin parallax (0.5x) — chuqurlik hissi
```

#### LV progress bar (Profil)

```
Yuqorida: "LV 12" + "145 / 200 XP"
Bar:
   Width: 100%
   Height: 12px
   Radius: full
   Background: dark-700
   Fill: cyan gradient + glow
   Animation: ohista to'ladi (1.2s)
   
Maxsus: 80%+ to'lganda — pulsa (yaqinmi)
        100% — fountain animatsiyasi (LV up)
```

#### Sevimli yurak (toggle)

```
Inactive: ♡ (outline, text-muted)
Active: ❤️ (filled, danger-red)
Toggle animatsiyasi:
   1. Scale 1.4 (200ms bounce)
   2. Color tranzition (200ms)
   3. Atrofdan kichik uchqun (3 ta zarra, 500ms)
```

---

### 7B.16 Brand boshlanishi (har Mini App)

```
Yuqorida (har bot uchun individual):
   1. Owner LOGOSI (max 64px balandlik, markazda)
   2. Owner SLOGANI (16px, weight 500, secondary text)
   3. Pastida: 1px ajratuvchi chiziq (cyan/20)
   
Padding: 24px yuqori, 16px pastki
Background: dark-900 → dark-800 gradient
```

#### Pastida MovieBuilder watermark

```
Position: footer, har sahifa pastida
Tarkib: 
   "🎬 MovieBuilder bilan quvvatlangan" 
   (kichik, 11px, text-muted)
   Logo: 16x16 cyan oq
Background: yo'q (transparent)
Padding: 12px
```

---

### 7B.17 Bot UI (inline keyboard)

#### Tugmalar tartibi

```
Asosiy buyruq panel (/admin):
   2 qator x 3 tugma (har birida emoji + matn)
   Misol:
   [📊 Statistika]  [📤 Yuklash]
   [👥 Adminlar]   [📢 Broadcast]
   [⚙️ Sozlamalar] [❓ Yordam]
```

#### Tugma stillari (Telegram cheklovi ichida)

- Asosiy harakat: emoji + qisqa matn
- Maks 3 tugma bir qatorda (mobile o'qilishi)
- "Bekor qilish" har doim oxirgi qator, alohida

#### Karusel kartochka (kontent ko'rsatish)

```
Bot xabari:
   📷 Poster rasmi (640x360)
   📝 Caption:
      🎬 Sarlavha (bold)
      ⭐ 8.5  📅 2024  🎭 Drama
      ─────────────────────
      [▶ Ko'rish]  [❤️ Saqlash]
      [📤 Ulash]   [⚠️ Shikoyat]
```

---

### 7B.18 Empty va Error holatlar

#### Bo'sh sevimli

```
🎬 Markazda katta ikon (96px, text-muted)
"Hali sevimli kino yo'q"
"Yoqtirgan kinolaringizni ❤️ bilan saqlang"
[Kinolar ko'rish] cyan tugma
```

#### Internet yo'q

```
📡 Markazda ikon (gray, pulsing)
"Internet yo'q"
"Aloqa qaytarilganda avto-yangilanadi"
[Qayta urinib ko'rish] tugma
```

#### Premium kerak

```
⭐ Premium ikon (oltin gradient)
"Bu kontent — Premium"
"Owner'dan Premium oling, hammasiga 
 cheksiz kirish"
[Premium olish] oltin tugma
```

#### Server xatolik

```
😔 G'amgin yuz (sad)
"Nimadir noto'g'ri ketdi"
"Bizning jamoa allaqachon xabar oldi"
[Bosh sahifaga] tugma
```

---

### 7B.19 Yuklanish indikatorlari

#### Skeleton (kontent o'rni)

```
Background: linear-gradient
   #131829 → #1C2238 → #131829
Animation: shimmer (1.5s loop)
Shape: kontentga mos (kartochka, matn, ikon)
```

#### Spinner (kichik ish)

```
Cyan dumaloq (24px), aylanadi (1s linear infinite)
Yo'lakchada: kichik nuqta animatsion (3 ta)
```

#### Progress bar (yuklash)

```
Width: 100%, Height: 4px
Background: dark-700
Fill: cyan gradient + glow
Animation: indeterminate (1.5s loop)
```

---

### 7B.20 Mobil-spesifik dizayn

#### Safe area

- iOS notch / home indicator hisobga olinadi
- `padding-top: env(safe-area-inset-top)`
- `padding-bottom: env(safe-area-inset-bottom) + 72px` (nav uchun)

#### Touch target

- Minimal: **44 x 44 px** (Apple HIG)
- Tugmalar oralig'i: minimal 8px

#### Gestures

- 👈 Chap → orqaga (player'da)
- ⬇️ Pastga sweep → yopish (modal, player)
- ⬆️ Yuqoriga sweep → to'liq ekran (player)
- 👆👆 Double tap → like (sevimliga qo'shish)
- 👆🤏 Long press → tezkor menyu

---

### 7B.21 Dizayn tovushi (sound design — keyinroq)

Hozir aytilmagan, lekin kelajakda:
- Tugma bosilishi: kichik "tap" (10ms)
- Premium tasdiqlash: "ding" (success)
- Xato: "buzz" (error)
- LV oshishi: "fanfare" (3s)

Default: tovushlar **OCHIQ**, viewer sozlamada o'chirishi mumkin.

---

### 7B.22 Cheksiz mikro-detallar (bonus)

✨ **Sirli effektlar:**

- **Star burst** — Premium sotib olganda 1 sek
- **Confetti** — LV oshganda (oltin + cyan)
- **Heart particles** — Sevimliga qo'shganda
- **Smoke trail** — Player ochilganda
- **Glow pulse** — Yangi kontent kartochkasida (3 marta)
- **Parallax** — Bosh sahifa scrolling
- **Tilt** — Premium kartochka mouse'ga ergashadi (3D effect)

---

### 7B.23 Dark/Light rejim

**Hozircha faqat DARK** (kinematografik his).  
Light rejim — kelajakda viewer talab qilsa qo'shamiz.

---

### 7B.24 Accessibility (foydalanuvchanlik)

- ✅ Kontrast nisbati: minimal **4.5:1** (matn)
- ✅ Tugmalar: minimal **44x44px**
- ✅ Focus indicator: cyan ring (`outline: 2px cyan-500`)
- ✅ Aria labellar (screen reader)
- ✅ Animatsiya o'chirish: `prefers-reduced-motion` qo'llanadi
- ✅ Rang ko'rmagan foydalanuvchilar uchun: belgilar (✓/✕/⚠️) faqat rangga tayanmaydi

---

## 8. KEYINGI QADAMLAR

### 8.1 Hozir tugagan ishlar

- ✅ Brand (logo, palitra, slogan)
- ✅ 4 BLOK to'liq rejasi
- ✅ Foydalanish shartnomasi (to'liq matn)
- ✅ Bot 6 ta buyruq + ban himoya
- ✅ Pul oqimi sxemasi (HUMO + komissiya)
- ✅ LV tizimi (1-50, sovg'alar deferred)
- ✅ Hisob tiklash 3 darajali
- ✅ Statistika tarif darajalariga qarab
- ✅ To'liq dizayn tizimi (7B bo'limi —
     ranglar, gradientlar, animatsiyalar,
     komponentlar, glassmorphism, gestures)
- ✅ @MovieBuilderSupport_Bot oqimi
- ✅ Premium kontent qoidasi (kino vs serial)

### 8.2 Keyingi safarda muhokama qilamiz

- 🔍 **Sayt firibgarliklarini tekshirish** — ko'p akkaunt, tarif aldash, soxta raqamlar
- 🔍 **Mini App firibgarliklarini tekshirish** — soxta sharhlar, like buzish, LV/XP firibgarlik, sevimli "ko'tarish"
- 🎁 **LV daraja sovg'alari** — viewer'lar ko'paygach
- 🌟 **Streak tizimi** — kuniga kirish bonusi
- 🎬 **Onboarding videolar** — yangi owner uchun

### 8.3 Texnik bosqich (kelajakda)

- 🛠 Database sxema yaratish (Drizzle)
- 🛠 Backend API (Express + Telegraf)
- 🛠 Frontend React + Vite (sayt + Mini App)
- 🛠 Bot ishga tushirish (webhook)
- 🛠 TMDB integratsiyasi
- 🛠 To'lov bot avtomatlashtirish
- 🛠 Test va ishga tushirish

---

## 📞 ALOQA

- **Telegram support:** @MovieBuilderSupport
- **Telegram support bot:** @MovieBuilderSupport_Bot
- **HUMO karta:** 9860 1766 0919 4467

---

*Ushbu hujjat MovieBuilder loyihasining barcha qarorlari va rejasini o'z ichiga oladi. Hujjat 30-aprel 2026 sanasida yakunlangan, kerak bo'lganda yangilanishi mumkin.*
