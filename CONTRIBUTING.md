# Contributing to MediConnect

Thank you for your interest in contributing to **MediConnect**! Follow the guidelines below to keep the codebase clean, accessible, and secure.

## Development Workflow

1. **Fork** the repository on GitHub.
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/<your-username>/Cloud-Based-Medical-Appointment-System.git
   cd Cloud-Based-Medical-Appointment-System
   ```
3. **Create a feature branch** off `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
4. **Configure local environment variables** using the templates:
   ```bash
   cp server/.env.example server/.env
   ```
5. **Run Backend & Frontend locally**:
   ```bash
   # Terminal 1 — Backend
   cd server && npm install && npm run dev

   # Terminal 2 — Frontend
   cd client && npm install && npm run dev
   ```

## Code & UI Standards

- **Zero Secrets in Commits:** Never commit `.env`, `.pem`, `.csv`, or hardcoded API keys.
- **Accessible Clinical UI:** Follow the WCAG AAA Medical Teal + Health Green design tokens in `client/src/index.css` (`var(--surface)`, `var(--text-primary)`, `var(--primary)`, etc.) so both Clinical Light Mode and Dark Slate Mode stay crisp.
- **No Raw Emojis as UI Icons:** Use `react-icons/fi` SVG icons for buttons, badges, and headings.
- **Verify Builds Before PR:**
  ```bash
  cd client && npm run build
  cd ../server && node -c server.js
  ```

## Submitting a Pull Request

- Keep PRs focused on a single feature or bugfix.
- Fill out the PR checklist template and include screenshots for any UI changes.
