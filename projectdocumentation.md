# 📘 Codetrace Project Documentation

This documentation provides a comprehensive description of **Codetrace**, a personal performance analyzer for competitive programmers on the Codeforces platform.

---

## 1. Executive Summary & Objective

In competitive programming, training efficiency is the primary driver of skill acquisition. Programmers frequently hit plateaus because:

1.  They repeat topics they are already comfortable with (resulting in flat rating trends).
2.  They attempt problems that are too difficult (leading to frustration and wasted time).
3.  They lack objective data on their actual topic-level accuracy.

**Codetrace** addresses these problems by fetching historical submission records directly from the public Codeforces APIs, calculating performance statistics (accuracy, activity streaks, tag success rates, difficulty curves), and automatically generating an adaptive practice recommendation list tailored to target weak areas at a difficulty slightly above their current rating level.

---

## 2. Technical Stack and Choice Justification

| Layer             | Technology                | Rationale                                                                                                         |
| :---------------- | :------------------------ | :---------------------------------------------------------------------------------------------------------------- |
| **Framework**     | **React 19 & TypeScript** | React 19 provides high-performance rendering. TypeScript ensures full type safety across API objects.             |
| **Routing / SSR** | **TanStack Start**        | Enables robust, nested, file-based routing and Server-Side Rendering (SSR) in a single unified project structure. |
| **Styling**       | **Tailwind CSS v4**       | A utility-first CSS framework with compiled CSS performance and support for modern color formats (OKLCH).         |
| **Charts**        | **Recharts**              | Lightweight, highly responsive, SVG-based charts native to React.                                                 |
| **Data Fetching** | **TanStack Query v5**     | Provides client-side state caching, deduplication of fetch calls, and query state loading handles.                |

---

## 3. Detailed Component Architecture

The project conforms to a clean, scalable folder architecture:

### 1. Routing Entry Points

- **Client Hydration (`src/start.ts`)**: Initializes the client-side TanStack Router instance and attaches an error middleware to intercept unhandled exceptions and render a clean, branded error UI.
- **Server Entry (`src/server.ts`)**: Integrates with Cloudflare modules (via `wrangler.jsonc`) to support SSR. It includes fallback middleware that catches catastrophic rendering errors from Vinxi/H3 and converts them to standard error views.
- **Global Layout (`src/routes/__root.tsx`)**: Establishes the head tags, meta titles, Google Fonts preload configurations (`Space Grotesk` and `JetBrains Mono`), and registers the TanStack Query client context.

### 2. Main Dashboard Component (`src/routes/index.tsx`)

- Houses the query handler that calls the API client concurrently.
- Updates component states (`idle`, `loading`, `error`, `ready`).
- Sub-renderers:
  - `Header` & `Hero`: User interface header and handle submission form.
  - `ProfileCard`: User rank title, name, organization, avatar image, current/max rating, and hardest solved problem.
  - `Stats Grid`: Problems solved, accuracy percentage, and current/best streaks.
  - `Charts Grid`:
    - **Contest Rating Trend**: An Area chart plotting rating progression.
    - **Topic Mastery**: A Radar chart mapping the user's accuracy across their top 8 most attempted tags.
    - **Difficulty Distribution**: A Bar chart displaying unique solved problems in difficulty buckets from 800 to 3000.
    - **Activity Heatmap**: A custom 180-day grid representing solved problems count by day.
  - `Strengths & Weaknesses Panel`: Solved vs attempted metrics for weak and strong topics.
  - `Recommendations Panel`: Renders clickable cards mapping the recommended problems.

### 3. Core Engine (`src/lib/codeforces.ts`)

- **API Fetching**:
  - `getUserInfo(handle)`: Retrieves User object.
  - `getUserSubmissions(handle, count)`: Retrieves up to 1,500 submissions.
  - `getUserRating(handle)`: Retrieves contest rating history.
  - `getProblemPool()`: Fetches the entire pool of active Codeforces problems.
- **Analysis Logic**:
  - Uniqueness filter: Submissions are filtered for `verdict === "OK"`. A set containing `"contestId-index"` keys prevents duplicate counts.
  - Streak tracking: Compiles the 180-day activity map and scans from the end backward to calculate the current active streak, and left-to-right to identify the maximum active streak.
  - Weakness Thresholds: A tag is classified as **Weak** if attempting it $\ge 5$ times yields an accuracy $< 50\%$. It is classified as **Strong** if attempting it $\ge 5$ times yields an accuracy $\ge 75\%$.

---

## 4. Problem-Solving & Scoring Algorithm

The adaptive recommendation system scores available problems to find the best fit.

### Scoring Formula

$$\text{Score}(p) = (\text{WeakTagsOverlap}(p) \times 2) + \text{RatingFit}(p)$$

- **Weak Tags Overlap**: For each tag in a candidate problem $p$, if the tag is classified as a weakness, the score increases by $2.0$.
- **Rating Fit**: Computes the absolute difference between the candidate rating and the user's target rating (current rating $+ 100$). A penalty factor applies if the difference exceeds $400$.
  $$\text{RatingFit}(p) = 1 - \frac{|p.\text{rating} - (\text{UserRating} + 100)|}{400}$$

This guarantees that:

1.  Problems addressing weak topics are prioritized.
2.  Recommended problems are within a reasonable skill range (typically $+100$ to $+300$ above their current rating) to push growth without being impossible.
3.  Solved problems are strictly filtered out using a hashed set `solvedSet`.

---

## 5. System Integration & Error Handling

To ensure production stability, Codetrace implements structured validation:

- **API Failure Handling**: If the public Codeforces API is offline or returns an error (e.g. user does not exist), the Promise catch block rejects gracefully and sets the state to `error` with a descriptive message (e.g., "User not found" or "Failed to fetch").
- **Catastrophic SSR Recovery**: Vinxi/h3 middleware captures any unhandled crashes during server rendering. `src/lib/error-capture.ts` intercepts these errors out-of-band and serves a responsive, clean HTML fallback error template instead of showing raw browser crashes.
- **Typescript Safety**: Explicit interface typings for API payloads eliminate runtime crashes from missing properties.

---

## 6. Verification Strategy & Validation Checks

Use the following verification process to confirm the application functions perfectly:

### Step 1: Install & Sync Dependencies

```bash
npm install
```

_Checks: Verifies that packages resolve correctly without peer-dependency conflicts._

### Step 2: Build Compilation

```bash
npm run build
```

_Checks: Verifies TypeScript compilation, route tree generation, and Vite environment bundling._

### Step 3: Linting Compliance

```bash
npm run lint
```

_Checks: Verifies code quality, clean syntax, type safety, and formatting compliance._

### Step 4: End-to-End Functional Test

1.  Run `npm run dev` and navigate to `http://localhost:3000`.
2.  Input `tourist` and click `Analyze`. Verify that:
    - Profile photo loads.
    - Total solved count matches Codeforces records.
    - Radar chart renders correct tag dimensions.
    - Practice recommendations show 8 active links.
3.  Input an invalid handle (e.g., `invalid_handle_xyz_123`) and click `Analyze`. Verify that the dashboard gracefully transitions to an error panel explaining that the handle could not be analyzed.
