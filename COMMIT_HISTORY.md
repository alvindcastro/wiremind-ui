# Commit History — wiremind-ui

This file acts as a log of code changes and pseudo-documentation for the `wiremind-ui` project.

## [2026-12-24] - Event Columns That Were Always Empty

### Changes
- DNS: Query Name, QType, and Responses show real values. A new Result column tells a query from a response and shows errors such as `NXDOMAIN`.
- TLS: the Cipher column is now Offered Ciphers. A capture holds the list the client sent, not the cipher the server chose.
- HTTP: Path shows the request path. New Direction and Status columns, because responses have no method, host, or path and their rows were blank.
- ICMP: the page is type checked like the others.
- `src/api/schema.d.ts` is regenerated from the corrected `openapi.yaml` in `wiremind`. The type check now fails when a page uses a field the API does not send.

### Documentation
- `docs/UI_PLAN_WS.md` says which parts of Phase 2 are not built: search, filters, sorting, paging, expandable rows, and highlighting.

## [2026-12-24] - API Key And Visible Errors (Wiremind M6, Step 3)

### Changes
- The UI asks for an API key when the API answers `401`, keeps it until the tab closes, and sends it with each request. The **API key** button changes or removes it.
- Every page says why a request failed. The HTTP and ICMP pages used to show an empty table, and Flows and Threats gave no reason.
- Refused requests are no longer retried.
- `src/api/schema.d.ts` is regenerated from the current `openapi.yaml`.
- The type check, tests, and build now run on GitHub for every pull request.

### Documentation
- New: `docs/API_KEY.md`. `docs/UI_PLAN_WS.md` now plans the job stream with `fetch`, because `EventSource` cannot send a key.
- **Known problem, fixed in the entry above**: with real data, some columns were always empty: Query Name, QType, and Responses on DNS, Cipher on TLS, and Path on HTTP. The pages follow `openapi.yaml`, which names fields the API does not send.

## [2026-04-04] - Fix ICMP Event Data Mapping (Phase 2/7)

### Changes
- Updated `src/pages/icmp/ICMPPage.tsx` to use nested `event` property for data mapping.
- Added `Size (B)` column to the ICMP table.
- Corrected "Invalid Date" issue caused by missing `event` prefix in `timestamp` accessor.

### Documentation
- **Task U2.8 (Correction)**: The ICMP backend response wraps event data in an `event` object. Updated the table accessors to use `event.timestamp`, `event.src_ip`, etc. This resolves the display of "Invalid Date" and empty columns.

## [2026-04-04] - Fix API Client Base URL for v1 API (Phase 7)

### Changes
- Updated `src/api/client.ts` to use `/api/v1` as the default base URL.
- Marked Task **U7.7** as completed in `PHASES.md` after resolving the 404 error.

### Documentation
- **Task U7.4 (Adjustment)**: Corrected the API client's base URL to include the `/v1` prefix required by the backend as defined in `openapi.yaml`. This fixes the 404 error on `/api/flows`.
- **Verification**: Requests are now routed to `/api/v1/flows`, which matches the backend's routing group.

## [2026-04-04] - Docker Compose Integration (Phase 7)

### Changes
- Defined `wiremind-ui` service in `wiremind/docker-compose.yaml` (sibling repository).
- Configured the service to build from `../wiremind-ui`, expose port `3001`, and depend on the `forensics` backend.
- Marked Task **U7.5** as completed in `PHASES.md`.

### Documentation
- **Task U7.5**: Integrated the React UI into the main Docker Compose stack. This allows the entire platform (backend, database, and frontend) to be started with a single command.
- **Verification Steps (U7.7)**:
  1. **Build**: `docker compose build wiremind-ui` (from the `wiremind/` directory).
  2. **Launch**: `docker compose up forensics postgres redis wiremind-ui`.
  3. **Access**: Open `http://localhost:3001` in your browser.
  4. **Test**:
     - Confirm the Dashboard/Flows page loads live data (verifies Nginx API proxy).
     - Check browser console for any CORS errors (there should be none).
     - Refresh on a deep link (e.g., `/threats`) to verify SPA fallback.
  5. **Stop**: `docker compose down`.

## [2026-04-04] - API Client Base URL Standardization (Phase 7)

### Changes
- Updated `src/api/client.ts` to use `/api` as the default base URL.
- Marked Task **U7.4** as completed in `PHASES.md`.

### Documentation
- **Task U7.4**: Standardized the API client's base URL to use a relative path (`/api`). This ensures compatibility with both the Vite development proxy and the Nginx production proxy without requiring environment-specific hardcoded URLs.
- **Usage**: The `client` now defaults to `/api`, which is correctly routed in all deployment scenarios.

## [2026-04-04] - Docker Build Optimization (Phase 7)

### Changes
- Created `.dockerignore` in the project root.
- Excluded development-only files and directories:
    - `node_modules/`
    - `dist/`
    - `.env*`
    - `.git/`
    - `docs/`
- Marked Task **U7.3** as completed in `PHASES.md`.

### Documentation
- **Task U7.3**: Configured Docker ignore rules to optimize the build context. This ensures only necessary source files are sent to the Docker daemon, reducing build time and preventing the inclusion of sensitive or redundant files in the image.
- **Usage**: The `.dockerignore` file is automatically used by the `docker build` command.

## [2026-04-04] - Nginx Configuration & SPA Fallback (Phase 7)

### Changes
- Created `nginx.conf` in the project root.
- Configured Nginx with:
    - **SPA Fallback**: `try_files $uri $uri/ /index.html` to support client-side routing.
    - **API Proxy**: `/api/` requests are proxied to `http://forensics:8765/api/`.
    - **OpenAPI Proxy**: `/openapi.yaml` is proxied to `http://forensics:8765/openapi.yaml`.
    - **Gzip Compression**: Enabled for text, CSS, JS, JSON, and XML to improve performance.
- Updated `Dockerfile` to copy `nginx.conf` into the Nginx configuration directory (`/etc/nginx/conf.d/default.conf`).
- Marked Task **U7.2** as completed in `PHASES.md`.

### Documentation
- **Task U7.2**: Nginx configuration for production deployment. This ensures the React SPA works correctly with deep links and can communicate with the backend service (`forensics`) within a Docker network.
- **Usage**: The configuration is automatically included when building the Docker image.

## [2026-04-04] - Docker Implementation (Phase 7 Initial)

### Changes
- Implemented a multi-stage `Dockerfile` in the project root.
- Stage 1: Uses `node:20-alpine` to build the React application (`npm run build`).
- Stage 2: Uses `nginx:1.27-alpine` to serve the static assets from the `dist` directory.
- Marked Task **U7.1** as completed in `PHASES.md`.

### Documentation
- **Task U7.1**: Initial Docker support. The `Dockerfile` provides a standardized build and deployment process, ensuring the application can be consistently run in any environment that supports Docker.
- **Usage**:
  ```bash
  docker build -t wiremind-ui .
  docker run -p 8080:80 wiremind-ui
  ```

## [2026-04-04] - ICMP Page Implementation

### Changes
- Implemented `src/pages/icmp/ICMPPage.tsx` using `DataTable`.
- Created `src/hooks/useICMP.ts` hook for fetching enriched ICMP events from `/api/v1/icmp`.
- Configured routing in `App.tsx` to mount `ICMPPage` at `/icmp`.
- Added columns: Timestamp, Source IP, Destination IP, Type, and Code.
- Marked Task **U2.8** as completed in `PHASES.md`.

### Documentation
- **Task U2.8**: Developed the ICMP traffic view. It utilizes the `useICMP` hook to fetch data and displays it in a responsive table, showing ICMP type/code and source/destination metadata.
- **Usage**: Navigate to `/icmp` in the sidebar to view historical ICMP messages.

## [2026-04-04] - HTTP Page Implementation

### Changes
- Implemented `src/pages/http/HTTPPage.tsx` using `DataTable`.
- Created `src/hooks/useHTTP.ts` hook for fetching enriched HTTP events from `/api/v1/http`.
- Configured routing in `App.tsx` to mount `HTTPPage` at `/http`.
- Added columns: Timestamp, Method, Host, Path, and User Agent.
- Marked Task **U2.7** as completed in `PHASES.md`.

### Documentation
- **Task U2.7**: Developed the HTTP traffic view. It utilizes the `useHTTP` hook to fetch data and displays it in a responsive table, showing method, host, path, and user-agent metadata.
- **Usage**: Navigate to `/http` in the sidebar to view historical HTTP requests.

## [2026-04-04] - TLS Page Implementation

### Changes
- Implemented `src/pages/tls/TLSPage.tsx` using `DataTable`.
- Created `src/hooks/useTLS.ts` hook for fetching enriched TLS events from `/api/v1/tls`.
- Configured routing in `App.tsx` to mount `TLSPage` at `/tls`.
- Added columns: Timestamp, SNI, Version, and Cipher.
- Marked Task **U2.6** as completed in `PHASES.md`.

### Documentation
- **Task U2.6**: Developed the TLS traffic view. It utilizes the `useTLS` hook to fetch data and displays it in a responsive table, showing SNI (Server Name Indication), TLS version, and cipher suites.
- **Usage**: Navigate to `/tls` in the sidebar to view historical TLS handshakes.

## [2026-04-04] - DNS Page Implementation

### Changes
- Implemented `src/pages/dns/DNSPage.tsx` using `DataTable`.
- Created `src/hooks/useDNS.ts` hook for fetching enriched DNS events from `/api/v1/dns`.
- Configured routing in `App.tsx` to mount `DNSPage` at `/dns`.
- Added columns: Timestamp, Query Name, QType, and Responses.
- Marked Task **U2.5** as completed in `PHASES.md`.

### Documentation
- **Task U2.5**: Developed the DNS traffic view. It utilizes the `useDNS` hook to fetch data and displays it in a responsive table, showing domain queries and their associated results.
- **Usage**: Navigate to `/dns` in the sidebar to view historical DNS traffic.

## [2026-04-04] - Threats Page Implementation

### Changes
- Implemented `src/pages/threats/ThreatsPage.tsx` by reusing the `DataTable` structure from `FlowsPage`.
- Created `src/hooks/useThreats.ts` to fetch malicious findings from `/api/v1/threats`.
- Configured routing in `App.tsx` to mount `ThreatsPage` at `/threats`.
- Marked Task **U2.4** as completed in `PHASES.md`.

### Documentation
- **Task U2.4**: Developed the Threats view, which provides an aggregated view of malicious flows and high-threat score findings. It leverages the generic `DataTable` and the newly created `useThreats` hook.
- **Usage**: Navigate to `/threats` in the sidebar to view all detected malicious traffic.

## [2026-04-04] - Flows Page Implementation

### Changes
- Implemented `src/pages/flows/FlowsPage.tsx` using `DataTable`.
- Created `src/hooks/useFlows.ts` hook for fetching enriched flows from `/api/v1/flows`.
- Configured routing in `App.tsx` to mount `FlowsPage` at `/flows`.
- Added columns: Timestamp, Source, Destination, Protocol, Threat Score, Packets, and Bytes (with auto-formatting).
- Marked Task **U2.3** as completed in `PHASES.md`.

### Documentation
- **Task U2.3**: Developed the primary network traffic view. It utilizes the `useFlows` hook to fetch data and displays it in a responsive table with threat score color-coding via `ThreatBadge`.
- **Usage**: Navigate to `/flows` in the application to view the table.

## [2026-04-04] - ThreatBadge Component Implementation

### Changes
- Implemented `src/components/ui/ThreatBadge.tsx` component to visualize threat scores.
- Configured Vitest and `@testing-library/react` for component testing.
- Added unit tests in `src/components/ui/ThreatBadge.test.tsx` (TDD).
- Updated `vite.config.ts` with test configurations and path aliases.
- Integrated `ThreatBadge` into the Dashboard's demo table.
- Marked Task **U2.2** as completed in `PHASES.md`.

### Documentation
- **Task U2.2**: Created a `<ThreatBadge />` component that accepts a `score` prop (0-10). It automatically applies color coding: emerald for low (0-3), amber for medium (4-6), and red for high (7-10).
- **Usage**:
  ```tsx
  import { ThreatBadge } from '@/components/ui/ThreatBadge';

  <ThreatBadge score={7} />
  ```

## [2026-04-04] - Generic DataTable Implementation

### Changes
- Installed `@tanstack/react-table` for headless table logic.
- Implemented generic `src/components/ui/DataTable.tsx` component.
- Added low-level table primitives in `src/components/ui/Table.tsx` (following shadcn/ui patterns).
- Configured `tsconfig.json` and `tsconfig.node.json` for React, Vite, and path aliases.
- Fixed Tailwind CSS v4 / PostCSS configuration issues.
- Updated `package.json` to `"type": "module"`.
- Added `src/vite-env.d.ts` for environment variable type safety.
- Integrated a `DataTable` demo into the Dashboard for verification.
- Marked Task **U2.1** as completed in `PHASES.md`.

### Documentation
- **Task U2.1**: Developed a reusable `<DataTable />` component that takes `columns` and `data` props. This component will be the foundation for all data-view pages in Phase 2.
- **Usage**:
  ```tsx
  import { DataTable } from '@/components/ui/DataTable';
  import { ColumnDef } from '@tanstack/react-table';

  const columns: ColumnDef<MyData>[] = [...];
  <DataTable columns={columns} data={myData} />
  ```

## [2026-04-04] - Project Cleanup & Git Configuration

### Changes
- Updated `.gitignore` with project-specific exclusions (JetBrains, OS, Node.js, Vite, and docs).
- Removed redundant `-Force` directory created during initialization.
- Marked Task **U1.11** as completed in `PHASES.md`.

### Documentation
- **Task U1.11**: Finalized Phase 1 by ensuring the repository is clean and correctly configured for Git. Standardized the `.gitignore` to prevent environment-specific files from being tracked.

## [2026-04-04] - TanStack Query Setup

### Changes
- Installed `@tanstack/react-query`.
- Configured `QueryClient` and wrapped the application with `QueryClientProvider` in `App.tsx`.
- Marked Task **U1.10** as completed in `PHASES.md`.

### Documentation
- **Task U1.10**: Integrated TanStack Query for server-state management. This will be used to fetch and cache data from the backend API.
- **Usage**: Use `useQuery` or `useMutation` hooks from `@tanstack/react-query` within components.

## [2026-04-04] - React Router & Shell Layout

### Changes
- Installed `react-router-dom` and `lucide-react`.
- Created `src/components/layout/Shell.tsx` featuring a responsive sidebar with navigation links and a top header.
- Configured `src/App.tsx` with a standard layout using React Router and `<Outlet />`.
- Added placeholder routes for Dashboard, Flows, Threats, DNS, TLS, HTTP, ICMP, Jobs, Network Graph, and IOC Config.
- Created `index.html`, `src/main.tsx`, and `src/index.css` to boot the application.
- Marked Tasks **U1.8** and **U1.9** as completed in `PHASES.md`.

### Documentation
- **Task U1.8**: Implemented the core UI shell. The sidebar is collapsible and provides navigation to all primary application modules.
- **Task U1.9**: Established the routing structure for the entire application, enabling easy feature development in subsequent phases.
- **Usage**: Use `NavLink` within the sidebar for automatic active link highlighting.

## [2026-04-04] - Vite Proxy Configuration & Project Plumbing

### Changes
- Configured Vite dev proxy in `vite.config.ts` to redirect `/api` requests to `http://localhost:8765`.
- Installed and configured core dependencies: `vite`, `react`, `react-dom`, `react-router-dom`, `tailwindcss`, `postcss`, and `autoprefixer`.
- Initialized Tailwind CSS and PostCSS configuration files.
- Updated `package.json` with standard Vite scripts (`dev`, `build`, `preview`).
- Marked Task **U1.6** as completed in `PHASES.md`.

### Documentation
- **Task U1.6**: Vite Proxy. This allows the frontend to communicate with the local Go backend during development without CORS issues.
- **Task U1.1 & U1.2**: Ensured all necessary UI plumbing (React, Tailwind) is correctly installed and configured.
- **Usage**: Run `npm run dev` to start the development server with the API proxy active.

## [2026-04-04] - API Codegen & Client Scaffold

### Changes
- Created feature branch `feat/api-scaffold`.
- Scaffolded the `src` directory structure including `api`, `components`, `pages`, `hooks`, and `lib`.
- Ran `npm run generate:api` to generate `src/api/schema.d.ts` from `docs/openapi.yaml`.
- Created `src/api/client.ts` to initialize the type-safe `openapi-fetch` client.

### Documentation
- **Task U1.4**: Automatic TypeScript type generation. This allows for end-to-end type safety when consuming the backend API.
- **Task U1.5**: Configured a shared `openapi-fetch` client with environment-aware base URL support (`VITE_API_URL`).
- **Usage**: Import the `client` singleton from `@/api/client` to make typed API requests.

## [2026-04-04] - Project Initialization & API Setup

### Changes
- Initialized Node.js project with `package.json`.
- Installed `openapi-typescript` as a dev dependency.
- Installed `openapi-fetch` as a production dependency.
- Added `generate:api` script to `package.json` to generate TypeScript types from the OpenAPI specification located in the `wiremind` core repository.

### Documentation
- **Task U1.3**: Configuring the API client infrastructure. By using `openapi-typescript`, we ensure that our frontend data structures are always in sync with the Go backend's OpenAPI spec.
- **Usage**: Run `npm run generate:api` to refresh `src/api/schema.d.ts` whenever the backend API changes.
