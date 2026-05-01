# 🎬 MOVIEBUILDER

**Slogan:** HAR KIM KINOTEATR EGASI

## Overview

MovieBuilder is a Telegram bot factory designed to enable individuals in Uzbekistan to easily, quickly, and affordably own a movie/series bot. Owners upload content, viewers purchase Premium subscriptions, and MovieBuilder acts as an intermediary, managing financial flows and technical operations. The project aims to empower small business owners with their own "cinema theater" in Telegram, featuring robust anti-fraud measures, mobile-first design, and free content storage via Telegram's `file_id` system. It targets an Uzbek-speaking audience, focusing on local payment methods (HUMO) and a user-friendly experience devoid of technical jargon.

**Vision:** To democratize access to personal cinema bot ownership, making content distribution and monetization accessible to everyone in Uzbekistan.
**Market Potential:** Tapping into the growing digital content consumption and entrepreneurial spirit within Uzbekistan.
**Ambition:** To become the leading platform for independent content creators and distributors within the region, fostering a vibrant ecosystem for cinematic content.

## User Preferences

I prefer concise explanations and clear instructions. I value iterative development and expect the agent to ask for confirmation before implementing significant changes or making architectural decisions. I want to maintain full control over core business logic and financial parameters (e.g., commission rates, subscription pricing). All interactions should be in Uzbek. Do not make changes to folder `node_modules`.

## System Architecture

### UI/UX Decisions

The design philosophy, named "PEAK CREATIVE," aims to deliver a "Premium cinema theater feel, but in everyone's hand." It's built on three pillars: cinematic aesthetics (dark themes like a theater hall), premium cleanliness (akin to Apple TV/Netflix), and responsiveness (micro-animations for immediate feedback).

- **Color Palette:** Primarily Cyan (`#1FB6E0`) for accents and Dark (`#0A0E1A`) for backgrounds, complemented by semantic colors for success, warning, danger, and premium elements (e.g., gold, purple).
- **Gradients:** Extensive use of branded, premium, and background gradients to create depth and visual appeal, including animated shimmer and gradient shifts.
- **Spacing:** Based on an 8-pixel grid system for consistent layouts.
- **Border Radius:** Varied radii from `8px` to `24px` for different UI elements, with `full` for circular components.
- **Shadows:** Soft shadows for depth and colored glow shadows for emphasis on interactive elements.
- **Animations:** A comprehensive animation system with defined durations and easing functions for micro-interactions (button presses, card hovers, adding to favorites, level-ups) to enhance user experience.
- **Glassmorphism:** Applied to modals and navigation bars for a modern, frosted glass effect.
- **Component Design:** Detailed specifications for buttons (CTA, secondary, ghost, premium, danger, icon), cards (movie, series, banner), movie pages (hero section, tabs, review cards), player controls, bottom navigation, modals, inputs, and loading indicators (skeletons, spinners, progress bars).
- **Mobile-Specific Design:** Focus on safe area handling, touch target sizes (`44x44px`), and intuitive gestures (swipe for navigation, double-tap for like, long press for quick menus).
- **Brand Integration:** Each owner's bot Mini App will feature their logo and slogan prominently, with a subtle MovieBuilder watermark at the footer.
- **Dark Mode Only:** The current design exclusively uses a dark theme to maintain the cinematic feel.
- **Accessibility:** Adherence to contrast ratios, touch target sizes, focus indicators, ARIA labels, and `prefers-reduced-motion` for animations.

### Technical Implementations

- **Content Upload:** Owners upload content to Telegram's "Saved Messages," then forward it to the bot to obtain a `file_id`. Metadata is then completed in the Mini App. This leverages Telegram's free storage.
- **Premium Content Rules:** Movies are automatically categorized as Free (480p, 720p) or Premium (1080p, 4K) based on quality, with manual override. Series are entirely Premium or Free based on owner's choice.
- **Admin System:** Three roles: Owner (full rights), Manager (content, viewer, stats), and Content (upload only). Admin access is granted via secure links, not usernames.
- **Account Recovery:** A 3-tiered system: Telegram login, trusted contact verification, or document-based manual verification (HUMO card, passport screenshot).
- **Anti-Fraud:** Automated detection for referral system abuse (unique phone numbers, IP-based limits, minimum watch time for XP), and strict moderation for banning premium viewers (requiring justification, financial penalties for false bans).
- **Support System:** Dedicated Telegram support bot (`@MovieBuilderSupport_Bot`) for structured ticket creation and management.
- **LV (Level) System:** Gamification for viewers with daily tasks earning XP. No daily XP limit, but friend referrals are one-time. Levels 1-50 are designed to reward active engagement.
- **Payment Flow:** Viewers pay MovieBuilder directly, not the owner. MovieBuilder then disburses owner shares twice a month (1st and 15th), with a minimum payout threshold.
- **Bot Token Management:** Owners obtain their bot token from BotFather and paste it into the MovieBuilder website for automatic verification.
- **Owner Departure Policy:** If an owner leaves, their bot remains active until all premium subscriptions expire, after which MovieBuilder deactivates it and recommends other bots to their viewers.

### Feature Specifications

- **Web-Platform (Owner Dashboard):**
    - **Landing Page:** Hero section, tariff plans, "How it works" explanation.
    - **Dashboard "Oilam":** Overview of all owned bots.
    - **Bot Panel:** Content management, statistics, settings for individual bots.
    - **Statistics:** Tiered display based on subscription plan (basic numbers, graphs, detailed analytics).
    - **Tariff Management:** View current plan and upgrade options.
    - **Commission System:** Tiered commission structure based on monthly premium sales volume.
- **Telegram Bot (Viewer & Owner Interaction):**
    - **Viewer Flow:** `/start` command, mandatory channel subscriptions, default Mini App launch (configurable to greeting or content list).
    - **Owner Commands:** `/start`, `/admin` (management panel), `/broadcast`, `/stats`, `/admins` (manage roles), `/yordam` (help).
    - **Notifications:** Configurable alerts and weekly summaries for owners.
- **Mini App (Viewer Interface):**
    - **Home Page:** Personalized recommendations, top-rated content, newly added content, dynamic premium banner.
    - **Bottom Navigation:** Home, Series, Search, Favorites, Profile.
    - **Movie Page:** Poster, metadata, genres, watch/trailer/download/share buttons, overview/reviews/recommended tabs.
    - **Player:** Half-screen and full-screen modes, basic controls, resume prompt, gesture support.
    - **Favorites:** Limited for free viewers, unlimited for premium.
    - **Profile:** Avatar, name, LV status, watched/favorite lists, premium history.
    - **Search:** Input with filters (genre, year, rating).
    - **Premium Purchase Flow:** 3-step process (tariff selection, HUMO payment guide, payment confirmation via support bot).
    - **Series Management:** Smart auto-upload for episodes, consistent rules for Premium/Free status, language, quality across a series.
    - **Trailer:** Available only on the movie page.

### Business Rules (qo'shimcha qoidalar)

- **Premium yoqish sharti (Section 2.1B):**
    - Owner premium tarifni yoqishi uchun bot ichida kamida **30 ta premium kontent** yuklagan bo'lishi shart (kino + serial qism aralash hisoblanadi).
    - Shart bajarilmaguncha sayt va botda Premium sotuv tugmasi **yopiq** turadi.
    - Sabab: viewer'lar bo'sh botga pul to'lab aldanmasligi uchun.
    - Premium narx chegarasi: **min 5,000 UZS, max 25,000 UZS**. Owner shu oraliqdan xohlagan summani tanlaydi.
- **Sayt footer — Telegram chat tugmasi (Section 2.7):**
    - Saytning har sahifasi pastida (footer) Telegram ikonkasi va "chat" yozuvi bo'ladi.
    - Bosilganda foydalanuvchi **MovieBuilder Hamjamiyat** supergroup'iga avto-qo'shiladi.
- **MovieBuilder Hamjamiyat supergroup (Section 2.8):**
    - Telegram supergroup — barcha owner'lar va asoschisi bir joyda. Maqsadi: o'zaro maslahat, asoschining owner'lar bilan aloqasi, yangiliklar e'lon qilish, har 1 va 15-sanada o'tkazilgan to'lovlar haqida xabar.
    - Pul jo'natilganligi haqidagi xabarda **owner ismi ko'rinishi sozlamasi** bor:
        - Default (KO'RSATISH): `@owner — 87,500 so'm jo'natildi ✅`
        - YASHIRISH: `Bir owner'ga 87,500 so'm jo'natildi ✅`
    - Qoidalar: faqat O'zbek tili, reklama yo'q, soxta xabar yuborgan a'zo guruhdan chiqariladi, karta raqami yozilmaydi. Asoschi (founder) — admin.
    - Kirish: sayt footer'idagi "chat" tugmasi yoki bot ichida `/jamoa` buyrug'i.
- **Owner ulushi to'lov xabari (Section 2.3 qo'shimcha):**
    - Pul jo'natilganligi haqidagi xabar **MovieBuilder Hamjamiyat supergroup orqali** e'lon qilinadi (yuqoridagi sozlamaga binoan).
    - Owner kartasini (HUMO yoki UzCard, **faqat o'z nomida**) sayt sozlamasidan **oldindan kiritadi**; karta yo'q bo'lsa to'lov amalga oshmaydi.
    - Mavjud qoidalar saqlanadi: minimum **50,000 so'm**, to'lov sanalari — har oyning **1 va 15-sanasi**.

#### Implementation status (KUN 13 oxiri)

- **Premium gating ≥30**: BACKEND `getPremiumStoreEnabled(botId)` lib helper viewer.ts'da; `premiumStoreEnabled` field 5 ta endpoint javobida (`/home`, `/movies/{id}`, `/series/{id}`, `/profile`, `/favorites`). FRONTEND: MovieDetail / SeriesDetail modallarida "Premium hozircha sotilmaydi", Profile.tsx disabled card, Home banner avto-yopiladi (bannerEnabled), Favorites at-limit copy gated.
- **Premium narx 5K-25K UZS**: OpenAPI `UpdateBotRequest.premiumPriceUzs` `minimum: 5000, maximum: 25000` → generated zod `UpdateBotBody` PATCH `/api/bots/{botId}` da avtomatik tekshiradi (out-of-range → 400).
- **`/jamoa` buyrug'i (per-bot)**: `handlers.ts` ichida owner-only + private-chat-only. `COMMUNITY_GROUP_URL` env'ni o'qiydi, inline-keyboard "Hamjamiyatga qo'shilish" tugmasini yuboradi. Env yo'q bo'lsa "tez orada e'lon qilamiz".
- **Viewer footer "Guruh" tugmasi**: `ViewerBrand.communityGroupUrl` field; `Watermark.tsx` Send icon + "Guruh" pill `openTelegramLink` orqali ochadi. Env yo'q bo'lsa tugma yashirin. AppShell wrapper'ga soft fade backdrop berilgan.
- **DEPLOY oldidan ENV o'rnatish kerak**: `COMMUNITY_GROUP_URL` (masalan: `https://t.me/+xxxxx` — supergroup invite URL). Hozircha unset.
- **Tomosha tugmasi (mavjud, audit qilingan)**: `/viewer/.../play` endpoint Premium tekshiradi → `premium_required` modal yoki `tg.telegram.sendVideo(chatId, videoFileId, { protect_content: stream-mode })` orqali video user'ning Telegram chatiga yuboriladi (3s cooldown, auto-close 600ms). Video file_id egasi `/movie <id>` caption flow orqali yuklaydi.
- **Owner admin panel — Mini App URL nusxalash**: `/admin` (yoki `/panel`) javobida URL `<code>` blokda + 5 qadamli BotFather `/setmenubutton` qo'llanmasi + "📋 URL'ni nusxalash" callback tugmasi (basit message orqali long-press copy uchun) + "🎬 Mini App'ni ochish" web_app tugma.

### System Design Choices

- **Runtime & Language:** Node.js 24 and TypeScript 5.9 for backend.
- **Bot Framework:** Telegraf v4 for Telegram bot interactions.
- **Web Server:** Express 5 for API.
- **Database:** PostgreSQL for data storage.
- **ORM:** Drizzle for database interactions.
- **Frontend:** React + Vite for both web-platform and Mini App.
- **File Storage:** Utilizes Telegram `file_id` for free and scalable video storage.
- **Networking:** Viewer interaction primarily through Telegram bot, which then directs to the Mini App (React frontend) communicating with the Express API and PostgreSQL. TMDB and Telegram API are integrated.
- **Database Schema:** Core tables include `owners`, `bots`, `viewers`, `content`, `series`, `premium_subscriptions`, `payments`, `commissions`, `admins`, `bans`, `support_tickets`, and `referrals`.
- **Deployment:** Initial deployment on `.replit.app` domain, with future plans for custom `.com` domains and Cloudflare.

## External Dependencies

- **Telegram Bot API:** Core for bot functionality, Mini App integration, and content storage via `file_id`.
- **TMDB API:** Used for fetching movie/series metadata, posters, and trailer information.
- **HUMO Bank (Future Integration):** Planned for automated payment confirmation and processing within Uzbekistan.