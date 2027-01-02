# How forms work

For implementation conventions, start with [Form Architecture](forms.md).

## Connecting an input to a collection field

When a form registers an entire array as one field, the form owns the list
of values. Each editable cell still needs a value, a way to change it and
the right error message. A component such as `CollectionCell` connects one
input to one property of one item without registering another form field.

### Why create a component for each column?

At module scope, call `createCollectionCells({ name, selectEntries, selectErrors })`
to bind the array name and its selectors. The returned `createEntryCell`
function creates one React component per column. Give it a
property name and a function that renders the input. For example, a list
of items with a text property called `name` might define this column.

```tsx
const NameCell = createEntryCell('name', ({ index, ...control }) => (
  <TextField
    {...control}
    aria-label={`Name for row ${index + 1}`}
    invalid={Boolean(control.errorText)}
  />
));
```

Define `NameCell` once outside the table's render function. Each row uses
the same component type with its own position and ID. Creating a new
component type on every render can remount the input and interrupt typing.

The column chooses the control, label and formatting. The shared component
supplies `value`, `name`, `disabled`, `errorText`, `onBlur` and `onValueChange`.
The property name also determines the TypeScript type of the value and
the argument accepted by `onValueChange`.

### Could a custom hook replace the factory?

Yes. A factory returns a **component type** when the column is defined.
A hook returns **the current input props** when a component renders.
Here is the same illustrative column using a hypothetical `useEntryCell`
hook that returns the control props.

```tsx
const NameCell = memo(function NameCell(props: CellProps) {
  const control = useEntryCell('name', props);
  return (
    <TextField
      {...control}
      aria-label={`Name for row ${props.index + 1}`}
      invalid={Boolean(control.errorText)}
    />
  );
});
```

The factory supplies the component wrapper and `memo` once for every column.
The hook lets each column declare its own component, which can be easier to
follow when controls need different behavior. With the same selectors and
memoization, both designs can update the same cells.

**Where the hook runs matters.** A subscription updates the component that
calls the hook. A table can loop over items and render `<NameCell />` for
each one. Each instance then calls its own hooks in a fixed order. Calling
`useEntryCell` directly inside the table's `map` callback would break the
Rules of Hooks when the number of rows changes. Calling it in a row component
would make the row the subscriber.

### What if several tables need the same behavior?

Count the decisions each column repeats. If most columns only choose a
property and a control, a shared factory can consistently wrap each control
in a memoized component. If several columns also use the same control with
the same behavior, a reusable component may be enough.

A factory and a hook can work together. A hook can read the value, error,
blur flag and disabled state and return the input handlers. A factory can
call that hook inside the component it creates. A column that needs extra
state or other hooks can call the same hook in its own component.

Keep the rules for applying an edit with each table. For example, changing
one selection may change the allowed range of another input. The table must
revalidate that dependent input even when its value stayed the same. A
shared cell can pass the edit along without knowing that rule.

Compare two real tables before extracting a shared API. If the same factory
works with different item types and edit handlers, share it. If every new
table needs another special-case flag, keep the components local and share
the smaller pieces they have in common.

### How does this differ from registering each input?

Registration tells the form library which fields to manage. Subscription
tells React which changes a component cares about. These are separate decisions.

For 500 items with five editable properties each, registering every input
gives the library 2,500 field paths when all rows are mounted. Removing the
first item shifts the positions of the remaining 499 items. The library may
need to move field metadata and rerun validation for those indexed paths.

With one registered array, the edit handler updates the list and keeps
per-input history keyed by item ID. Each mounted input can still subscribe
to its own value. Virtualization separately reduces how many inputs are
mounted at once. Either a factory or a hook can support this design.

### How does a cell follow the right item?

Suppose item `item-42` is third in the array.

| Input to the component | Purpose |
| --- | --- |
| `index = 2` | Read the current value and build the input name `items[2].name`. |
| `clientId = 'item-42'` | Keep errors and blur history attached to the item if its position changes. |
| `field = 'name'` | Choose the property to edit and complete the key `item-42.name`. |

Deleting the first row moves this item to index 1. Its input name changes
to `items[1].name`, while its history stays under `item-42.name`. Before
writing, the edit handler checks that the item at the supplied index still
has the expected ID. This prevents a delayed event from editing another row.

### What happens while typing?

1. The input calls `onValueChange`. The cell passes the new value, property,
   index and item ID to the edit handler.
2. The handler updates the array and runs the applicable validation for the
   edit. Submission validates the full collection, including unmounted rows.
3. Each mounted cell selects its own value, visible error, blur flag and the
   form's submitting state. A selector can run without causing a render if
   its result stays the same. Other dependent views, such as totals, can
   update independently.
4. When focus leaves the input, `onBlur` records its key. The cell can now
   reveal an existing error even if the value hasn't changed.

React's `memo` lets a cell skip a parent render when its props stay the same.
Its own subscriptions still update it. For example, starting a submission
changes the disabled state for every editable cell.

## Editing and validating a collection

When an array is registered as one field, the form library has one place
to store validation results for the whole list. The editor still needs to
tell each input which message belongs to it. A module such as
`entryCollection.ts` coordinates edits, validation and error cleanup so
every input follows the same rules.

### Why skip collection validation during an edit?

Suppose a user changes one value in a list of 500 items. Running every
validator on every keystroke repeats work for 499 unchanged items.
The editor can use two different scopes for validation.

| Event | Work to perform |
| --- | --- |
| Edit a cell | Check that the item ID still matches the index. Copy the array, replace the edited item and validate the affected fields. |
| Clear the last value in an optional row | Clear the row's errors because an empty placeholder no longer needs to pass the rules for a populated row. |
| Remove items | Filter the array once. Forget errors and blur flags for the removed IDs. |
| Submit | Validate every applicable field in every nonblank item, including items with no mounted inputs. |

The collection name binds three operations to the same top-level field.
Edits and deletions read the latest array from the form, write the new array
and merge changed error channels into its metadata. Cells and the summary
use the returned `selectErrors` selector. Keeping this binding in
`createEditableCollection` prevents editors from accidentally reading one
field and clearing errors on another. The feature owns the validation rules.

In TanStack Form, `dontValidate: true` skips automatic validation for that
write. The shared handler checks the edited field when its policy is
`'validate'`. Fields marked `'editOnly'` still receive server messages and
participate in blur tracking and cleanup. Editing either kind clears that
field's server message and row notices while preserving other field errors.
A blank placeholder clears the entire row. For coupled fields, declare direct dependencies
with `revalidateOnChange`. For example, `{ stockItem: ['quantity'] }` checks the
existing quantity against new stock availability. By default, revalidation keeps the dependent field's server error and blur history.
Use `invalidateDependentError` when the server rejection refers to an identity that changed.
For example, a different product or unit invalidates the old stock line's quantity
rejection. A refreshed label or availability for the same IDs keeps it.
List each affected field explicitly. Revalidation does not cascade.

Copying the array still takes work
proportional to its length, but unchanged items keep their object references.

### How do cross-row rules work during correction?

A failed submit changes which errors the user sees. It should not make every
subsequent keystroke validate the entire collection. A write with
`dontValidate: true` still incurs that cost if the edit handler then calls
`form.validate('change')` and a form validator scans every row. Virtualization
limits mounted controls, but the validator can still read the whole array.

For a uniqueness rule, consider a row moving from code A to code B. Check the
edited cell, the remaining A if it became unique, and the original B if it
became a duplicate. Other rows retain their errors. For large lists, an index
from normalized values to row IDs can identify those peers without scanning
all rows on each edit. Keep the index outside virtualized cells and rebuild it
when the collection is replaced. Use the same normalization and validation
rules for edits and submission.

If a dialog defers validation, remember the affected rows until the next
validation event. Always check the complete current data on submit, even if
the index or visible errors appear up to date. See the
[generated variants example](product/product-generation.md#large-collections-and-accessibility).

### Who owns incremental form errors?

Use `selectErrors` for ordinary array validation. When the form validates
multiple rows together through `onDynamic`, use `selectFormErrors` for both
cells and the summary. It exposes the form's client errors as `onChange`
and keeps server responses in `onSubmit`.

The feature decides which cells to check. Pass their results to the same
collection that handled the edit. For example, when two codes become unique,
clear both messages in one synchronous update.

```ts
collection.updateFormErrors(form, (setError) => {
  setError(editedId, 'code', undefined);
  setError(peerId, 'code', undefined);
});
```

Pass a message to report an error or `undefined` to remove it. The collection
copies the error maps only when a message changes and writes metadata once.
It marks the result as form-owned so TanStack can clear it on a valid submit.
Without that ownership, a deferred correction can leave an old error blocking
the next submit. Other cells, row notices and server messages survive this update.

For a bulk value change, `clearFieldErrors(form, field, ids)` performs the
ordinary edit cleanup for those rows. It clears the field's `onChange` and
`onSubmit` messages and affected row notices. The form validator remains
responsible for its own `onDynamic` results.

### How can one field hold many errors?

Each validation result is a plain object with three explicit scopes.
The scope determines where to display a message and when to clear it.

```ts
type EntryErrors = {
  cells: Map<string, string>;
  rows: Map<string, string[]>;
  collection: string[];
};
```

| Scope | Example | Where it appears |
| --- | --- | --- |
| `cells` | `'item-42.name'` → “Enter a name” | Beside the input, which can receive focus |
| `rows` | `'item-42'` → [“Check this combination”] | In the summary with the current row number |
| `collection` | [“Choose at least two items”] | In the summary for the entire list |

A row can move. Its ID stays the same, so its messages follow it to the
new position. The collection array needs no special key.

### Why use an object with maps?

A map is convenient for looking up one message by key. A plain object gives
each scope a name and makes it clear what an operation affects. For example,
`errors.cells.size === 0` means there is no input error to focus. The list
can still have row or collection messages. Check all three scopes before
discarding the result.

The form stores validation results as separate snapshots. When an edit
changes a message, copy the maps and collection array before updating them.
Copying a map is shallow. Replace a row's message array if it needs to
change, so an older snapshot keeps its original contents.

`EntryErrors` is a TypeScript type. At runtime, `isEntryErrors` checks
that an unknown result has two maps and a collection array before reading
it. This check recognizes the containers without scanning every message.

### Should error handling live in a hook?

Use ordinary functions for operations that need only arguments. A validator
can call `validateEntries` with the full array, a submit callback can call
`mapSupplyFieldErrors` after a response, and a selector can call `entryMessage`
to read one message. These functions work even when no input is mounted.

Use a hook when a component needs to **subscribe** to a result. For example,
a `useCellError` hook could select the message for one key and apply the
visibility rule. Call that hook at the top level of the component. Keep the
selector itself a regular function because it can run outside rendering.

A hook can also return callbacks for later use. Calling a hook directly
inside a validator, event handler or asynchronous submit callback breaks
React's Rules of Hooks. Keep the form as the single owner of errors so the
summary and individual inputs always read the same snapshot.

### What happens after the server rejects a submission?

If blank rows were omitted, the first submitted item might be the second
visible row. Save the ordered IDs actually submitted. Use that snapshot to
match a returned position to an ID before grouping errors for the form.

Keep client validation results in `onChange` and server messages in
`onSubmit`. Show the server message first. When the user edits that input,
remove its old server message, update its client result and clear notices
for that row. Preserve errors on other inputs. A whole-list notice stays
until the next submission revalidates the list.

## Deleting rows by ID or index

An ID identifies a row across edits. An index tells you where the row
currently sits in an array. For example, deleting the first row moves
the second row from index 1 to index 0. Its `clientId` stays the same.

The UI calls `deleteRow(clientId)` or `deleteRows(ids)` on
`useEditableTableRows`. A single deletion becomes a set containing one
ID. The editor supplies exactly one callback for changing the form.

| Callback | How the hook uses it |
| --- | --- |
| `removeRow(index)` | Resolve the selected IDs against the current array, then call the editor once per matching index, highest first. This fits an array API such as `form.removeFieldValue(name, index)`. |
| `removeRows(ids)` | Pass the whole set to the editor once. A collection editor can filter the array in one pass and clear errors and blur history for the deleted IDs. |

For example, deleting B and D from `[A, B, C, D, E]` targets indexes 1
and 3. Removing index 1 first shifts D to index 2, so removing index 3
next would delete E. Removing index 3 first keeps index 1 valid.

Both paths share the same safeguards. The hook blocks deletion during
submission or when only a blank placeholder remains. After removal it
adds a blank row if the list is empty and clears the selection.

<a id="rendering-a-window-of-rows"></a>

## Virtualizing table rows

Imagine an editable table with 500 rows and five inputs per row. Storing
the rows in one collection field reduces field registration work. Rendering
all 2,500 inputs still costs time. **Row virtualization** (also called windowing)
limits how many rows React mounts at once. The form keeps all 500 rows,
so totals, selection, validation and submission still cover the full list.

See [when to virtualize](form-performance.md#when-to-virtualize) before introducing this extra complexity.

### What does a row virtualization hook do?

The hook uses the page scroll position, the table's position on the page
and measured row heights to decide which rows to mount. It includes a few
extra rows on both sides so they are ready when the user scrolls. It also
keeps the first and last rows for keyboard entry and the focused row and
its neighbors so scrolling preserves focus and Tab can move between rows.

| Return value | Purpose |
| --- | --- |
| `rowVirtualization` | Tells the table which row indexes to render, how much space to leave for skipped rows and how to measure mounted rows. When omitted, the table renders every row. |
| `bodyRef` | Gives the hook and focus recovery code access to the same table body in either mode. |
| `pinRow(id)` | Keeps a row mounted by stable ID even outside the viewport. The caller can then focus and scroll to its input. |

### How does `scrollMargin` locate the first row?

When the whole page scrolls, the browser measures scrolling from the top
of the document. The table body may start much farther down, after the
page title, form fields and column headers. TanStack Virtual uses
`scrollMargin` as the starting position of the rows in that same coordinate
system. This setting adds no visible space.

Suppose the first row starts 600 px down the document. After the user
scrolls 900 px, the viewport starts 300 px into the rows. With 60 px rows,
row 6 starts at the top of the viewport. Assuming a margin of zero would
put row 16 there instead. The virtualizer could skip rows the user should
see and leave a blank gap where their controls belong.

Measure the start of the table body (`<tbody>`) after layout, before paint.

```ts
const scrollMargin = body.getBoundingClientRect().top + window.scrollY;
```

The first term is the body's position relative to the viewport. The second
is the page scroll position. In this example, they add up to
`-300 + 900 = 600` px. Ordinary scrolling changes the two terms by opposite
amounts, so the hook does not need to remeasure on every scroll. The
virtualizer tracks scrolling to decide which rows to mount.

For a scrollable dialog, measure from the inside of its viewport instead.
Subtract the viewport's top and top border from the body position, then add
the viewport's own scroll offset. Two tables in the same dialog therefore
have different margins. Observe the scrollable content for size changes so
the second table tracks changes in the height of the first. See the
[receiving example](data-tables.md#current-usage).

### Why watch both the form and the window for resizing?

The hook measures once when virtualization starts. It then uses two signals
to decide when to measure the table body's position again.

| Signal | Example |
| --- | --- |
| `ResizeObserver` on the enclosing form | A validation message above the table makes the form taller and pushes the rows down. The browser window stays the same size. |
| `resize` on the browser window | A narrower viewport makes a page title outside the form wrap. The whole form can move down while keeping its own dimensions. |

Watching only the table body would miss a change above it that moves
every row without resizing the body. Watching the form catches more of
these changes. The window listener covers viewport changes that leave
the form's size unchanged. Both can fire for the same layout change.

Neither signal directly observes position. A banner appearing above the
form can move it without resizing the form or window. If a layout adds
such a banner, remeasure when it opens or closes, or observe the element
whose size changes. Individual row heights are measured separately by
`measureRow`.

### Why does `rangeExtractor` keep rows outside the viewport?

TanStack Virtual calls `rangeExtractor` to get the indexes of the rows to
mount. Its default extractor includes the visible rows plus a buffer on
either side called **overscan**. That buffer follows the viewport. Keyboard
focus can stay behind when the user scrolls with a mouse or trackpad.

For example, imagine 500 rows. The user focuses an input in row 50 and
scrolls to rows 200–215 without clicking anywhere. With four rows of
overscan on either side, the default extractor returns rows 196–219.
The custom extractor adds five more rows in this example. These are
one-based row numbers. The code uses zero-based indexes.

| Extra row | Why keep it mounted? |
| --- | --- |
| 1 | Tab entering the table body from above can reach the first row. |
| 49 | Shift+Tab from the first focusable control in row 50 can move to the previous row. |
| 50 | Removing the focused input from the DOM would lose keyboard focus. The form still holds its value. |
| 51 | Tab from the last focusable control in row 50 can move to the next row. |
| 500 | Shift+Tab entering the table body from below can reach the last row. |

The browser can only tab to controls that exist in the DOM. Keeping row
50 alone would leave a gap in the tab order. Tab could jump straight to
row 196. Once focus enters row 51, the `focusin` listener records its stable
ID and the hook keeps rows 50–52 mounted. One neighbor in each direction
is enough to keep moving through consecutive rows with focusable controls.
Error recovery can also call `pinRow(id)` to mount a target before focusing it.

The hook remembers the row by stable ID and uses `useMemo` to look up its
current index. Scrolling changes the visible rows but usually leaves the
entries array and focused ID unchanged, so those renders reuse the index.
Changing focus or replacing the array triggers a new lookup. For example,
deleting a preceding row shifts the focused row up by one. If the focused
row disappears, the lookup returns `-1` and no neighbors are pinned.

The extractor uses a `Set` to avoid duplicates and sorts the indexes into
table order. It adds at most five rows beyond the default range. The table
uses inert spacers for skipped rows so the mounted rows keep their scroll
positions. Keeping both endpoints also lets the table represent all skipped
space as gaps **between** rows, using only `spacerHeightBefore`.

Browser Find and assistive technology can miss content in unmounted rows.
See [virtualized rows](data-tables.md#row-virtualization) for the table contract.

## Error summaries and focus recovery

An inline error tells the user what to correct in one input. An error
summary helps them find that input after submission, even when it is far
away or temporarily absent from the page. It also displays messages that
have no single editable target. The summary reads existing validation
results without running the validators again.

### Where should the summary appear?

In a long editor, the user may submit from the last row with the table
heading far above the viewport. Keep the summary and its navigation
button inline with the totals and commands in the fixed action bar.
Allow them to wrap when space runs out so they stay visible while scrolling.
When row selection replaces the save buttons with bulk actions, keep
the same summary mounted. The table hook keeps a reference to the last handled
submission. The summary calls `useCollectionErrorRecovery` with this reference
so corrections update the summary independently of the table. Selection changes must never send focus back to an earlier error.

Reserve space below the table for the actual height of the bar. Messages
and wrapped buttons can make it taller on small screens. Limit the height
of a long list of notices and let it scroll inside the bar so users can
still reach the last row and the actions.

### How does the summary decide which row comes first?

Imagine a list of 500 items. Row 120 has two invalid inputs and row 350
has one. The summary reports **two affected rows** and points to row 120.

1. Read cell errors from both client validation and the server response.
2. Collect the stable item IDs from the cell keys in a `Set`. Two invalid
   inputs in the same row contribute one ID.
3. Scan the current rows once to count matching IDs and record the first
   matching row’s ID and position. This excludes deleted items and preserves
   table order even if the server reported row 350 first.

Show collection notices first, then row notices with their current row
numbers. When notices and cell errors coexist, also identify the first
editable error. A row notice alone gives no input to focus, so it should
never produce a button that promises to take the user to an input.

### How can the browser focus an input that isn't mounted?

A virtualized table renders only a subset of its rows. Searching the page
for the first invalid input could skip row 120 entirely. Use form state to
choose the row, then use the page to find the control inside it.

1. On submission, give the first enabled invalid input in the form header
   priority over row errors.
   Explicit row navigation skips unrelated header errors. If a required
   selection disables the row picker, pass its prerequisite control as
   `prerequisiteRef` until the picker is enabled. For example, Transfer
   directs the user to the source warehouse first.
2. Resolve the first invalid item's ID to its current index.
   If the row is missing, ask the virtualizer to **pin** it. Pinning adds
   that row to the rendered set even outside the visible range.
3. On the next animation frame, look inside that row for the first enabled input
   marked `aria-invalid="true"`. This gives React a chance to mount the row
   and a closing confirmation dialog a chance to release focus. Check
   whether header and row controls are enabled in that frame, since a
   combobox can still be disabled during the submit layout effect.
4. Focus the control with `preventScroll: true`, then scroll it into view
   once. If the control is missing, cannot receive focus, or only notices
   remain, focus the summary instead.

### How do we announce changes without repeating the whole list?

Keep the detailed messages outside the live `<output aria-atomic="true">`.
With notices, the output contains only their count and, when available,
the first editable error location. For example, correcting one of 50
notices can announce “49 product notices” without repeating the remaining
messages. Count notices separately from affected rows because one row
can have several notices. With only cell errors, the output reports the
affected row count and first error location.

Keep the details visible in a named, scrollable region with `tabIndex={0}`
so keyboard users can revisit them. Focus that region when there is no
editable target. Without notices, use `tabIndex={-1}` on the summary so
it can receive fallback focus without adding a Tab stop.

### Why keep a navigation button after moving focus?

Handle automatic focus once per submit attempt. Fixing the first error in
row 120 should leave the user in that input. Once both errors in row 120
are fixed, the summary points to row 350 without moving focus. The user
can then choose the navigation button to go directly to the remaining
table error. That action skips the header check. When no editable errors
remain, hide the button and keep any outstanding notices visible.

### How can I reproduce this manually?

1. Start with valid header fields and one populated row. Clear a required
   input while leaving the rest of the row filled. A completely blank
   placeholder may be ignored.
2. Press Tab. Expect an inline error. Before the first submit attempt,
   leaving the field alone does not trigger the summary navigation button.
3. Submit the invalid form. Expect focus to return to the invalid input.
   Scroll to the bottom. The summary and its navigation button should
   remain visible in the action bar. Activate the button to return to
   the first invalid input in the table.
4. For the offscreen case, use 60 valid rows. Scroll to row 30 and clear
   a required value. Scroll back to the top and click an input in row 1.
   Submit without correcting the value. Expect row 30 to appear with
   focus on the invalid input.

Scrolling alone can leave the last focused row mounted. Moving focus to
row 1 lets the virtualizer unmount row 30 before submission.
An invalid header takes priority on submit. Use the summary button to
target the first table error directly.

## Blur tracking (`blurredFields`)

### What does it remember?

An input **blurs** when it loses focus, for example when the user presses Tab.
`blurredFields` records which inputs have lost focus at least once since the
last reset. Returning to an input leaves its flag set.

Blur and editing are independent. A user can tab through a field without
changing its value, or change a value while the field still has focus.

### Why track it?

Validation answers “Is this value valid?” Blur history helps answer “Should
the user see the error yet?” Separating these decisions lets the form check
each change while giving the user time to finish their first attempt.

Consider a required field that needs at least three characters.

| User action | Value valid? | What the user sees |
| --- | --- | --- |
| Type `a` for the first time | No | No message yet |
| Press Tab | No | “Enter at least three characters” |
| Return and type `abc` | Yes | The message disappears immediately |
| Delete the last character | No | The message returns immediately |

If the user submits while still typing, the form reveals validation errors
even for inputs that have never lost focus. Server errors appear as soon as
they arrive.

### How does an input decide what to show?

The [validation visibility rules](forms.md#validation--ux-model) can be
expressed as a simple decision for one input.

```ts
const hasBlurred = useSelector(blurredFields, (state) => state.blurred.has(fieldKey));
const submitted = useSelector(blurredFields, (state) => state.submittedIds?.has(clientId));
const showClientError = hasBlurred || (submitted ?? submissionAttempts > 0);
const visibleError = serverError ?? (showClientError ? clientError : undefined);
```

The form owns the values, validation messages and submit count.
Editors where changing one input can validate another can call
`recordSubmission(rows)` before validation. This records the IDs present at
that attempt, including unmounted rows. The cell and the summary both wait
for blur or a new submission before revealing errors on later additions.
Without this snapshot the editor uses its form-wide attempt count.
Correcting a value clears its error while preserving its blur history.

### Why use a separate TanStack store?

If the form library already tracks `isBlurred` for each input, use it.
When an array is registered as one field, `form.store` exposes only one
blur flag for the group. A selector can only read information the store
already holds. Using the shared flag could reveal errors on every input
when the user leaves just one.

A form hook can create one store per form instance and return it alongside
the form. This gives each input access to its own flag and lets the form
reset all flags together. It also preserves history when an input temporarily
unmounts, as happens when a long list renders only the rows in view.

### Why choose a store over local state or a ref?

Imagine a user presses Tab without changing an invalid value. The validation
result stays the same, but the input now needs to show the message. What
tells React to render it again?

| Approach | What happens on blur | When to use it |
| --- | --- | --- |
| `useState` in each input | Updating the flag renders that input. Unmounting loses the flag. | Inputs that stay mounted |
| `useState` in the form | Replacing the set renders the owner. Passing the changed set to each input can trigger unrelated renders. | Small forms with shared history |
| `useRef` in the form | Updating the ref silently records the key. The message can stay hidden until another render. | Data that doesn't need to update the screen |
| TanStack Store with a selector per input | Each subscriber can check its flag. React only needs to render the subscribers whose result changed. | Repeating inputs that share history and can unmount |

### What does `createCollectionBlurStore` do?

This function creates a TanStack store with blurred input keys and optional submitted row IDs. Each form keeps its own instance.

```ts
const [blurredFields] = useState(createCollectionBlurStore);
```

Here `useState` keeps the same store instance across renders. TanStack
handles notifications when the contents change. The `mark` action uses the
store's `setState` function to record the first blur.

```ts
function mark(key: string) {
  setState((state) => state.blurred.has(key)
    ? state
    : { ...state, blurred: new Set(state.blurred).add(key) });
}
```

The first blur adds the key to a **new set**. Mutating the existing set in
place would keep the same object identity, so a subscriber could miss the
change. Repeated blurs return the original set because the flag is already true.

### How does each input subscribe?

```ts
const hasBlurred = useSelector(blurredFields, (state) => state.blurred.has(fieldKey));
const onBlur = () => blurredFields.actions.mark(fieldKey);
```

When `item-42.name` loses focus, its handler records the key. Its selector
changes from `false` to `true`, so React renders the input with any existing
error. A neighboring input may also check its key. If its boolean stays the
same, the store update alone doesn't cause that input to render.

**Checking a selector and rendering a component are separate costs.**
A custom store can notify just the listeners for one key. With a
shared set we copy the keys on first blur and check mounted subscriptions.
In return, TanStack handles subscriptions and cleanup. Its `useSelector`
uses React's external store subscription mechanism internally, so a
custom `useEntryBlur` hook and a map of listeners are unnecessary. See the
[interaction budgets](form-performance.md#interaction-budgets) for first blur, repeat blur and correction.

### How do updates and resets work?

| Event | What the store does | Why |
| --- | --- | --- |
| Input mounts | Subscribe to the store and select its flag | Restore the current state and listen for changes |
| Input loses focus | Call `actions.mark(key)` | Reveal this input’s errors after the first blur |
| Input temporarily unmounts | Unsubscribe and keep the flag | Restore the same behavior when the input returns |
| Submission starts in a row-scoped editor | Call `actions.recordSubmission(rows)` | Reveal errors only for the rows present at this attempt |
| Item is deleted | Call `actions.forget(keys, ids)` for its inputs | Remove obsolete history without affecting other items |
| Submission fails | Keep the flags | Let the user continue correcting the same values |
| Form resets to a new starting point | Reset the store and the form together | Start fresh even when the new values reuse the same keys |

For repeating inputs, build each key from a stable item ID and a field name,
such as `item-42.name`. A position like `items[2].name` can refer to a different
item after deletion or reordering. Using the position would let one input
inherit another's blur history.
