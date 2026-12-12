# WCAG 2.2 A and AA checks

Use these prompts to plan implementation and testing. Confirm applicability, alternatives, thresholds and exceptions in the [W3C Recommendation](https://www.w3.org/TR/WCAG22/) and [How to Meet WCAG](https://www.w3.org/WAI/WCAG22/quickref/). For an audit record pass, fail, inapplicable with reason, or unverified per criterion and scope. Distinguish design advice from conformance evidence.

## Content, structure and media

| Criterion | Test |
| --- | --- |
| 1.1.1 A | Check alternatives by purpose. Describe meaningful images, name image actions, offer equivalent data for charts and ignore decoration. Check CAPTCHA and other special cases separately. |
| 1.2.1 A | For prerecorded audio-only or video-only content provide an appropriate equivalent, such as a transcript or an audio alternative for silent video. |
| 1.2.2 A | Verify synchronized captions for prerecorded audio in video, including important sounds and speaker identity. |
| 1.2.3 A | For prerecorded synchronized media check for a complete media alternative or audio description of important visual events. |
| 1.2.4 AA | Check captions for live audio in synchronized media. |
| 1.2.5 AA | Verify visual information in prerecorded video is conveyed through audio description where the existing audio leaves gaps. A transcript alone is insufficient here. |
| 1.3.1 A | Check that headings, lists, fields, groups, table headers and other visually conveyed relationships are available programmatically or in text. |
| 1.3.2 A | Read in DOM order without layout. Check meaning across responsive reordering, overlays and inserted content. |
| 1.3.3 A | Ensure instructions survive removal of position, shape, sound and other sensory cues. |
| 1.3.4 AA | Operate in portrait and landscape unless a particular orientation is essential. |
| 1.3.5 AA | Identify covered personal information fields programmatically, using appropriate HTML autocomplete tokens for the user's own information. |

## Visual presentation and audio

| Criterion | Test |
| --- | --- |
| 1.4.1 A | Check links, validation, required fields and charts without color differences. Add text, icons, patterns or other cues as needed. |
| 1.4.2 A | For autoplay audio lasting over three seconds offer pause, stop or independent volume adjustment. |
| 1.4.3 AA | Measure actual foreground against composited backgrounds. Require 4.5:1 for ordinary text and 3:1 for large text (at least 18 pt or 14 pt bold, or equivalent). Check placeholders and errors. Do not round up. Consider inactive controls, logos and incidental text exceptions. |
| 1.4.4 AA | Resize text to 200% and check labels, controls and content for loss. Preserve browser zoom. |
| 1.4.5 AA | Render real text where possible. Verify necessity or customization before accepting text baked into images. |
| 1.4.10 AA | For vertically scrolling pages test at 320 CSS px wide, e.g. 1280 px at 400% zoom. For horizontal reading layouts test 256 CSS px high. Check for lost functionality and two-axis scrolling. Scope exceptions to genuinely two-dimensional content such as a complex table. |
| 1.4.11 AA | Measure required control boundaries, states and meaningful graphics against adjacent colors at 3:1. Check custom focus cues. Account for inactive controls and unmodified user-agent styling. |
| 1.4.12 AA | Override line height to 1.5 times font size, paragraph spacing to 2em, letter spacing to 0.12em and word spacing to 0.16em together where applicable. Look for clipping or lost controls. These are resilience tests, not required design defaults. |
| 1.4.13 AA | For additional hover/focus content test dismissal without moving away, moving the pointer onto it, and persistence while needed. Check the non-obscuring and browser-controlled exceptions. |

## Keyboard, timing and navigation

| Criterion | Test |
| --- | --- |
| 2.1.1 A | Complete actions with a keyboard, including custom gestures, without timed key sequences. Check exceptions for inherently path-dependent input. |
| 2.1.2 A | Enter and leave every control and embedded surface with the keyboard. Document any unusual exit sequence. Test closing a modal while focus is contained. |
| 2.1.4 A | For single-character shortcuts provide off, remapping with a modifier, or activation only when the relevant component has focus. |
| 2.2.1 A | Check timeouts. Allow disabling, adjusting or extending time under the criterion's conditions. Verify claimed exceptions such as essential timing. |
| 2.2.2 A | Check automatically moving, blinking or scrolling content lasting over five seconds alongside other content. Offer pause, stop or hide unless essential. Check automatic updates separately, including frequency controls. |
| 2.3.1 A | Avoid more than three flashes in a second. If flash safety depends on size, luminance or red thresholds, require appropriate measurement before marking it passed. |
| 2.4.1 A | Verify a working method to skip repeated blocks, such as a skip link to main content. |
| 2.4.2 A | Check that document titles identify page purpose, including after client-side navigation. |
| 2.4.3 A | Walk forward and backward through controls. Preserve meaning and operability after insertions, errors and removal. Avoid positive tabindex to patch DOM order. |
| 2.4.4 A | Determine each link's destination or purpose from its name and programmatically available context. |
| 2.4.5 AA | Look for multiple ways to locate a page in a set, with exceptions for process steps or results. |
| 2.4.6 AA | Check that headings and labels describe their topic or action. |
| 2.4.7 AA | Confirm a visible keyboard focus indicator throughout the task. Inspect custom outlines in both themes and high contrast. |
| 2.4.11 AA | Check author overlays, sticky bars and scroll containers. A focused component must not be entirely obscured by authored content. Aim for full visibility. The stricter no-part-hidden criterion is AAA. |

## Pointer, touch and alternative input

| Criterion | Test |
| --- | --- |
| 2.5.1 A | Offer a simple single-pointer option for path-based or multi-pointer gestures unless essential. |
| 2.5.2 A | Prefer activation on release. Test moving away before releasing and recovery where activation begins on press. |
| 2.5.3 A | Verify the accessible name contains the visible text label. Prefer starting with that text for speech interaction. |
| 2.5.4 A | Provide controls for device or user motion actions and allow motion input to be disabled where required. |
| 2.5.7 AA | Provide a single-pointer alternative to dragging, such as move buttons. A keyboard-only alternative does not resolve this criterion. Check essential and browser-controlled exceptions. |
| 2.5.8 AA | Measure the clickable area against 24 by 24 CSS px. For the [spacing exception](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html), draw a circle of diameter 24 CSS px at the center of each undersized target's bounding box. Check that it intersects neither another target nor another such circle. Consider inline, equivalent, browser-controlled and essential exceptions. A 44 px goal exceeds this minimum. |

## Language, predictability and help

| Criterion | Test |
| --- | --- |
| 3.1.1 A | Check that the page's declared language matches its main content. A number-format preference alone need not change it. |
| 3.1.2 AA | Mark passages in other languages appropriately. Consider proper names, technical terms and adopted words. |
| 3.2.1 A | Move focus through the page without triggering unexpected context changes. |
| 3.2.2 A | Change field values and selections. Give advance notice of an automatic context change or use an explicit action. |
| 3.2.3 AA | Compare the relative order of repeated navigation across pages, allowing user customization. |
| 3.2.4 AA | Check that the same functions are identified consistently across the page set. |
| 3.2.6 A | Where support mechanisms repeat across pages, keep their relative location consistent unless users change it. |

## Forms, authentication and assistive technology

| Criterion | Test |
| --- | --- |
| 3.3.1 A | Trigger each detected input error. Identify the affected item and explain the problem in text. |
| 3.3.2 A | Supply labels or instructions for input, including required formats and constraints. |
| 3.3.3 AA | Provide known corrections unless they would compromise security or purpose. |
| 3.3.4 AA | For covered commitments, data modifications, deletions or test submissions check for reversal, error checking with correction, or review and confirmation before final submission. |
| 3.3.7 A | Reuse or offer previously entered information within a process unless repetition is essential, required for security, or the information has expired. |
| 3.3.8 AA | Check every authentication step for memory, puzzle or transcription demands. Verify an alternative, assistive mechanism or applicable exception. Test password manager and paste support including one-time codes. |
| 4.1.2 A | Inspect names, roles and values. Verify changing states are exposed, assistive technology can operate the control and relationships still resolve after rerender. |
| 4.1.3 AA | Verify qualifying status changes such as results, progress and success are programmatically exposed to assistive technology without taking focus. |

WCAG 2.2 removed 4.1.1. Investigate invalid markup through its actual impact, such as broken label associations. Evaluate recommendations like reduced motion and clearer language separately from any claimed A or AA failure.
