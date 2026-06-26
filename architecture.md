# 🏗️ Codetrace System Architecture

This document provides a detailed description of the system architecture, component design, data flow, and technology choices for **Codetrace**.

---

## 1. Main Idea & Objectives

Competitive programming platforms like Codeforces offer thousands of problems, but developers and students often struggle to target their training hours effectively. The core idea of **Codetrace** is to automate profile audits and turn raw submission history into an **adaptive training plan**.

### Objectives
*   **Eliminate Practice Guesswork**: Analyze users' tag-level submission history to pinpoint topics where their accuracy is low despite multiple attempts.
*   **Encourage Progression**: Recommend problems rated slightly above the user's current rating (i.e. $+100$ to $+300$ points) to challenge them without causing discouragement.
*   **Leverage Public Datasets**: Work out-of-the-box using the public, rate-limited Codeforces API, avoiding login forms or local database requirements.
*   **Maximize Speed & UX**: Create a responsive dashboard experience utilizing client-side calculations and rendering.

---

## 2. System Architecture & Design

Codetrace uses **TanStack Start** as its meta-framework. It leverages Server-Side Rendering (SSR) built and bundled with **Vite** for the base layout, and transfers control to the client-side single-page application (SPA) during hydration.

### High-Level Component Relationship

```mermaid
graph TD
    User([Browser Client]) <--> |HTTP / Hydration| Router[TanStack Router]
    
    subgraph "SSR Server Environment"
        Router <--> |Vite Dev/Prod Server| SSR[Server Entry - server.ts]
        SSR --> |Bridges / SSR render| ClientHTML[Hydrated Client Bundle]
    end
    
    subgraph "External Integration"
        ClientHTML --> |Async Fetch Requests| CF_API[Codeforces Public API]
    end
    
    CF_API --> |JSON Responses| AnalysisEngine[Codetrace Engine - src/lib/codeforces.ts]
    AnalysisEngine --> |Metrics & Problem Pool| UIRender[UI Dashboard Renderer - src/routes/index.tsx]
```

### Server vs. Client Boundary

```mermaid
sequenceDiagram
    autonumber
    Browser->>Server: Request '/' (URL hit)
    note over Server: server.ts Entrypoint
    Server->>Server: Render Root HTML shell (head, styles, fonts)
    Server-->>Browser: Return raw HTML document
    note over Browser: Hydration Phase
    Browser->>Browser: Bind event listeners, start TanStack Query
    note over Browser: Active SPA Phase
    Browser->>Codeforces API: Fetch profile, submissions, and problems (client-side)
    Codeforces API-->>Browser: Return JSON responses
    Browser->>Browser: Execute analysis calculations & render SVG charts
```

*   **Server-Side (SSR)**: Generates the initial HTML markup, links stylesheet bundles, preloads custom typography, and captures initialization failures via specialized middleware (`error-capture.ts`).
*   **Client-Side (Hydration)**: Boots up the TanStack Query client, manages user input states, handles API operations directly, runs metrics processing, and renders charts.

---

## 3. Data Flow & Execution Sequence

When a user submits a Codeforces handle, the application initiates the following data flow:

```mermaid
sequenceDiagram
    autonumber
    actor User as competitive Programmer
    participant Browser as Codetrace UI
    participant CF as Codeforces API
    participant Engine as Analysis & Recommendation Engine
    
    User->>Browser: Enter handle (e.g. tourist) & click "Analyze"
    Browser->>Browser: Set State to "loading"
    par Fetch Profile Info
        Browser->>CF: GET /user.info?handles=tourist
        CF-->>Browser: Return User Profile (Rating, Rank, Avatar)
    and Fetch Submissions
        Browser->>CF: GET /user.status?handle=tourist&count=1500
        CF-->>Browser: Return 1500 Submissions (Verdict, Problem Tags, Time)
    and Fetch Rating Changes
        Browser->>CF: GET /user.rating?handle=tourist
        CF-->>Browser: Return Contest Rating History
    and Fetch Problem Pool
        Browser->>CF: GET /problemset.problems
        CF-->>Browser: Return 8000+ Available Problems
    end
    
    Browser->>Engine: Run analyze(submissions)
    note over Engine: 1. Filter Verdict = OK (solved)<br/>2. Count attempts per tag<br/>3. Compute tag accuracy<br/>4. Build 180-day activity map<br/>5. Categorize weak & strong tags
    Engine-->>Browser: Return Analysis object
    
    Browser->>Engine: Run recommendProblems(user, analysis, pool)
    note over Engine: 1. Filter solved problems<br/>2. Filter rating in [UserRating-100, UserRating+300]<br/>3. Compute match score: (WeakTagOverlap * 2) + ratingFit<br/>4. Take top 8 highest scores
    Engine-->>Browser: Return Recommended Problems
    
    Browser->>User: Render charts, stats & recommendations
```

---

## 4. Key Modules & Responsibilities

### 1. API Client Wrapper (`src/lib/codeforces.ts` - `cf<T>`)
*   Performs HTTP requests to the public Codeforces endpoints.
*   Validates responses (`status === "OK"`) and handles JSON parsing.
*   Maps untyped payloads into TypeScript interfaces (`CFUser`, `CFSubmission`, `CFRatingChange`).

### 2. Metric Calculations & Analysis (`src/lib/codeforces.ts` - `analyze()`)
*   **Deduping Solver**: Creates a unique list of solved problems (using `contestId` and `index`) to isolate repeat attempts.
*   **Tag Accuracy Profiler**: Computes attempts vs. accepts for each tag.
*   **Streak Calculator**: Groups successful submissions by date over a rolling 180-day window, outputting current and maximum active streaks.
*   **Weakness & Strength Tagging**:
    *   **Weakness**: Tag has $\ge 5$ total attempts and an overall accuracy $< 50\%$.
    *   **Strength**: Tag has $\ge 5$ total attempts and an overall accuracy $\ge 75\%$.

### 3. Recommendation Scoring Engine (`src/lib/codeforces.ts` - `recommendProblems()`)
*   Matches candidates against the user's weaknesses.
*   Applies a scoring formula to rank problems:
    $$\text{Score}(p) = (\text{WeakTagsOverlap}(p) \times 2) + \text{RatingFit}(p)$$
    Where:
    *   $\text{WeakTagsOverlap}(p)$ is the count of tags in problem $p$ matching the user's weak topics.
    *   $\text{RatingFit}(p) = 1 - \frac{|p.\text{rating} - (\text{UserRating} + 100)|}{400}$ (penalizes problems outside the ideal difficulty curve).

---

## 5. Technology Selection Rationale

*   **React 19 & TypeScript**: Provides type safety across public API interfaces and reactive components.
*   **TanStack Start**: Built on top of Vinxi and Vite. Provides server-side rendering capability with files-based routing, combining SPA responsiveness with fast initial layout delivery.
*   **Tailwind CSS v4**: Offers a highly responsive, custom dark theme styled with CSS custom properties (`oklch` colors) and animations.
*   **Recharts**: Uses SVG rendering under React, enabling lightweight, responsive charts (radar charts for topic mastery, bar charts for difficulty distribution, and area charts for rating history).

---

## 6. Advantages & Disadvantages

### Advantages & Benefits
*   **Zero-Auth & Frictionless**: Users don't need credentials or API keys; everything works via public handles.
*   **Tailored Recommendations**: Rather than generic problem sets, the recommendation engine targets specific personal growth areas.
*   **No Database Overhead**: Real-time caching is managed on the client, ensuring low hosting requirements.

### Disadvantages & Cons
*   **API Rate Limits**: Rapid handle queries can trigger temporary Codeforces IP locks. To mitigate this, Codetrace limits submissions requested to a maximum of 1,500.
*   **CPU Overhead**: Calculating streaks, filtering, and tag mappings for 1,500 records occurs in the client browser. This might impact performance on older mobile devices.
