---
name: cpui
description: Use when building or debugging a Rust desktop app with CPUI, or testing its interface headlessly with cpui-test.
---

# Build a CPUI app in Rust

This guide targets CPUI 0.5.0. Check the project's Cargo.toml and Cargo.lock first. Keep its version pins and verify version-specific APIs against the installed crate.

Read only the topics you need from `references/` beside this file. If you are reading [the hosted guide](https://cpui.io/skill/SKILL.md), use the links below. For an offline search, download the references together with this command.

```sh
curl --fail-early -sSf --create-dirs -o "target/cpui-skill/#1.md" \
  "https://cpui.io/skill/references/{collections,drag,drawing,editing,inputs,layout,menus,navigation,popups,state,tables,testing,widgets}.md"
```

## Before writing code

- For a new Rust 2024 app, use `cargo add cpui@0.5.0` and, for headless tests, `cargo add --dev cpui-test@0.5.0`.
- Speed up debug drawing with workspace `[profile.dev.package."*"]` and `opt-level = 2`.

## Build the view each pass

- Declare each visible widget every pass. CPUI can run `App::ui` repeatedly per frame.
- Clicks last one pass. Trigger work, dialogs and toasts on events.
- Build widgets before combining clicks with `||` to avoid skipping controls.
- Hide buttons with `if` or restyle with `.when(flag, |b| b.primary())`.
- A builder borrows `ui` until its statement ends. End each one with `;` before using `ui` again.
- Read `let t = ui.theme()` before starting a builder.
- On `.changed()` read the updated binding.
- Get a `Response` with `.response()`. Its `rect()` uses prior layout and starts empty.

## Keep actions on the right record

- Implicit widget IDs count siblings by kind under each parent.
- Use `ui.key(record.id, |ui| { ... })` with stable IDs independent of order and editable labels.
- Distinguish sibling scopes with `("list", id)` and `("draft", id)`.
- Keep owner and record IDs for pending actions. Apply structural edits after traversal.
- Cache filtered IDs until records or the query change.

## Start a testable Rust 2024 window

- Call `src/lib.rs`'s public `launch()` from the binary, or rename it `main` in a single file.
- The window is a column. Plain containers fit content.
- Use `.w_fill()` on toolbars and `.fill()` between fixed siblings for scrolling.
- Name controls via `ui.field` or `.aria_label(...)`. Add tooltips to icon-only buttons.

```rust
use cpui::{App, IconName, Options, Ui};

#[derive(Default)]
pub struct Notes {
    draft: String,
    notes: Vec<String>,
}

impl App for Notes {
    fn ui(&mut self, ui: &mut Ui<'_>) {
        ui.column().fill().p(16).gap(12).children(|ui| {
            ui.heading("Notes");
            ui.row().w_fill().gap(8).children(|ui| {
                let input = ui.text_input(&mut self.draft).aria_label("Note")
                    .placeholder("Write a note").response();
                let blank = self.draft.trim().is_empty();
                let add = ui.button("Add").primary().icon(IconName::Plus).disabled(blank).clicked();
                if !blank && (add || input.submitted()) {
                    self.notes.push(std::mem::take(&mut self.draft));
                    ui.focus(&input);
                }
            });
            ui.scroll().fill().gap(8).scrollbar_gutter().stick_to_end().children(|ui| {
                if self.notes.is_empty() { ui.text("Press Enter to add a note.").muted(); }
                for note in &self.notes { ui.text(note).w_fill().selectable(); }
            });
            ui.text(format_args!("Notes ({})", self.notes.len())).text_sm().muted();
        });
    }
}

pub fn launch() -> Result<(), cpui::Error> {
    let options = Options::new("Notes").size(560, 420).min_size(320, 220);
    cpui::run(options, Notes::default())
}
```

## Find a task

- [Layout](https://cpui.io/skill/references/layout.md) covers sizing, breakpoints, alignment, grids, layers and theme.
- [Widgets](https://cpui.io/skill/references/widgets.md) covers buttons, clipboard feedback, progress, icons, tabs, text and images.
- [Forms](https://cpui.io/skill/references/inputs.md) covers choices, dates, numbers, Tab, validation and focus after a row is deleted.
- [Editing](https://cpui.io/skill/references/editing.md) covers single-line paste rejection, draft edits, Enter and Escape.
- [Lists](https://cpui.io/skill/references/collections.md) covers virtual rows, overscan, scroll offsets, jumps and focus.
- [Tables](https://cpui.io/skill/references/tables.md) covers headers, widths, sorting, selection and right clicks.
- [Dragging](https://cpui.io/skill/references/drag.md) covers drop targets, deferred file drags and reordering.
- [Navigation](https://cpui.io/skill/references/navigation.md) covers split panes, trees and breadcrumbs.
- [Menus](https://cpui.io/skill/references/menus.md) covers shortcuts, repeated keys, actions and popovers.
- [Dialogs](https://cpui.io/skill/references/popups.md) covers anchored confirmations, modal editors, sheets, toasts and Undo.
- [Runtime](https://cpui.io/skill/references/state.md) covers window controls, workers, files, timers and host tests.
- [Canvas](https://cpui.io/skill/references/drawing.md) covers charts, multi-touch, hit testing and partial redraws.
- [Testing](https://cpui.io/skill/references/testing.md) covers `audit`, gestures, roles, PNGs, themes and time.

## Verify the changed behavior

- Run the project's checks. For layout and focus changes, try a narrow window, long labels and both themes. The [testing guide](https://cpui.io/skill/references/testing.md) has an optional focus audit and PNG capture helper.
- For edits and destructive actions, test the record identity across sorting, filtering and removal. Confirm that Cancel, Undo and rejected input preserve the intended data.
- For input changes, try keyboard and pointer paths, including disabled controls. For animated views, check that redraws stop or follow a scheduled wake when idle.
