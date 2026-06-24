# Community Hero - Project Documentation

## Architecture
Community Hero is a full-stack web application built using Vite + React on the frontend, and Node.js + Express on the backend. It leverages the `@google/genai` library to provide intelligent report processing and categorization.

### Directory Structure
- `src/`: Contains frontend React components, styles, and utilities.
  - `components/`: Core UI components (`MapView`, `Dashboard`, `ReportForm`, `AuthorityQueue`).
  - `lib/`: Frontend utilities and API clients.
  - `server/`: Backend logic including database handling, AI pipeline logic, and business logic.
- `server.ts`: The main Express server entry point that serves the API and the Vite frontend in production/dev.
- `index.html`: Main HTML template.

### Key Components
1. **MapView (`src/components/MapView.tsx`)**: Renders a Google Map to visualize reported issues within the community.
2. **AuthorityQueue (`src/components/AuthorityQueue.tsx`)**: Manages the list of open issues that require action from relevant local authorities.
3. **Dashboard (`src/components/Dashboard.tsx`)**: Provides analytics and charts (using Recharts) to give an overview of the system's health and active reports.
4. **ReportForm (`src/components/ReportForm.tsx`)**: A user-facing form for submitting new community issues.

### AI Integration
The application uses the Google GenAI API to analyze the text and context of user-submitted reports. The AI pipeline is responsible for:
- **Categorization**: Identifying the type of issue (e.g., infrastructure, sanitation, safety).
- **Prioritization**: Determining the severity and urgency of the report.
- **Routing**: Assigning the issue to the appropriate local authority or department.

### Scripts
- `npm run dev`: Starts the development server using `tsx`.
- `npm run build`: Builds the React frontend using Vite and the Node backend using `esbuild`.
- `npm start`: Runs the compiled production build from `dist/server.cjs`.
- `npm run lint`: Runs TypeScript type-checking.
