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

The design philosophy, named "PEAK CREATIVE," aims to deliver a "Premium cinema theater feel, but in everyone's hand." It's built on three pillars: cinematic aesthetics (dark themes like a theater hall), premium cleanliness (akin to Apple TV/Netflix), and responsiveness (micro-animations for immediate feedback). Key elements include:

-   **Color Palette:** Primarily Cyan (`#1FB6E0`) for accents and Dark (`#0A0E1A`) for backgrounds, with semantic colors.
-   **Gradients:** Extensive use of branded, premium, and background gradients.
-   **Animations:** A comprehensive animation system for micro-interactions.
-   **Glassmorphism:** Applied to modals and navigation bars.
-   **Component Design:** Detailed specifications for buttons, cards, movie pages, player controls, and navigation.
-   **Mobile-Specific Design:** Focus on safe area handling, touch target sizes, and intuitive gestures.
-   **Dark Mode Only:** The design exclusively uses a dark theme.
-   **Accessibility:** Adherence to contrast ratios, touch targets, and ARIA labels.

### Technical Implementations

-   **Content Upload:** Owners upload content to Telegram's "Saved Messages" and forward it to the bot for a `file_id`, then complete metadata in the Mini App, leveraging Telegram's free storage.
-   **Premium Content Rules:** Movies are automatically categorized (480p, 720p as Free; 1080p, 4K as Premium) with manual override. Series are entirely Premium or Free based on owner choice. Owners must upload at least 30 premium content items to enable premium sales, with prices between 5,000 UZS and 25,000 UZS.
-   **Admin System:** Three roles: Owner, Manager, Content, with access via secure links.
-   **Account Recovery:** 3-tiered system: Telegram login, trusted contact, or document-based verification.
-   **Anti-Fraud:** Automated detection for referral system abuse and strict moderation for banning premium viewers.
-   **Support System:** Dedicated Telegram support bot for ticket management.
-   **LV (Level) System:** Gamification for viewers with daily tasks and referrals earning XP.
-   **Payment Flow:** Viewers pay MovieBuilder directly; owners receive shares bi-monthly (1st and 15th) with a minimum payout threshold of 50,000 UZS. Commissions vary by tariff plan (Free: 20%, Core: 15%, Plus: 10%, Business: 7%, Founder: 5%).
-   **Bot Token Management:** Owners obtain and verify bot tokens via the MovieBuilder website.
-   **Owner Departure Policy:** Bots remain active until premium subscriptions expire, then MovieBuilder deactivates them.
-   **Owner Authentication:** Via Telegram deep-link, polling for approval from a support bot.
-   **Payout Notifications:** Announced in the "MovieBuilder Hamjamiyat" supergroup.
-   **Content Viewing:** Premium checks are performed; videos are sent directly to the user's Telegram chat via `sendVideo` with `protect_content`.

### Feature Specifications

-   **Web-Platform (Owner Dashboard):** Includes a landing page, an overview of owned bots ("Oilam"), individual bot panels for content, statistics, and settings, tariff management, and a tiered commission system. Features owner profile management, payout card details (HUMO/UZCARD), and account deletion.
-   **Telegram Bot (Viewer & Owner Interaction):** Viewer commands for `/start` and Mini App launch. Owner commands for `/start`, `/admin`, `/broadcast`, `/stats`, `/admins`, `/yordam`, and `/jamoa` (community group link). Configurable notifications for owners.
-   **Mini App (Viewer Interface):** Features a personalized home page, bottom navigation (Home, Series, Search, Favorites, Profile), detailed movie/series pages with playback controls, search with filters, and a 3-step premium purchase flow. Supports smart auto-upload and consistent rules for series.

### System Design Choices

-   **Runtime & Language:** Node.js 24 and TypeScript 5.9.
-   **Bot Framework:** Telegraf v4.
-   **Web Server:** Express 5.
-   **Database:** PostgreSQL with Drizzle ORM.
-   **Frontend:** React + Vite for web-platform and Mini App.
-   **File Storage:** Telegram `file_id`.
-   **Networking:** Telegram bot directs to React Mini App, communicating with Express API and PostgreSQL. Integrates TMDB and Telegram API.
-   **Database Schema:** Includes tables for `owners`, `bots`, `viewers`, `content`, `series`, `premium_subscriptions`, `payments`, `commissions`, `admins`, `bans`, `support_tickets`, `referrals`, `auth_sessions`, `tariff_payments`, and `owner_payouts`.
-   **Deployment:** `.replit.app` domain initially, with plans for custom domains and Cloudflare.

## External Dependencies

-   **Telegram Bot API:** For bot functionality, Mini App integration, and `file_id` content storage.
-   **TMDB API:** For movie/series metadata, posters, and trailers.
-   **HUMO Bank:** Planned for automated payment confirmation and processing.