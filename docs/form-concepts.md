# How forms work

## Connecting an input to a collection field

When a form registers an entire array as one field, the form owns the list
of values. Each editable cell still needs a value, a way to change it and
the right error message. A component such as `CollectionCell` connects one
input to one property of one item without registering another form field.

### Why create a component for each column?

`createEntryCell` is a function that returns a React component. Give it a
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

In TanStack Form, `dontValidate: true` skips automatic validation for that
write. The edit handler must still run the relevant checks. If changing one
field affects another, revalidate both. Copying the array still takes work
proportional to its length, but unchanged items keep their object references.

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
`groupEntryErrors` after a response, and a selector can call `entryMessage`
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
const hasBlurred = useSelector(blurredFields, (keys) => keys.has(fieldKey));
const showClientError = hasBlurred || submissionAttempts > 0;
const visibleError = serverError ?? (showClientError ? clientError : undefined);
```

The form owns the values, validation messages and submit count.
`blurredFields` stores only the keys of inputs that have blurred.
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

### What does `createEntryBlurStore` do?

This function creates a TanStack store containing a set of blurred input
keys and three actions that update the set. Each form keeps its own instance.

```ts
const [blurredFields] = useState(createEntryBlurStore);
```

Here `useState` keeps the same store instance across renders. TanStack
handles notifications when the contents change. The `mark` action uses the
store's `setState` function to record the first blur.

```ts
function mark(key: string) {
  setState((keys) => (keys.has(key) ? keys : new Set(keys).add(key)));
}
```

The first blur adds the key to a **new set**. Mutating the existing set in
place would keep the same object identity, so a subscriber could miss the
change. Repeated blurs return the original set because the flag is already true.

### How does each input subscribe?

```ts
const hasBlurred = useSelector(blurredFields, (keys) => keys.has(fieldKey));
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
[production comparison](form-blur-performance.md) for measured costs.

### How do updates and resets work?

| Event | What the store does | Why |
| --- | --- | --- |
| Input mounts | Subscribe to the store and select its flag | Restore the current state and listen for changes |
| Input loses focus | Call `actions.mark(key)` | Reveal this input’s errors after the first blur |
| Input temporarily unmounts | Unsubscribe and keep the flag | Restore the same behavior when the input returns |
| Item is deleted | Call `actions.forget(keys)` for its inputs | Remove obsolete history without affecting other items |
| Submission fails | Keep the flags | Let the user continue correcting the same values |
| Form resets to a new starting point | Reset the store and the form together | Start fresh even when the new values reuse the same keys |

For repeating inputs, build each key from a stable item ID and a field name,
such as `item-42.name`. A position like `items[2].name` can refer to a different
item after deletion or reordering. Using the position would let one input
inherit another's blur history.
