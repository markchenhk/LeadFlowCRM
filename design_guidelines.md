# EasyLeadFlow AI Lead Finder - Design Guidelines

## Design Approach

**System**: Material Design principles adapted for B2B SaaS, inspired by Linear's data presentation and Notion's clean information hierarchy. Focus on scannability, clear data hierarchy, and efficient decision-making workflows.

## Typography System

**Font Stack**: Inter (primary), SF Pro (fallback) via Google Fonts CDN

**Hierarchy**:
- Page Title: 2xl, semibold (AI Lead Finder)
- Section Headers: lg, semibold
- Card Company Names: base, semibold
- Card Labels: sm, medium (Industry, Location, Size)
- Card Values: sm, regular
- Match Score: xl, bold (percentage)
- Explanation Text: sm, regular, line-height relaxed
- Buttons: sm, medium
- Badge/Pill Text: xs, medium, uppercase tracking-wide

## Layout System

**Spacing Primitives**: Tailwind units 2, 4, 6, 8, 12, 16 (e.g., p-4, gap-6, m-8)

**Container Structure**:
- Main container: max-w-7xl, mx-auto, px-6
- Vertical rhythm: py-6 between major sections
- Card grid: grid gap-6, responsive columns

**Grid Breakpoints**:
- Mobile (base): Single column
- Tablet (md): 2 columns
- Desktop (lg): 3 columns

## Component Library

### Top Action Bar
- Horizontal flexbox, justify-between, items-center, pb-6, border-bottom
- Left: Page title with lead count badge (e.g., "127 Leads Found")
- Right: Generate button + credit display inline

**Generate New Leads Button**:
- Large prominent button, px-6, py-3, rounded-lg
- Icon (sparkles/magic wand from Heroicons) + "Generate New Leads" text
- Credit display integrated: "5 credits" in smaller text below or inline

### Filter System
- Horizontal pill navigation, gap-3, py-6
- Pills: px-4, py-2, rounded-full, border
- States: Default (border outline), Active (filled, semibold text)
- Options: "All Leads", "Pending Review (X)", "Accepted (X)", "Rejected (X)"

### Lead Cards

**Card Container**:
- Border, rounded-xl, p-6, shadow-sm
- Hover state: shadow-md transition
- Grid/flex layout with structured sections

**Card Header**:
- Company name (semibold, base size)
- Domain (sm, mono font for URLs)
- Match score badge: Circular or pill shape, positioned top-right
  - Large percentage number (e.g., "92%")
  - "Match" label below in xs
  - Use visual weight to make score prominent

**Card Body - Data Grid**:
- 2-column grid for key attributes, gap-3, pt-4, pb-4
- Each row: Label (muted, sm) | Value (regular, sm)
- Attributes: Industry | Size | Location | Revenue (if applicable)

**Matching Attributes Section**:
- Heading: "Why This Match" (xs, semibold, uppercase, tracking-wide, pb-2)
- Pills container: flex, flex-wrap, gap-2
- Pills: px-3, py-1, rounded-full, border, xs text
- Icons from Heroicons (checkmark, tag) preceding text
- Examples: "✓ Enterprise Focus", "✓ Tech Stack Match", "✓ Growth Stage"

**AI Explanation**:
- Border-top separator, pt-4, mt-4
- Heading: "AI Analysis" (xs, semibold, uppercase)
- Text: sm, line-height relaxed, max 2-3 lines
- Subtle background treatment (very light fill) to distinguish section

**Card Actions**:
- Horizontal button group, gap-3, pt-4, border-top
- Accept button: flex-1, py-2.5, rounded-lg, medium weight
- Reject button: flex-1, py-2.5, rounded-lg, outline style
- Icons: thumbs-up, thumbs-down from Heroicons

### Status Indicators
For accepted/rejected cards (when filtered):
- Subtle badge at top of card indicating status
- Accepted: checkmark icon + "Accepted" text
- Rejected: x icon + "Rejected" text
- Reduced opacity on rejected cards (0.6)

### Empty States
When no leads in filter:
- Center aligned, py-16
- Icon (folder-open or search from Heroicons), size 16
- Heading (lg, semibold): "No leads found"
- Description (sm): Context-specific message
- Action button if applicable

## Visual Hierarchy Principles

**Match Score Prominence**: Largest, boldest element per card - immediately scannable

**Information Layers**:
1. Company identity (name + domain)
2. Match score (visual anchor)
3. Core attributes (grid data)
4. Matching reasons (pills)
5. AI explanation (supporting detail)
6. Actions (decision point)

**Spacing Strategy**:
- Tight spacing (gap-2) for related data pairs
- Medium spacing (gap-4) between card sections
- Large spacing (gap-6) between cards
- Consistent padding (p-6) for card interior

## Interaction Patterns

**Card States**:
- Default: Clean, readable
- Hover: Elevated shadow, subtle scale (1.01)
- Accepted: Subtle success indicator, reduced prominence
- Rejected: Reduced opacity, subtle muted treatment

**Button Behaviors**:
- Primary actions: Solid fill with hover darken
- Secondary actions: Outline with hover fill
- Disabled: Reduced opacity, no pointer cursor

**Loading States**:
- Skeleton screens for cards during generation
- Shimmer animation on placeholder cards
- Progress indicator on Generate button when active

## Icons
**Library**: Heroicons (outline style for primary, solid for filled states)
**Usage**:
- Sparkles: Generate action
- Building/office: Company indicators  
- CheckCircle: Accepted status
- XCircle: Rejected status
- AdjustmentsHorizontal: Filter actions
- ChartBar: Match score visualization
- Tag: Attribute pills

No custom icons needed - Heroicons covers all use cases.