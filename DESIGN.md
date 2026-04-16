# Design System: 냠냠타임 (Yum Yum Time!)

> 서비스명: **냠냠타임** / Yum Yum Time!
> 마스코트: 햄스터 🐹

---

## Color Palette

### Primary Colors
- **Primary Pink**: `#FF69B4` - Use for primary actions, CTAs, accents, and active states
- **Cream Background**: `#F5EFE6` - Main background color for all pages
- **Light Pink**: `#FFB6E1` - Use for summary boxes, highlights, and secondary backgrounds
- **Yellow Accent**: `#FFE66D` - Use sparingly for special highlights and borders on important CTAs

### Neutral Colors
- **Dark Text**: `#2D2D2D` - Primary text color for headings and important content
- **Medium Text**: `#4A4A4A` - Body text and descriptions
- **Border Color**: `#2D2D2D` - All borders should be dark, 1-2px solid
- **White**: `#FFFFFF` - Card backgrounds, input backgrounds

## Typography

### Font Families
- **Headings**: Use bold, heavy sans-serif fonts (800-900 weight). Examples: Inter Black, Outfit ExtraBold, Poppins Black
- **Body**: Clean sans-serif (400-500 weight). Examples: Inter Regular, Outfit Regular

### Font Sizes & Hierarchy
- **Page Titles**: `text-5xl md:text-6xl` (48-60px) - Ultra bold, black weight
- **Section Headings**: `text-3xl md:text-4xl` (36-48px) - Ultra bold
- **Card Titles**: `text-sm md:text-base` (14-16px) - Uppercase, medium weight
- **Body Text**: `text-sm md:text-base` (14-16px) - Regular weight
- **Labels**: `text-xs md:text-sm` (12-14px) - Uppercase, semi-bold
- **Prices**: `text-lg md:text-xl` (18-24px) - Bold, often in pink

### Text Styles
- Headings should always be **very bold** (font-weight: 800-900)
- Use UPPERCASE for labels and small headings
- Never use font-weight below 500 for headings
- Maintain high contrast between headings and body text

## Layout & Spacing

### Container
- Max width: `1200px` for main content
- Padding: `px-4 md:px-8 lg:px-12`
- Use generous whitespace between sections: `py-12 md:py-16 lg:py-20`

### Grid System
- Product grids: 2 columns on mobile, 3-4 columns on tablet, 4-5 columns on desktop
- Gap between items: `gap-4 md:gap-6`
- Cards should have equal heights in the same row

### Spacing Scale
- Tight: `gap-2` (8px)
- Normal: `gap-4` (16px)
- Comfortable: `gap-6` (24px)
- Spacious: `gap-8 md:gap-12` (32-48px)

## Components

### Buttons

#### Primary Button
```
Style: Filled with primary pink background
Border: None
Border radius: rounded (5px)
Padding: px-8 py-3 md:px-10 md:py-4
Text: Uppercase, bold (font-weight: 700)
Hover: Slightly darker pink or scale transform
Shadow: None
```

#### Secondary Button
```
Style: Filled background (lighter color or white)
Border: None
Border radius: rounded (5px)
Padding: px-6 py-2 md:px-8 md:py-3
Text: Uppercase, semi-bold
Hover: Light pink background
Shadow: None
```

#### Icon Button (Add to Cart)
```
Style: Small square with pink background
Size: w-8 h-8 md:w-10 md:h-10
Icon: White plus sign or cart icon
Border: None
Border radius: rounded (5px)
Position: Often bottom-right of product cards
Shadow: None
```

### Cards

#### Product Card
```
Background: White
Border: 1px solid #2D2D2D
Border radius: rounded-none (0px)
Padding: p-4 md:p-6
Shadow: None (use borders instead of shadows)
Hover: Subtle scale or border color change

Layout:
- Product image (centered, on white/transparent background)
- Product name (uppercase, small text)
- Description (regular, gray text)
- Price (bold, pink, larger text)
- Add button (bottom-right corner)
```

#### Summary Card
```
Background: Light pink (#FFB6E1)
Border: 1px solid #2D2D2D
Border radius: rounded-none (0px)
Padding: p-6 md:p-8
Items inside: Clear spacing, uppercase labels
```

### Forms

#### Input Fields
```
Background: White
Border: 1px solid #2D2D2D
Border radius: rounded-none (0px)
Padding: px-4 py-3
Text: Regular weight, dark color
Focus: Pink border or thicker border
Labels: Uppercase, small, bold, positioned above input
```

#### Dropdown/Select
```
Same as input fields
Border radius: rounded-none (0px)
Icon: Chevron down in pink or dark color
```

#### Quantity Stepper
```
Layout: Minus button | Number | Plus button
Buttons: Square, no border, light gray background
Border radius: rounded (5px)
Size: w-8 h-8 or w-10 h-10
Text: Centered, bold
Hover: Slightly darker background
```

### Navigation

#### Header
```
Background: Cream (#F5EFE6) or white
Border bottom: 1px solid #2D2D2D
Height: Fixed height (e.g., h-16 md:h-20)
Layout: Logo left, nav items center, icons right
Items: Uppercase, medium weight, dark text
Spacing: Generous horizontal spacing between items
Icons: User and cart icons in pink
```

### Tabs
```
Layout: Horizontal list
Active tab: Light pink background
Inactive tab: White or transparent
Border: 1px solid dark on bottom of tab bar
Text: Uppercase, bold
Padding: px-6 py-3 md:px-8 md:py-4
Border radius: rounded-none (0px)
```

### Table
```
Container: bg-white, border border-dark
Border radius: rounded-none (0px)
Header: bg-light-pink (#FFB6E1), font-bold, uppercase
Cells: px-6 py-4, border-b border-dark
Rows: hover:bg-gray-50 transition
Text alignment: Left for text, right for numbers
Status badges inside cells for status columns
```

### Search Bar
```
Container: relative position
Input: w-full, border border-dark, pl-12 (if icon), pr-4, py-3
Border radius: rounded-none (0px)
Focus: border-pink
Button variant: Embedded button on the right, rounded (5px)
```

### Badges & Tags
```
Status Badges:
- Background: Colored light background (100 variant)
- Text: Colored dark text (800 variant)
- Padding: px-3 py-1
- Border radius: rounded (5px)
- Font: text-xs, font-bold, uppercase

Pill Badges:
- Same as status badges but with rounded-full
- Use primary colors (pink, yellow, dark)
```

### Progress Bar
```
Container: w-full, h-3, bg-gray-200
Fill: h-full, colored background (pink, green, yellow)
Border radius: rounded-none (0px) on container
Transition: transition-all duration-300 for fill
Label: text-sm, font-bold above bar
Percentage: text-sm, font-bold, colored to right
```

## 햄스터 이미지 에셋

### 저장 위치: `public/images/hamsters/`

| 에셋 | 파일명 | 용도 |
|---|---|---|
| 로고 | `logo.png` | 헤더, 진입 화면 |
| 🍍 파인애플 햄스터 | `hamster-pineapple.png` | 진입 화면 장식 |
| 🍟 해시브라운 햄스터 | `hamster-hashbrown.png` | 즉석식품 카테고리 아이콘 |
| 🍓 딸기 햄스터 | `hamster-strawberry.png` | 주문 완료 상태 |
| 🍪 과자 햄스터 | `hamster-chips.png` | 로딩 상태, 과자 카테고리 |
| 🍜 라면 햄스터 | `hamster-ramen.png` | 빈 상태 (간식 없을 때) |

### 햄스터 이미지 사용 가이드

| 화면 | 이미지 | 사용 방식 |
|---|---|---|
| 진입 화면 | 파인애플 햄스터 | 로고 옆 장식 |
| 로딩 중 | 과자 햄스터 | "냠냠 가져오는 중..." 메시지와 함께 |
| 빈 상태 (간식 0개) | 라면 햄스터 | "아직 간식이 없어요!" 메시지와 함께 |
| 주문 완료 | 딸기 햄스터 | "주문 완료!" 메시지와 함께 |
| 검색 중 | 과자 햄스터 | 바운스 애니메이션으로 표시 |

## Visual Style Principles

### General Rules
1. **No drop shadows** - Use borders instead of shadows for depth
2. **High contrast** - Always maintain strong contrast between elements
3. **Bold typography** - Headings should be very bold (800-900 weight)
4. **Clean backgrounds** - Product photos should be on white or transparent backgrounds
5. **Generous whitespace** - Don't crowd elements, let them breathe
6. **Consistent borders** - Always use 1-2px solid borders for cards, inputs
7. **Playful but clean** - Balance fun colors with minimalist structure

### Border Rules
- All cards: `border border-[#2D2D2D]` (1px)
- All buttons: No border
- All inputs: `border border-[#2D2D2D]` (1px)
- Tabs: `border border-[#2D2D2D]` (1px)

### Rounding Rules
- Cards: `rounded-none` (0px - sharp corners)
- Buttons: `rounded` (5px)
- Inputs: `rounded-none` (0px)
- Tabs: `rounded-none` (0px)
- Icon buttons: `rounded` (5px)
- Badges: `rounded` (5px)

### Animation & Interaction

#### Hover States
- Buttons: `hover:scale-105` or slightly darker
- Product Cards: `hover:scale-105`
- Table Rows: `hover:bg-gray-50`

#### Transitions
- All interactive elements: `transition-all duration-200 ease-in-out`
- Keep animations subtle and quick

## Do's and Don'ts

### Do:
✓ Use very bold headings (800-900 weight)
✓ Use 1px solid borders on cards, inputs, tables
✓ Maintain cream background (#F5EFE6) throughout
✓ Use pink (#FF69B4) for all primary actions and accents
✓ Use uppercase for labels, small headings, and badges
✓ Provide generous whitespace between sections
✓ Use sharp corners (0px radius) for cards, inputs, tables
✓ Use 5px border radius for buttons and badges
✓ Buttons have no borders - use background color only
✓ Use hamster images for loading, empty, and completion states
✓ Include proper loading and empty states with hamster mascot

### Don't:
✗ Don't use drop shadows
✗ Don't use gradient backgrounds
✗ Don't use font-weight below 800 for main headings
✗ Don't use rounded corners on cards, inputs, or tabs
✗ Don't use borders on buttons
✗ Don't use complex animations
✗ Don't replace hamster images with generic icons
