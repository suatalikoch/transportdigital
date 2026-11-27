# DESIGN PHILOSOPHY & DESIGN SYSTEM SPECIFICATION

## 1. Core Visual Principle: Apple Glassmorphism (macOS / iOS HIG)

All UI surfaces strictly follow Apple's Human Interface Guidelines (HIG) with modern frosted-glass material design (Liquid Glass / Vibrancy), crisp typography, clean micro-interactions, and ultra-consistent metric tokens.

---

## 2. Mathematical Spacing System (Strict 8pt Grid)

**Strict Rule:** No random padding, margins, or dimensions (e.g. NEVER use 5px, 7px, 11px, 13px, or 15px arbitrarily). Every spacing, dimension, and offset MUST adhere to this strict geometric scale:

| Token | Value | Allowed Use Cases |
| :--- | :--- | :--- |
| `space-1` | **4px** | Micro gaps, icon-to-label badge gaps, fine borders |
| `space-2` | **8px** | Compact padding, button horizontal icon gaps, tag padding |
| `space-3` | **12px** | Input field vertical padding, compact card internal padding |
| `space-4` | **16px** | Standard container padding, form field gaps, list row padding |
| `space-5` | **20px** | Medium section spacing |
| `space-6` | **24px** | Standard card internal padding, layout column gaps |
| `space-8` | **32px** | Section margins, modal dialog padding, major component gutters |
| `space-10` | **40px** | Dashboard widget grid gaps |
| `space-12` | **48px** | Page headers, top navigation heights, hero paddings |
| `space-16` | **64px** | Major page section divisions |

---

## 3. Corner Radii Hierarchy (Standardized Radii Tokens)

Every element category has one and only one permissible border radius. Never mix or invent values:

| Element Type | Token | Radius Value | Notes |
| :--- | :--- | :--- | :--- |
| **Pill / Badges / Status Chips** | `radius-full` | `9999px` | Circular ends only |
| **Small Controls / Buttons / Inputs** | `radius-md` | `8px` | Buttons, inputs, dropdown triggers |
| **Cards / Panels / Floating Sheets** | `radius-lg` | `16px` | Warehouse inspection cards, telemetry panels |
| **Modals / Master Windows / Overlays** | `radius-xl` | `24px` | Main 3D viewport containers, primary dialogs |
| **Inner Nested Containers** | *Derived* | `Outer Radius - Padding` | E.g., inner card inside 16px card with 8px pad = 8px |

---

## 4. Glassmorphism Tokens (Apple Vibrancy & Material Palette)

Both Dark and Light themes strictly emulate macOS Sonoma / iOS 18 translucent glass materials (Vibrancy & System Materials), adhering to Apple's Human Interface Guidelines.

### A. Dark Mode (Default Operations Console - "macOS Midnight Glass")
- **Canvas Base Background:** `#0B0F19` (Deep Cosmic Slate)
- **3D Fog & Horizon:** `#090D16`
- **Surface Level 1 (Glass Panel):**
  - Background: `rgba(18, 24, 38, 0.65)`
  - Backdrop Blur: `backdrop-filter: blur(20px) saturate(180%)`
  - Border: `1px solid rgba(255, 255, 255, 0.12)`
  - Shadow: `0 8px 32px 0 rgba(0, 0, 0, 0.37)`
  - Text Primary: `#F8FAFC`
  - Text Muted: `#94A3B8`
- **Surface Level 2 (Floating Popover / Inspector):**
  - Background: `rgba(28, 36, 56, 0.78)`
  - Backdrop Blur: `backdrop-filter: blur(30px) saturate(200%)`
  - Border: `1px solid rgba(255, 255, 255, 0.2)`
  - Shadow: `0 16px 48px 0 rgba(0, 0, 0, 0.55)`
- **Grid Lines:** `Cell: #1E293B`, `Section: #334155`

### B. Light Mode ("Apple Crystal Glass / Cupertino Daylight")
- **Canvas Base Background:** `#F1F5F9` (Clean Platinum Aluminum)
- **3D Fog & Horizon:** `#E2E8F0`
- **Surface Level 1 (Glass Panel):**
  - Background: `rgba(255, 255, 255, 0.72)`
  - Backdrop Blur: `backdrop-filter: blur(20px) saturate(190%)`
  - Border: `1px solid rgba(255, 255, 255, 0.8)`
  - Shadow: `0 8px 32px 0 rgba(0, 0, 0, 0.08), 0 1px 2px 0 rgba(0, 0, 0, 0.04)`
  - Text Primary: `#0F172A`
  - Text Muted: `#64748B`
- **Surface Level 2 (Floating Popover / Inspector):**
  - Background: `rgba(255, 255, 255, 0.88)`
  - Backdrop Blur: `backdrop-filter: blur(32px) saturate(200%)`
  - Border: `1px solid rgba(255, 255, 255, 0.95)`
  - Shadow: `0 20px 48px 0 rgba(0, 0, 0, 0.12), 0 2px 4px 0 rgba(0, 0, 0, 0.04)`
- **Grid Lines:** `Cell: #CBD5E1`, `Section: #94A3B8`

### C. Universal Apple Accents & Status Indicators
- **Electric Blue (Active / Selected):** `#007AFF`
- **Emerald Green (Normal / Operational):** `#34C759`
- **Amber Orange (Warning / Queued):** `#FF9500`
- **Crimson Red (Critical / Geofence Breach):** `#FF3B30`
- **System Purple (Hub / Facilities):** `#AF52DE`
- **Slate Inactive / Neutral:** `#8E8E93`

---

## 5. Typography Standards

System Font Stack:
`-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Segoe UI", Roboto, Helvetica, Arial, sans-serif`

- **Display Titles:** `28px / Line Height: 34px / Weight: 600 / Tracking: -0.02em`
- **Card / Widget Headers:** `18px / Line Height: 24px / Weight: 600 / Tracking: -0.01em`
- **Body Text:** `14px / Line Height: 20px / Weight: 400 / Tracking: 0`
- **Telemetry & Monospace (Coordinates, Lat/Long, Sensor values):**
  `"SF Mono", "JetBrains Mono", Consolas, monospace / 12px / Line Height: 16px`

---

## 6. Anti-Spaghetti UI Code Rules

1. **Zero Raw Inline Hex Colors or Pixels:** Everything MUST be consumed via CSS variables or Tailwind tokens (`bg-glass-surface`, `p-space-4`, `rounded-radius-lg`).
2. **Component Isolation:** 
   - 3D Canvas logic MUST remain strictly in its dedicated layer (`/components/viewport3d/`).
   - UI Overlay panels MUST communicate with 3D elements strictly via typed Zustand / Pinia state stores (e.g. `useFleetStore((state) => state.selectedTruckId)`).
3. **Never embed 3D rendering loops directly inside standard UI components.**
