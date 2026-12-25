# How forms work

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
