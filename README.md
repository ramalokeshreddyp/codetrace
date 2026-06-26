# 📊 Codetrace — Personalized Coding Performance Analyzer

Codetrace is a professional, high-performance, and visually stunning web application designed for competitive programmers on Codeforces. It analyzes public submission histories to identify precise topic-level weaknesses, track contests, chart rating trends, evaluate solving consistency, and recommend adaptive practice problems.

---

## 🚀 Key Features

- **🔍 Tag-Level Weakness Detection**: Automatically parses submission data to flag topics with high attempt rates but low success rates.
- **📊 Mastery Visualization**: Interactive Radar and Bar charts showing tag coverage and solved problem difficulties.
- **🔥 Streak & Consistency Heatmap**: A custom 180-day activity map highlighting streak counts, maximum duration, and active solving days.
- **🎯 Adaptive Recommendations**: Curated selection of practice problems targeting identified weak tags, scored and customized to sit slightly above the user's current rating.
- **⚡ Zero-Auth Integration**: Powered entirely by the public Codeforces API. No login, passwords, or API keys required.

---

## 🛠️ Tech Stack

| Technology            | Role                                      | Version     |
| :-------------------- | :---------------------------------------- | :---------- |
| **React 19**          | UI Library & Component Model              | `^19.2.0`   |
| **TypeScript**        | Type-safe development                     | `^5.8.3`    |
| **TanStack Start**    | Full-Stack Meta-Framework (SSR + Routing) | `^1.167.50` |
| **Tailwind CSS v4**   | Modern Utility CSS Framework              | `^4.2.1`    |
| **Framer Motion**     | Fluid Micro-animations and Transitions    | `^12.38.0`  |
| **TanStack Query v5** | Server State Synchronization & Caching    | `^5.83.0`   |
| **Recharts**          | Interactive SVG Charts (Radar, Bar, Area) | `^2.15.4`   |
| **Lucide React**      | Premium Iconography Suite                 | `^0.575.0`  |

---

## 📁 Codebase Structure

```filepath
code-compass-main/
├── dist/                          # Production builds (client & server)
├── src/
│   ├── lib/
│   │   ├── codeforces.ts          # Codeforces API Client, metrics calculators, and recommendation engine
│   │   ├── error-capture.ts       # SSR error capture utility
│   │   └── error-page.ts          # fallback SSR error page template
│   ├── routes/
│   │   ├── __root.tsx             # Root page shell, layout, global stylesheets, and font definitions
│   │   └── index.tsx              # Main dashboard routing, query handler, and interactive components
│   ├── router.tsx                 # Router instance creation and initialization
│   ├── routeTree.gen.ts           # Auto-generated TanStack Route tree
│   ├── server.ts                  # Production SSR entry handler
│   ├── start.ts                   # Client-side hydration entry handler
│   └── styles.css                 # Global CSS stylesheet & Tailwind theme setup
├── package.json                   # Project scripts and dependencies
├── tsconfig.json                  # TypeScript configurations & path mapping
├── vite.config.ts                 # Custom Vite config using TanStack, Tailwind v4 & TS path plugins
└── wrangler.jsonc                 # Wrangler Cloudflare deployment configurations
```

---

## 🔄 Execution & Data Flow

Below is the workflow of Codetrace from the moment a user submits a handle to the generation of the performance dashboard.

### User Flow & API Operations

```mermaid
graph TD
    A[User visits Homepage] --> B[Enter Codeforces Handle]
    B --> C{Click 'Analyze'}
    C --> D[Trigger Promise.all Fetch Calls]

    subgraph "API Fetching Phase (Codeforces Public API)"
        D --> E1[Fetch User Info]
        D --> E2[Fetch User Submissions - Max 1500]
        D --> E3[Fetch Rating History]
        D --> E4[Fetch Problem Pool set]
    end

    E1 & E2 & E3 & E4 --> F[Run Analysis Engine]

    subgraph "Engine calculations"
        F --> F1[Compute Total Solved & Accuracy]
        F --> F2[Track 180-Day Heatmap & Streaks]
        F --> F3[Map Topic-wise Attempts vs Accepted]
        F --> F4[Filter Weak Tags <50% Acc & Strong Tags >=75% Acc]
    end

    F1 & F2 & F3 & F4 --> G[Execute Recommendation Scorer]

    subgraph "Adaptive Practice Selection"
        G --> G1[Match problems containing Weak Tags]
        G1 --> G2[Bound difficulty: User Rating -100 to +300]
        G2 --> G3[Exclude solved problems]
        G3 --> G4[Sort by score: overlap + rating-fit]
    end

    G4 --> H[Render Interactive Dashboard]
```

### Component Structure

```mermaid
graph TD
    Root[__root.tsx layout] --> QueryClient[QueryClientProvider]
    QueryClient --> Index[index.tsx Page]
    Index --> Header[Header Component]
    Index --> Hero[Hero Form]
    Index --> Dashboard[Dashboard Component]

    subgraph "Dashboard Layout"
        Dashboard --> Profile[ProfileCard]
        Dashboard --> Stats[Stats Grid: Solved / Accuracy / Streak]
        Dashboard --> Charts[Charts Grid: Trend / Radar / Bar / Heatmap]
        Dashboard --> WeakStrong[Weak & Strong Topics List]
        Dashboard --> Recs[Recommended Problems List]
    end
```

---

## 💻 Local Setup & Installation

Follow these steps to run Codetrace locally on your machine:

### Prerequisites

Make sure you have [Node.js (v18 or higher)](https://nodejs.org/) and `npm` installed.

### Setup Steps

1.  **Clone the Repository**:

    ```bash
    git clone https://github.com/ramalokeshreddyp/codetrace.git
    cd codetrace
    ```

2.  **Install Dependencies**:

    ```bash
    npm install
    ```

3.  **Run Development Server**:

    ```bash
    npm run dev
    ```

    The dev server will boot up and be accessible at:
    👉 **`http://localhost:3000`** (or the port specified in your console).

4.  **Format and Lint Code**:
    Keep the codebase clean and error-free:

    ```bash
    npm run lint     # Lint all codebase
    npm run format   # Format code using Prettier
    ```

5.  **Compile & Build for Production**:
    Verify the build and generate production-ready bundles:
    ```bash
    npm run build
    ```

---

## 📖 Usage Instructions

1.  **Search**: Open the web application and enter a Codeforces user handle (e.g., `tourist`, `jiangly`, `Petr`) in the search field on the landing page.
2.  **Analyze**: Click **Analyze** (or press Enter). The loading state will trigger, querying the Codeforces public APIs.
3.  **Audit Profile**:
    - **Profile Card & Stats**: Check the user's current rank, rating, organization, and maximum recorded rating alongside solves, accuracy, and active streaks.
    - **Topic Mastery**: Hover over the Radar chart segments to inspect tag accuracy for key topics.
    - **Contest Trend**: Inspect the Area chart to see rating jumps, drops, and contest counts.
    - **Weakness & Strengths**: Look at the Topic panels to quickly identify where accuracy dips below 50% vs where it remains above 75%.
4.  **Solve**: Open recommended problem links directly. The scoring engine automatically recommends problems that have tag overlaps with your weaknesses and are rated slightly higher than your current rating to push your limits.
