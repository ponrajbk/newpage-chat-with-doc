# UI Frontend Engineering Skill (`ui/skills.md`)

This file governs all AI-assisted and human changes inside `ui/`. Follow these standards to keep the Next.js + Tailwind interface cohesive, accessible, and maintainable.

## Styling & Theme Configuration
- **Use theme tokens only**: All colors, surfaces, borders, and typography must reference semantic tokens defined in `tailwind.config.ts` and `src/app/globals.css` (`bg-surface`, `bg-surface-elevated`, `text-ink`, `text-ink-muted`, `bg-accent`, `border-border-subtle`). Never scatter raw hex values across components.
- **Focused chat layout**: Single clean chat workspace without a document sidebar; opens a collapsible right-hand Citation Inspector only when a user clicks a `[n]` citation pill.

## Authentication (`Cognito`)
- Keep all Amazon Cognito SDK calls isolated inside `src/lib/cognito.ts`. Components never import `amazon-cognito-identity-js` directly.
- Support email sign-up, email verification code confirmation, sign-in, and clean sign-out clearing session state.
- Pass the Cognito `idToken` as `Authorization: Bearer <token>` on every FastAPI request via `src/lib/api.ts`.

## RAG UX & Transparency Rules
- **Read-only knowledge base scope**: Users chat directly against curated company documents managed in S3 + Bedrock Knowledge Bases. Self-service document uploads and document browsing sidebars are intentionally omitted from the MVP.
- **Clickable citations**: Render `[n]` markers in assistant responses as interactive pills that open the Citation Inspector showing filename, page metadata, and retrieved excerpt.
- **Session continuity**: Persist `sessionId` in component state so multi-turn follow-ups reuse Bedrock Agent's 3-day `SESSION_SUMMARY` memory, and provide a "New Session" reset button.

## TypeScript & Code Hygiene
- Strict TypeScript (`strict: true`); share request/response interfaces in `src/lib/api.ts`.
- Keep components focused (< 270 lines) and handle loading, empty, and error states explicitly.
