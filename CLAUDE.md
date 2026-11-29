# Mall of Decor — Project Specification (`CLAUDE.md`)

## 1. Business & Brand Overview

- **Shop Name:** Mall of Decor
- **Business Type:** Home decor retail store (brand awareness and customer enquiries only — **no cart, no checkout, no online payments**)
- **Location:** Nellikode, Calicut (Kozhikode), Kerala, India
- **Google Maps:** [Mall of Decor on Google Maps](https://www.google.com/maps/place/MALL+OF+DECOR/@11.2644867,75.8112772,17z) (`11.2644867, 75.8112772`)
- **Planned Domain:** `https://mallofdecor.in`
- **Enquiry Notification Email:** `mallofdecor.sales@gmail.com`
- **Placeholders (to be updated later in `src/content/site.ts` and `.env`):**
  - Full street address, phone number, WhatsApp number (digits only, e.g. `91XXXXXXXXXX`), public email, opening hours, Instagram/Facebook links, and GA4 Measurement ID.

### Design & UX Direction

- **Visual Style:** Clean, white-first **Apple.com-inspired** standard website aesthetic (`#FFFFFF` and `#F5F5F7` backgrounds, `#1D1D1F` primary text, `#6E6E73` secondary text, `#D2D2D7` hairline dividers, spacious typography and card geometry) accented with subtle warm gold (`#D4AF37` / `#F5C518`) matching the **Mall of Decor** logo.
- **Retail Layout Inspiration:** Inspired by [allnet.one](https://www.allnet.one/) and [nikshan.com](https://www.nikshan.com/) — clear category navigation, promotional hero slider, time-bound active offers, product cards with stock badges and optional pricing ("Enquire for Price" when price is omitted), direct WhatsApp/Call CTAs, showroom locator, and brand strip.

---

## 2. Locked Tech Stack

- **Framework:** Next.js (App Router) + TypeScript (`strict: true`)
- **Package Manager:** `npm`
- **Styling & Media:** Tailwind CSS + `next/image` for all images
- **CMS & Database:** Custom React.js Admin Portal at `/admin` backed directly by **PostgreSQL** (`pg`) with PBKDF2-HMAC-SHA256 password hashing and AES-256-GCM (SHA-256 derived key) encrypted `HttpOnly` sessions
- **Email:** Resend (for enquiry notifications to `mallofdecor.sales@gmail.com`)
- **Code Quality:** ESLint (with `react/jsx-no-literals` enforced) + Prettier
- **Media Storage (Current):** Local disk storage (`media/` served via `/api/media/[filename]`) for development; cloud storage adapter (S3/R2/Vercel Blob) to be decided when deployment target (VPS vs Vercel) is chosen.

---

## 3. Critical Rule: Zero Hard-Coded Static Text

- **Every piece of static text** must live in `src/content/site.ts` and be exported as a typed `content` object:
  - Navigation labels, section headings, hero fallback copy, button labels, form labels, validation & success/error messages, footer text, SEO titles/descriptions, static image paths, and alt text.
- **Components must not contain hard-coded literal text in JSX.**
- Enforced via ESLint rule `react/jsx-no-literals` so `npm run lint` and builds fail if text is typed directly into a component.
- Dynamic catalog content (products, categories, brands, offers, showrooms, site settings) is fetched from Payload CMS / PostgreSQL.

---

## 4. Initial Product Categories

Initial 14 categories (managed in CMS, more to be added later):

1. Clocks
2. Metal Decor
3. Buddha
4. Islamic Decor
5. Paintings
6. Plants
7. Curios
8. Grass
9. Wallpaper
10. Mirrors
11. Pots
12. Vases
13. Flowers
14. Fountains

---

## 5. Pages & Global Layout

- **Global Chrome:** Responsive sticky header with mobile drawer menu, footer (address, hours, quick links, social links), and a floating WhatsApp button.
- **Pages:**
  1. **Home (`/`):** Hero slider, Shop by Category grid/strip, Current Offers, Featured Products, Showroom/Location section (with Google Maps link/embed), Brand strip.
  2. **Products (`/products`):** Listing with category filter, search query, and pagination. Shows both `available` and `sold out` products with clear status badges (inspired by Allnet's storefront clarity).
  3. **Product Detail (`/products/[slug]`):** Image gallery, description, specs table, optional price (or "Enquire for Price"), **"Enquire on WhatsApp"** button (pre-filled message containing product name and current page URL), and **"Call Now"** button.
  4. **Offers (`/offers` & `/offers/[slug]`):** Active offers list and offer detail page with linked products. Automatically filters out offers once `endDate` has passed.
  5. **Gallery (`/gallery`):** Responsive image grid showcasing the showroom and decor pieces.
  6. **About (`/about`):** Brand story, values, and store photography.
  7. **Contact (`/contact`):** Validated & spam-protected enquiry form (name, phone, message, optional product reference), showroom map, phone, WhatsApp, and opening hours.

---

## 6. Payload CMS Collections & Admin Features

- **Collections:**
  - `products`: `name`, `slug`, `category`, `brand`, `images`, `shortDescription`, `specs`, `price` (optional), `mrp` (optional), `featured` (boolean), `status` (`available` | `sold_out`)
  - `categories`: `name`, `slug`, `image`, `order`
  - `brands`: `name`, `slug`, `image`, `order`
  - `offers`: `title`, `slug`, `desktopBanner`, `mobileBanner`, `startDate`, `endDate`, `linkedProducts`, `ctaLabel`, `ctaLink`
  - `showrooms`: `name`, `address`, `phone`, `hours`, `mapLink`
  - `enquiries`: `name`, `phone`, `message`, `product`, `createdAt` (created via contact form submission)
  - `media`: uploaded images with `alt` text
  - `users`: auth-enabled collection with `admin` and `editor` roles
- **Globals:**
  - `site-settings`: hero slider items, featured section configuration
- **Additional CMS Features:**
  - **CSV Bulk Import** for products inside the admin/API workflow
  - **On-demand revalidation** (`revalidatePath` / `revalidateTag`) via Payload `afterChange` / `afterDelete` hooks so static pages update immediately when content is saved.

---

## 7. Quality, SEO, Security & Assets

- **Performance & Accessibility:** Mobile-first responsive design, `next/image` throughout, accessible contrast, keyboard navigation, alt text on all images, targeting **Lighthouse Mobile > 90**.
- **SEO:** Dynamic metadata sourced from `content.seo`, `src/app/sitemap.ts`, `src/app/robots.ts`, Open Graph tags, JSON-LD structured data (`LocalBusiness` and `Product`), and GA4 analytics placeholder.
- **Security:**
  - Server-side validation (Zod) and spam protection (honeypot field + IP rate limiting) on the enquiry endpoint.
  - All secrets restricted to `.env`, with `.env.example` committed to Git.
- **Assets (`public/images/`):**
  - **Provided (15 files to organize in Step 2):** Store logo (`Mall of Decor`), 3 Clocks (`Solar Quartz` leaf wall clock, `Solar Quartz` world map clock, twin-bell table clock), 3 Artificial Grass textures, 2 Buddha idols (white/gold and sandstone/gold inside showroom), 5 Metal Curios (Jeep, vintage classic car, train locomotive, roadster, chain-wheel motorcycle), and 1 Ceramic Vase (grey/gold inside showroom).
  - **Missing (labelled placeholders to be created in Step 2):** Hero slider wide banners, category thumbnails for categories without dedicated photos yet (Metal Decor, Islamic Decor, Paintings, Plants, Wallpaper, Mirrors, Pots, Flowers, Fountains), and dedicated wide showroom exterior/interior photos for About & Location sections.

---

## 8. Working Cadence

1. Clarifying questions + `CLAUDE.md` (**Step 1**)
2. Scaffold Next.js + TypeScript + Tailwind + ESLint (`react/jsx-no-literals`) + Prettier + `src/content/site.ts` + organize `public/images/` (**Step 2**)
3. Build global layout + Home page (**Step 3**)
4. Set up Payload CMS + PostgreSQL collections + sample seed data + CSV bulk import (**Step 4**)
5. Build remaining pages one at a time (`/products`, `/products/[slug]`, `/offers`, `/offers/[slug]`, `/gallery`, `/about`, `/contact`) (**Step 5**)
6. Add SEO, JSON-LD, sitemap/robots, performance tuning, and GA4 placeholder (**Step 6**)
7. Security & hard-coded text audit (**Step 7**)
8. Deployment guide (VPS / Vercel) + 1-page shop owner CMS guide (**Step 8**)

_Rule:_ Run `npm run lint` and `npm run build`, verify, and commit to Git after each working step. Wait for user confirmation before moving to the next step.
