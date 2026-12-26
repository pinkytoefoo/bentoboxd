# Design System Specification (DESIGN.md)

This document consolidates the established design rules and components for the Manga Rating Platform, built through collaborative taste refinement. All future UI development must adhere to these specifications.

## 🎨 Color
The platform must adhere to a strictly **achromatic color palette** (Black, White, and various shades of Gray). Accent colors must be derived solely from subtle shifts in contrast, never introducing saturation or hue.

## 🖼️ Components & Layout

### 1. Manga Card (Gallery View)
The card must maintain a clean, information-dense, but breathable structure.

**Structure:**
*   **Visual Anchor:** Manga cover art (2:3 aspect ratio) is the primary visual element.
*   **Metadata Zone:** A dedicated, non-primary area must be reserved underneath the cover art for secondary metadata. This area must house and clearly delineate the following fields: Format (e.g., Manhwa), Publication Status (e.g., Ongoing), and Start Date. This ensures scalability.

### 2. Manga Detail Page Header
This is the primary landing page component. It must use a clear two-column layout:

*   **Left Column:** Large Manga Cover Art.
*   **Right Column (Information Flow):**
    1.  **Title & Subtitle:** Highest priority, large, bold typography.
    2.  **Primary CTA:** A highly contrasting, solid-filled button (Black/White/Gray contrast) that reads "Read Chapter 1" or similar.
    3.  **Quick Facts:** Immediately follow the CTA, displaying secondary metadata (Genre tags, Format, Status) horizontally for quick scanning.
    4.  **Rating Widget:** Follows the Quick Facts.
    5.  **Synopsis:** The main body text, using standard body text size.

### 3. Rating Widget (Core Component)
This widget must be a single, cohesive component serving both display and interaction roles.

**Average Rating Display:**
*   Displays the numerical average score (e.g., **4.5**).
*   Visual representation uses a row of 5 stars. Filled stars must use a **solid Black fill**, and empty stars must use a **light Gray outline**.
*   Should include the total count of votes (e.g., `(1,240 ratings)`).

**User Submission (Interaction):**
*   Must be triggered by a visible, high-contrast button.
*   The input mechanism must be a row of 5 clickable/hoverable stars, providing immediate visual feedback when hovering (solid Black fill up to the current star).
*   **Polish:** Submission must trigger a brief, contained visual confirmation animation.

***
**Conclusion:** All future implementations must follow this structured, achromatic, and hierarchical design guide.
***