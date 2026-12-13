# Capstone Project Context & Guidelines

## Tech Stack
- Framework: React (Vite) / Next.js
- Language: TypeScript
- Styling: Tailwind CSS
- Package Manager: npm

## Code Style & Conventions
- Write clean, modern, accessible React components.
- Use functional components with hooks.
- Follow Conventional Commits format for Git commits.
- Prioritize semantic HTML elements and ARIA roles where applicable.
## Workflow & Frontend Engineering Rules (Learned in FE-03)
- **Component Isolation**: Never build feature UIs directly inside `src/App.tsx`; place reusable forms and widgets in `src/components/<ComponentName>.tsx` with explicit TypeScript prop/error interfaces.
- **Form Accessibility & Validation**: Every form input must pair a `<label htmlFor="...">` with `aria-invalid` and `aria-describedby` pointing to its inline error element, and validate both `onBlur` and `onSubmit`.
- **Mandatory Test Verification**: Every new interactive component must include a co-located `.test.tsx` file tested with `npx vitest run` (using `@testing-library/react` and `userEvent`) before committing.
