# Design Guidelines: Parental Control Child App

## Design Approach

**Hybrid Approach**: Material Design foundation with child-friendly adaptations inspired by Google Family Link and YouTube Kids.

**Rationale**: This utility-focused parental control app prioritizes clarity, safety, and ease of use for children while maintaining a clean, functional interface for monitoring and time management.

**Core Principles**:
- Clear visual hierarchy for app access and time limits
- Child-friendly but not overly playful (ages 8-14 target)
- High contrast for readability and accessibility
- Safe, contained environment feeling

## Color Palette

**Light Mode**:
- Primary: 217 91% 60% (Trustworthy blue)
- Primary Variant: 217 91% 50% (Darker blue for emphasis)
- Background: 0 0% 98% (Soft white)
- Surface: 0 0% 100% (Pure white for cards)
- Error/Limit: 0 72% 51% (Alert red for time limits)
- Success: 142 71% 45% (Green for available time)
- Text Primary: 217 20% 15% (Dark blue-grey)
- Text Secondary: 217 15% 45% (Medium grey)

**Dark Mode** (for evening use):
- Primary: 217 91% 65%
- Background: 217 25% 8%
- Surface: 217 20% 12%
- Text Primary: 0 0% 95%
- Text Secondary: 217 10% 70%

## Typography

**Font Families**:
- Primary: 'Inter' (Google Fonts) - clean, readable for all ages
- Headings: Inter 600-700 (semibold to bold)

**Type Scale**:
- App Card Titles: text-xl font-semibold (20px)
- Dashboard Header: text-3xl font-bold (30px)
- Time Remaining: text-2xl font-bold (24px)
- Body Text: text-base font-normal (16px)
- Small Labels: text-sm font-medium (14px)

## Layout System

**Spacing Primitives**: Use Tailwind units of 2, 4, 6, and 8 for consistency
- Component padding: p-6
- Card spacing: gap-6 or space-y-6
- Section margins: my-8
- Tight spacing: gap-2 or gap-4

**Grid System**:
- Mobile: Single column (grid-cols-1)
- Tablet: 2 columns (md:grid-cols-2)
- Desktop: 3 columns for app cards (lg:grid-cols-3)
- Max container width: max-w-7xl mx-auto

## Component Library

### App Dashboard Layout
- Full-height container with header and scrollable grid
- Sticky header showing total time remaining for the day
- App cards in responsive grid layout
- Floating action button for help/settings (bottom-right)

### App Cards (Primary Component)
- **Structure**: Elevated cards with rounded-2xl corners
- **Shadow**: shadow-lg with subtle hover elevation (hover:shadow-xl)
- **Content Layout**:
  - App icon/logo (64x64px circular)
  - App name (centered, text-xl font-semibold)
  - Time remaining bar (horizontal progress bar)
  - "Open App" button (full-width at bottom)
- **States**:
  - Active: Normal styling with primary color
  - Time Warning: Amber border when <15min remaining
  - Locked: Greyscale filter with red overlay indicator

### Time Tracking Display
- **Progress Bar Component**:
  - Height: h-3 rounded-full
  - Background: bg-gray-200 dark:bg-gray-700
  - Fill: bg-green-500 (available) transitioning to bg-amber-500 (warning) to bg-red-500 (exceeded)
  - Animated width transitions: transition-all duration-300
- **Time Label**: Display "45 min left" prominently above bar

### Lock Overlay (Critical Component)
- **Full-screen Modal**: fixed inset-0 z-50
- **Background**: bg-black/90 backdrop-blur-md
- **Content**:
  - Large lock icon (96x96px) in center
  - "Time Limit Reached" heading (text-3xl font-bold text-white)
  - Explanation text (text-lg text-gray-300)
  - Subtle pulsing animation on lock icon (animate-pulse)
  - No exit button (parent override only)

### Dashboard Header
- Sticky top bar (sticky top-0 z-40)
- Shows child's name/avatar (left)
- Total daily time budget (center, prominent)
- Date indicator (right)
- Bottom border with shadow for depth

### Iframe Container
- Full-screen overlay when app is opened (fixed inset-0 z-30)
- Top navigation bar with:
  - Back arrow (left)
  - App name (center)
  - Timer display (right, always visible)
- Iframe takes remaining space (h-full)
- Safe area padding for mobile notches

### Empty States
- When no apps available: Centered illustration with message
- Icon: Large checkmark or completed trophy
- Text: "All set for today!" or "No apps available right now"

## Visual Treatments

### Cards & Surfaces
- All cards: rounded-2xl with subtle shadows
- Hover states: Lift effect (transform scale-[1.02])
- Active app card: Ring effect (ring-4 ring-primary/20)

### Buttons
- Primary (Open App): bg-primary text-white rounded-xl px-8 py-4 font-semibold
- Secondary (Settings): outline variant with border-2
- Icon buttons: p-3 rounded-full hover:bg-gray-100

### Feedback & States
- Loading: Skeleton screens with pulse animation
- Success: Green checkmark toast notification
- Warning: Amber banner at top of card
- Error/Lock: Red overlay with blur effect

### Icons
- Use Heroicons (outline style for general UI, solid for emphasis)
- App icons: 64x64px circular containers
- Status icons: 24x24px inline with text
- Lock icon: 96x96px for overlay

## Interaction Patterns

### App Opening Flow
1. Card tap → Expand animation (200ms)
2. Iframe slides in from bottom (300ms ease-out)
3. Timer starts immediately in header
4. Background content blurs subtly

### Time Limit Warning
- At 15 min remaining: Card border turns amber
- At 5 min remaining: Gentle pulse on time display
- At 0: Immediate lock overlay with fade-in (400ms)

### Lock Trigger
- Smooth fade-to-black transition (500ms)
- Lock icon scales in with bounce effect
- Text fades in sequentially (stagger 100ms)

## Special Considerations

### Child-Friendly Design
- Large tap targets (minimum 48x48px)
- Clear, simple language throughout
- Visual feedback for all interactions
- No complex navigation patterns

### Safety & Security Visual Cues
- Locked apps: Clear greyscale treatment
- Time warnings: Color-coded (green → amber → red)
- No "hack" or "bypass" UI elements visible
- Parent override indicated by key icon (when implemented)

### Performance
- Lazy load app iframes (only when opened)
- Optimize shadow and blur effects for mobile
- Use CSS transforms for animations (GPU accelerated)
- Minimal JavaScript for lock overlay (pure CSS preferred)

### Accessibility
- WCAG AA contrast ratios maintained
- Focus indicators on all interactive elements (ring-2 ring-primary)
- Screen reader labels for all icons
- Dark mode automatically reduces eye strain

## Images

No hero images needed for this utility app. App icons/logos will be the primary visual elements. If placeholder app icons are needed, use simple, colorful geometric shapes or initials in circular containers.