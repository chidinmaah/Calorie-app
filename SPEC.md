# Calorie Tracker - SPEC.md

## Concept & Vision

A sleek, modern nutrition tracking app inspired by Yazio that feels like a premium health companion. The interface should feel motivating and empowering—users should enjoy opening the app and feel in control of their wellness journey. Dark theme with vibrant accent colors creates focus while being easy on the eyes.

## Design Language

### Aesthetic Direction
Modern glassmorphism meets clean minimalism. Inspired by premium fitness apps like Yazio, Whoop, and MyFitnessPal Pro. Dark backgrounds with glowing accents create depth and visual hierarchy.

### Color Palette
- **Primary**: `#6366f1` (Indigo) - main actions and highlights
- **Secondary**: `#8b5cf6` (Purple) - secondary elements
- **Success**: `#22c55e` (Green) - positive indicators, under goal
- **Warning**: `#f59e0b` (Amber) - caution states
- **Danger**: `#ef4444` (Red) - over goal, destructive actions
- **Background**: `#0f172a` (Slate 900) - main background
- **Surface**: `#1e293b` (Slate 800) - cards and elevated surfaces
- **Surface Light**: `#334155` (Slate 700) - inputs, secondary surfaces
- **Text Primary**: `#f8fafc` (Slate 50)
- **Text Muted**: `#94a3b8` (Slate 400)
- **Border**: `#475569` (Slate 600)

### Typography
- **Primary Font**: Inter (Google Fonts) - clean, modern sans-serif
- **Fallback**: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif
- **Headings**: 700 weight, tight letter-spacing
- **Body**: 400/500 weight, comfortable line-height (1.5)

### Spatial System
- Base unit: 4px
- Card padding: 20-24px
- Section gaps: 20px
- Border radius: 12px (cards), 10px (buttons/inputs), 50% (avatars/icons)

### Motion Philosophy
- Transitions: 200-300ms ease-out for interactions
- Progress animations: 500ms ease for smooth value changes
- Micro-interactions: subtle scale (1.02) on hover, press effect (0.98)
- Tab transitions: fade + slide (200ms)
- Modal: fade in (200ms) with scale from 0.95 to 1

### Visual Assets
- Icons: Lucide Icons (consistent stroke weight, modern aesthetic)
- Charts: Custom SVG circular progress rings
- Decorative: Subtle gradient overlays on headers

## Layout & Structure

### Overall Architecture
- **Header**: Fixed app title with date navigation and settings
- **Tab Navigation**: Horizontal scrollable tabs for main sections
- **Main Content**: Scrollable area with section-specific content
- **Floating Action**: Quick-add FAB for fast food/exercise entry

### Tab Sections
1. **Dashboard** (Home) - Overview with calorie ring, macro summary, quick stats
2. **Food** - Meal logging, food search, meal breakdown
3. **Exercise** - Workout logging, activity tracking
4. **Body** - Biometrics, weight tracking, measurements
5. **Insights** - Charts, trends, mood tracking, fasting tracker

### Responsive Strategy
- Mobile-first design (max-width: 480px primary target)
- Tablet: 2-column layouts where appropriate (max-width: 768px)
- Desktop: Centered container (max-width: 600px), increased whitespace

## Features & Interactions

### Dashboard Tab
- Circular progress ring showing calories consumed vs goal
- Remaining calories prominently displayed
- Quick macro summary (protein, carbs, fat) with progress bars
- Additional nutrients mini-cards (sugar, fiber, sodium)
- Quick action buttons: Add Food, Log Exercise, Log Weight
- Daily streak counter
- Motivational quote card

### Food Tab
- **Meal Categories**: Breakfast, Lunch, Dinner, Snacks (with individual progress)
- **Add Food Form**:
  - Food name (required)
  - Calories (required)
  - Protein, Carbs, Fat (g)
  - Sugar, Fiber, Sodium (mg) - expandable section
  - Serving size
  - Meal type selector
  - Quick-add from recent foods
- **Food List**: Scrollable list grouped by meal
- **Meal Totals**: Per-meal calorie summary
- **Food Entry Actions**: Edit, delete, copy to another meal

### Exercise Tab
- **Activity Types**: Cardio, Strength, Flexibility, Sports, Other
- **Exercise Log Form**:
  - Activity type selector
  - Duration (minutes)
  - Calories burned
  - Intensity (Low/Medium/High)
  - Notes
- **Today's Exercises**: List with time and calories
- **Weekly Summary**: Calories burned this week

### Body Tab (Biometrics)
- **Weight Tracking**:
  - Current weight display
  - Weight history chart (line graph)
  - Add weight button
  - Goal weight setting
  - Change indicator (up/down arrow with difference)
- **Measurements**:
  - Body fat %
  - Waist, Chest, Arms, Thighs
  - Unit toggle (metric/imperial)
- **Health Vitals**:
  - Blood pressure (systolic/diastolic)
  - Heart rate
  - Sleep hours

### Insights Tab
- **Mood Tracker**:
  - 5-point scale with emojis (Terrible to Great)
  - Notes field
  - Mood history (last 7 days mini-chart)
- **Fasting Tracker**:
  - Current fasting state (active/not active)
  - Start/stop fasting button
  - Fasting goal (16:8, 18:6, 20:4, custom)
  - Fasting history
  - Timer showing current fast duration
- **Trends**:
  - Weekly calorie average
  - Weight trend (up/down/stable)
  - Exercise frequency
  - Water intake

### Snacks Feature
- Quick-access snack button from dashboard
- Pre-set snack quick-add options
- Recent snacks list
- Custom snack presets (user-defined favorites)

### LocalStorage Data Structure
```javascript
{
  goals: {
    calories: number,
    protein: number,
    carbs: number,
    fat: number,
    sugar: number,
    fiber: number,
    sodium: number,
    weight: number
  },
  entries: {
    [date]: {
      foods: [{ id, name, calories, protein, carbs, fat, sugar, fiber, sodium, mealType, timestamp }],
      exercises: [{ id, name, type, duration, calories, intensity, timestamp }],
      biometrics: { weight, bodyFat, measurements: {}, bloodPressure, heartRate, sleep },
      mood: { level: 1-5, notes: string, timestamp },
      fasting: { active: boolean, startTime: timestamp, goal: string }
    }
  },
  settings: {
    unit: 'metric' | 'imperial',
    theme: 'dark' | 'light'
  },
  snackPresets: [{ name, calories, protein, carbs, fat }]
}
```

### Error States
- Empty food log: Friendly illustration with "Start tracking your day"
- No exercise logged: "Log your first workout today"
- Invalid input: Inline red text below field, field border turns red
- Storage full: Warning message with suggestion to clear old data

### Edge Cases
- Over calorie goal: Ring turns red, shows "+X kcal over"
- Fasting while over goal: Special visual state
- Midnight rollover: Auto-save current day, start fresh

## Component Inventory

### Circular Progress Ring
- States: Under goal (primary), At goal (success), Over goal (danger)
- Animated stroke-dashoffset transition
- Center: Current/Goal text

### Macro Progress Bar
- Horizontal bar with percentage fill
- Color coded: Protein (blue), Carbs (amber), Fat (red)
- Label above, value inside or beside

### Tab Button
- States: Default (muted), Active (primary with underline), Hover (slight glow)
- Icon + label
- Badge for notifications (optional)

### Card Component
- Surface background with subtle border
- Header with title and optional action
- Content area with consistent padding

### Form Input
- States: Default, Focus (primary border glow), Error (red border), Disabled (muted)
- Label above, helper/error text below
- Numeric inputs with increment/decrement

### Food Entry Item
- Meal indicator (colored dot)
- Food name and calories
- Expandable macro details
- Timestamp
- Swipe actions (edit/delete) on mobile

### Exercise Entry Card
- Activity icon
- Name, duration, calories burned
- Intensity badge

### Mood Selector
- 5 emoji buttons in a row
- Selected state: scaled up with glow
- Unselected: muted

### FAB (Floating Action Button)
- Fixed position bottom-right
- Primary color
- Plus icon
- Expandable menu for quick actions

## Technical Approach

### Stack
- Pure HTML5, CSS3, JavaScript (ES6+)
- No frameworks or build tools
- Google Fonts (Inter) via CDN
- Lucide Icons via CDN

### Architecture
- Single HTML file with semantic structure
- CSS custom properties for theming
- ES6 modules pattern (all in one file, IIFE pattern)
- Event delegation for dynamic content
- LocalStorage with JSON serialization

### Key Implementation Details
- Debounced localStorage writes
- Date-based data partitioning
- UUID generation for entries
- Responsive breakpoints via CSS media queries
- CSS Grid and Flexbox for layouts
- CSS animations and transitions for motion
- Form validation with HTML5 + custom JS
- Chart rendering with SVG (no external library)
