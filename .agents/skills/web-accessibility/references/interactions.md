# Accessible interaction patterns

Inspect the browser output of the underlying primitive and its wrappers. Test with a keyboard first, then check names, state and feedback with assistive technology. The linked WAI patterns describe common interactions. Choose the pattern matching the intended behavior.

## Page, navigation and updates

- Provide meaningful titles, a logical heading hierarchy and a way past repeated navigation. For client navigation update the title and make the destination apparent. Consider focus on the new heading for a page transition. Preserve working focus for in-place filtering and background refresh.
- Use real links with destinations for navigation and buttons for commands. Label multiple navigation landmarks distinctly. In [breadcrumbs](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/), expose the current page and keep decorative separators quiet. Ordinary site navigation generally works with links and disclosure buttons.
- When a trigger disappears after deletion, move to a logical surviving control, the next row or the empty-state action. Test deleting the final row. Avoid focus falling back to the document body. Ensure fixed content leaves room for the focused control at zoom.
- For updates that qualify as status messages, expose a concise result without moving focus. A pre-existing `role="status"` region works for routine results. Reserve `role="alert"` for urgent interruptions. Check delayed updates, duplicates, excessive per-keystroke chatter and repeated identical messages. Keep recovery instructions available beyond a transient toast.

## Forms and authentication

- Associate labels with inputs. Label related controls with `fieldset` and `legend` where appropriate. Make required state, formats and instructions apparent before submission. Keep placeholder text supplementary. Preserve label, hint and error IDs through wrappers and repeated rows.
- Detect invalid values, identify the rejected fields in text and suggest corrections where possible. Update `aria-invalid` and associate the relevant error, for example via `aria-describedby` alongside the hint. Remove stale messages on correction. For multiple errors consider a focused summary with links or focus the first invalid control after exposing hidden fields. Avoid simultaneous announcements that read the same error twice.
- Test Enter while a field is focused, a failed server response, correction and retry. Keep entered data. Confirm a disabled action has an understandable reason and a reachable recovery path. `aria-disabled` alone cannot prevent keyboard, pointer or programmatic activation.
- Allow paste, autofill and password managers. Give password visibility controls a meaningful name and state. Check multi-factor entry and alternatives for cognitive challenges. Verify that retries and expired sessions remain understandable.

## Composite controls

| Pattern | Implementation and verification |
| --- | --- |
| [Modal dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/) | Name the dialog, choose initial focus appropriate to the content and risk, contain Tab and Shift+Tab, make the background inert and provide a reachable close action. Test Escape and return to the opener or a logical next target. Use modal semantics only when behavior is modal. Check nested popups and the topmost dismissal. |
| [Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) | Preserve native editing keys. Check expanded state, popup relationship, active option, committed value, arrow navigation, Enter and Escape. With `aria-activedescendant` keep the referenced item present and visible, including after filtering or virtualization. Test loading, no results, removal of chips and cancellation without losing a prior choice. |
| [Menu button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/) | Use menu semantics for a command menu with its corresponding keyboard model. Open from the keyboard, move among commands with arrows and return with Escape. For a simple expandable section prefer a [disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/) with an expanded state. |
| [Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) | Associate tabs and panels. Distinguish focus from selection. Support directional movement and a predictable way into the panel. Prefer manual activation with Enter or Space when fetching a panel adds latency. |
| [Tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) | Expose information on focus and hover, support dismissal and allow the pointer to move over the content. Keep essential actions available on touch. Use a suitable popover or dialog for interactive content. |
| [Tables](https://www.w3.org/WAI/tutorials/tables/) and [grids](https://www.w3.org/WAI/ARIA/apg/patterns/grid/) | Prefer a native data table with meaningful headers, associations and a caption or name. Use real buttons for sorting and expose current sort on the header. Name row actions and selection with row context. Check mixed select-all, pagination, expansion and edit recovery. A grid introduces a managed keyboard navigation model and requires explicit entry and exit from cell editing. |

## Manual checks automation misses

Follow a complete task without a pointer. Then use reading and interaction modes with a screen reader. Verify headings and landmarks, field context, control state, errors, notifications and the destination after a transition. Check touch access without hover or drag. At high zoom and with forced colors, confirm focus, selected, invalid and disabled states remain distinguishable. Test reduced-motion preferences and transitions that remove or move content. Record which checks actually ran.
