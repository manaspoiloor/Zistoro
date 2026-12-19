# Zistoro: Design System

> quiet boutique elegance. Wear Your Style.

Brand: **ZISTORO™**, women's wear (co-ord sets, kurtis). Audience: women 18-35, Kerala.
Mood: minimal, editorial, warm, modest and modern. The photos carry the page; the interface stays calm.

## 1. Colours

| Token | Hex | Use |
|---|---|---|
| `--bg` | `#FEFAF6` | Page background (warm cream, same as logo) |
| `--surface` | `#F6EFE6` | Cards, alternate sections |
| `--ink` | `#111111` | Headings, body text, primary button |
| `--ink-soft` | `#5B554E` | Secondary text |
| `--gold` | `#8F7650` | Accent: taglines, small labels, links, thin rules |
| `--gold-soft` | `#D9CBB4` | Borders, dividers |
| `--whatsapp` | `#25D366` | WhatsApp icon only, never a large fill |

Rules:
- 90% cream and black, gold only as a small accent.
- No gradients, no purple, no bright colours.
- Text on cream must be `--ink` or `--ink-soft` (gold is for large or decorative text only, for contrast).

## 2. Typography

- **Headings:** `Cormorant Garamond` (serif, light/regular, 400-500), fallback `Georgia, serif`. Uppercase with wide letter-spacing (0.12em) for the wordmark and section labels.
- **Body / UI:** `Jost` (clean geometric sans), fallback `system-ui, sans-serif`.
- Malayalam text: `Noto Sans Malayalam`.
- Load from Google Fonts with `display=swap`.

| Role | Size (mobile / desktop) | Weight | Notes |
|---|---|---|---|
| Hero headline | 40px / 72px | 400 | line-height 1.05, max 6 words |
| Section title | 28px / 44px | 400 | |
| Small label | 12px | 500 | uppercase, letter-spacing 0.2em, gold |
| Body | 16px / 17px | 400 | line-height 1.65 |
| Price | 18px | 500 | |

## 3. Spacing and layout

- Base unit 8px. Section padding: 72px mobile, 120px desktop.
- Max content width 1200px, side padding 20px mobile, 40px desktop.
- Generous empty space. When in doubt, add more.
- Mobile first. Product grid: 2 columns on mobile, 3 on tablet, 4 on desktop.

## 4. Shape and effects

- Radius: 0 to 2px for images and buttons (sharp, editorial). Pills only for small tags.
- Borders: 1px solid `--gold-soft`.
- Shadows: none, or a very soft `0 8px 30px rgba(17,17,17,0.06)` on hover only.
- Images: 3:4 portrait ratio for product photos, `object-fit: cover`.

## 5. Components

**Navbar:** cream background, thin bottom border. Centered ZISTORO wordmark (logo image), links left (Shop, About, Contact), WhatsApp/bag icon right. Mobile: hamburger with a full-screen cream menu. Sticky, no heavy shadow.

**Hero:** one headline, one line of supporting text, one primary button, one large portrait photo. No second button.

**Primary button:** black fill, cream text, uppercase, letter-spacing 0.14em, padding 16px 32px, radius 0. Hover: gold fill.
**Secondary button:** text link with a gold underline.

**Product card:** photo (3:4), product name (serif), price, small label (e.g. CO-ORD SET). Second photo on hover (desktop). Button below: "Order on WhatsApp".

**CTA section:** surface background, centered. One goal: WhatsApp order. Button label specific (e.g. "Order this set on WhatsApp"), microcopy below: "Cash on delivery • Delivery in 3-5 days".

**Footer:** large ZISTORO wordmark, columns (Shop, Help, Follow), WhatsApp, Instagram, email, then © line with Privacy Policy, Terms, Return Policy. Dark `--ink` background with cream text. Stack columns on mobile.

## 6. Motion

- Subtle only: fade-up on scroll (opacity + 16px translate, 600ms ease-out), image hover zoom 1.03.
- Must respect `prefers-reduced-motion`.

## 7. Voice

- Short, warm, confident. English headlines, Malayalam allowed in supporting copy.
- Tagline: **Wear Your Style**.
- Never copy other brands' words or images.

## 8. Do and don't

- Do: lots of whitespace, large photos, one action per section.
- Do: keep Privacy, Terms and Return links.
- Don't: purple gradients, flat line icons in three identical cards, stock-template layouts, more than two typefaces.
