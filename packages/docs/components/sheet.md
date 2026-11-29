---
title: Sheet
description: A panel from an edge of the screen that is swiped by the browser's own scrolling.
outline: [2, 3]
---

# Sheet

A sheet is a dialog that comes in from an edge of the screen and is moved by scrolling it: the
panel sits in a scroll container, so a finger swiping it, the momentum after the finger lifts and
the bounce at the end are all the browser's own. It can rest part way at snap points, and a sheet
opened from another stacks above it.

```ts
import {
  Sheet,
  SheetBackdrop,
  SheetBody,
  SheetContent,
  SheetDialog,
  SheetHandle,
  SheetHeading,
} from "ropav";
```

The first child of `Sheet` is the trigger. `SheetBackdrop` holds the layer that dims the page and
the scroll stage, `SheetContent` is the panel against its edge, and `SheetDialog` is the dialog
inside it. `SheetHandle` is the grab bar, and `SheetHeader`, `SheetBody` and `SheetFooter` divide
the dialog so only the body scrolls.

<Demo title="sheet-placement.vue">
<DemoSheetPlacement />

<template #code>

<<< @/.vitepress/theme/demos/sheet-placement.vue

</template>
</Demo>

## Sheet or Drawer

Both are a dialog from an edge, and [Drawer](/components/drawer) is unchanged beside this one.

- **Sheet** is moved by native scrolling. A swipe has the platform's feel — momentum, the bounce,
  snapping — and nothing runs a script per frame. It adds snap points and nesting. The price is a
  scroll container two viewports long over the page, with the consequences listed
  [below](#things-to-know).
- **Drawer** is moved by a pointer drag that sets a transform. It has no snap points or nesting,
  but nothing of the page's scrolling is involved, which keeps it predictable on a desktop page
  with a mouse wheel and on browsers without scroll-driven animations.

Reach for a sheet on a touch-first screen, and for a drawer on a panel that mostly sits beside the
content on a large one.

## Which edge

`placement` on `Sheet` takes `bottom` (the default), `top`, `left` or `right`. These are physical
edges: a right sheet comes from the right in a right-to-left page too. The placement lives on the
root because it decides the whole overlay — which way the panel is swiped, and where the stage
puts it.

`is-detached` holds the sheet off the edges, rounded all round.

## Swiping and the handle

Swiping the panel back the way it came closes the sheet once it is out of sight, the same as
pressing beside it or pressing <kbd>Esc</kbd>. A short swipe springs back.

A mouse has no swipe, so `SheetHandle` takes a pointer drag: the sheet follows it, and on release
goes back to rest, or out when it was pulled a quarter of its height or flicked. The handle is
only for a pointer; a finger can swipe the whole panel.

## Snap points

`snap-points` lists where the sheet can rest short of its full size, each the length of sheet left
showing, smallest first. A number is pixels; any other CSS length is used as written, and a
percentage is of the sheet. It opens at the first point, and drawn out past the last it shows all
of itself, which needs no point of its own.

<Demo title="sheet-snap-points.vue">
<DemoSheetSnapPoints />

<template #code>

<<< @/.vitepress/theme/demos/sheet-snap-points.vue

</template>
</Demo>

The page stays clear while the sheet rests at a point and dims as it is drawn out past the last.
At a point, a swipe on the body moves the sheet rather than its content: the body scrolls only
once the sheet is fully out, when `SheetContent` carries `data-expanded="true"`.

## A sheet that cannot be dismissed

`:is-dismissable="false"` ignores Escape and presses outside, and the sheet cannot be swiped away
either: it stops at its smallest snap point, or at its full size when it has none. A `SheetClose`
or the dialog's `close` still closes it.

## Nesting

`SheetNestedRoot` opens a sheet from inside another. The one below steps back into the screen as
the new one comes in, and forward again as it is swiped away. Only the bottom sheet dims the page.
<kbd>Esc</kbd> and a press outside close the top sheet alone, and focus goes back to its trigger
inside the sheet below.

<Demo title="sheet-nested.vue">
<DemoSheetNested />

<template #code>

<<< @/.vitepress/theme/demos/sheet-nested.vue

</template>
</Demo>

`SheetNestedRoot` takes the same props as `Sheet`, and refuses to render outside another sheet.
The step back runs on scroll-driven animations, so where those are missing the sheet below stays
where it is, and under reduced motion it does not move.

## Things to know

- **A swipe while the sheet is still scrolling in** counts as a swipe: one that takes it back out
  closes it.
- **A mouse wheel over the dimmed page moves the sheet.** The scroll container covers the
  viewport, so the wheel scrolls it rather than the page, which is inert anyway.
- **The root's `timeline-scope` is set inline while a sheet is open**, so a sheet below can follow
  the one above it. An inline `timeline-scope` of the app's own on `<html>` is overridden for that
  time.
- **Snap points are listed smallest first.** The page dims from the last one, so a list out of
  order dims it too soon.

## Accessibility

- Focus moves into the dialog once the sheet has scrolled in — not before, so a screen reader's
  cursor moving into it does not cut the scroll short — and back to the trigger when it closes.
  The page behind is inert while it is open.
- `SheetHeading` names the dialog; without one, the trigger does.
- `SheetHandle` is `aria-hidden`: a pointer affordance with nothing to announce. Swiping is never
  the only way out — <kbd>Esc</kbd>, a press outside and the close controls all close a sheet that
  can be dismissed.
- `SheetDialog` takes `role="alertdialog"` for a sheet that interrupts, and hands `close` to its
  slot.

## API

<Api family="sheet" />
