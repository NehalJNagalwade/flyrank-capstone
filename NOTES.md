# Accessible Component Architecture Notes (`playground/` vs `shadcn/ui`)

This document compares our zero-dependency `playground/` primitives (`AccessibleModal.tsx`, `AccessibleTabs.tsx`) against `shadcn/ui`'s `Dialog` and `Tabs` implementations (which compose `@radix-ui/react-dialog` and `@radix-ui/react-tabs` primitives with Tailwind styling).

---

## Component Comparison Summary

| Capability | Custom `playground/` Primitives | `shadcn/ui` (`@radix-ui/*`) |
| --- | --- | --- |
| ARIA Roles & Attributes | `role="dialog"`, `aria-modal`, `role="tablist"`, `aria-selected`, `aria-controls` | Identical W3C ARIA state bindings generated automatically |
| Keyboard Focus Trap & Roving `tabIndex` | Manual `Tab`/`Shift+Tab` loop & `ArrowLeft`/`ArrowRight`/`Home`/`End` | `FocusScope` + `RovingFocusGroup` primitives |
| External Dependencies | None (`react` only) | `@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `react-remove-scroll`, `aria-hidden` |

---

## 4 Concrete Production Gaps Handled Automatically by `shadcn/ui` + Radix Primitives

### 1. Portal Rendering Outside `overflow: hidden` Parents (`DialogPortal`)
- **Custom `playground/AccessibleModal.tsx`**: Renders the backdrop (`fixed inset-0`) inline inside its React parent tree. If an ancestor container sets `overflow: hidden`, `transform`, `filter`, or `contain: layout` (which creates a new CSS containing block), `position: fixed` clips to that ancestor instead of the viewport.
- **`shadcn/ui` `Dialog` (`@radix-ui/react-dialog`)**: Wraps content in `<DialogPortal>` (`ReactDOM.createPortal` to `document.body` by default), guaranteeing the overlay escapes clipped cards, sidebars, and stacking contexts.

### 2. Body Scroll Locking (`react-remove-scroll`)
- **Custom `playground/AccessibleModal.tsx`**: Does not lock scrolling on `document.body` while open, allowing wheel, touch, or spacebar scroll events on touch/trackpad devices to scroll the underlying page behind the backdrop.
- **`shadcn/ui` `Dialog`**: Integrates `react-remove-scroll` internally in modal mode, blocking background document scroll (including nested scrollable containers and iOS touch-move inertia) while preserving scrollbar gutter width to avoid layout shift.

### 3. Inert Background Screen-Reader Isolation (`aria-hidden` Sibling Suppression)
- **Custom `playground/AccessibleModal.tsx`**: Relies solely on `aria-modal="true"`. While modern ATs support `aria-modal`, several screen reader + browser combinations (e.g., older VoiceOver / Safari and certain virtual-cursor modes) still allow users to swipe or arrow out into background landmarks unless siblings are explicitly marked hidden/inert.
- **`shadcn/ui` `Dialog`**: Uses the `aria-hidden` (`hideOthers`) utility when `modal={true}` to apply `aria-hidden="true"` and pointer/inert suppression to all sibling subtrees outside the portal until the dialog unmounts.

### 4. RTL & Orientation-Aware Roving Focus (`RovingFocusGroup`)
- **Custom `playground/AccessibleTabs.tsx`**: Implements horizontal left-to-right navigation (`ArrowLeft` moves backward, `ArrowRight` moves forward) and uses internal uncontrolled state unless manually wired with `value`/`onValueChange`.
- **`shadcn/ui` `Tabs` (`@radix-ui/react-tabs`)**: Delegates keyboard navigation to `@radix-ui/react-roving-focus`, which inspects `dir="rtl"` (reversing `ArrowLeft`/`ArrowRight` directionality automatically), supports `orientation="vertical"` (`ArrowUp`/`ArrowDown`), supports automatic vs manual activation modes (`activationMode="automatic" | "manual"`), and unifies controlled + uncontrolled state (`useControllableState`).
