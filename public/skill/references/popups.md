# Open dialogs and notices

## Confirm beside a button

Declare the button and its Popconfirm together each pass. Key both by the owner and record so sorting or switching lists cannot redirect a pending removal.

```rust
fn remove_member(ui: &mut cpui::Ui<'_>, team: u64, member: u64, name: &str) -> Option<(u64, u64)> {
    let target = (team, member);
    ui.key(("remove", target), |ui| {
        let remove = ui.button("Remove").response();
        ui.popconfirm(&remove, format!("Remove {name}?"))
            .cancel("Keep").confirm("Remove").danger().confirmed().then_some(target)
    })
}
```

Only the confirm button returns a target. Escape and outside presses dismiss the panel. On both Popconfirm and AlertDialog, `.danger()` focuses Cancel.

## Confirm after a menu closes

- When a [menu](menus.md) closes on selection, its item cannot anchor a confirmation. Capture the owner ID, record ID and display name on that event, then open an alert outside the list.
- Declare the alert each pass. Dialog IDs are window-wide, even inside `ui.key`. Guard conflicting shortcuts.
- For either confirmation, resolve the returned IDs again before removing anything. Skip a missing target and never substitute the current selection.

```rust
use cpui::Ui;

#[derive(Default)]
struct Confirm { target: Option<(u64, u64)>, title: String }

impl Confirm {
    fn show(&mut self, ui: &mut Ui<'_>, request: Option<(u64, u64, &str)>)
        -> Option<(u64, u64)>
    {
        if let Some((owner, id, name)) = request && !ui.is_dialog_open("remove") {
            self.target = Some((owner, id));
            self.title = format!("Remove {name}?");
            ui.open_dialog("remove");
        }
        let yes = ui.alert_dialog("remove", &self.title).w(360)
            .description("This cannot be undone.")
            .cancel("Keep").confirm("Remove").danger().confirmed();
        if yes { return self.target.take(); }
        if ui.dialog_dismissed("remove") { self.target = None; }
        None
    }
}
```

Escape cancels an alert. Clicking its scrim leaves it open.

## Edit in a modal

- Use `ui.dialog` to block interaction behind an editor. Absolute layers pass clicks through gaps or disabled controls.
- `.w(...)` sets the panel width in logical pixels on Dialog and AlertDialog. Defaults are 512 and 420 respectively and grow with larger text. Both stay inside the window. Use `.panel(|s| s.p(16).gap(8))` for custom panel styling.
- Open `ui.sheet(id).title("Edit").side(Side::Right).size(320).children(...)` with `ui.open_dialog(id)`.
- `ui.drawer(id)` gives a bottom drawer.

```rust
use cpui::Ui;

#[derive(Default)]
struct Edit { draft: String, select: bool }

impl Edit {
    fn view(&mut self, ui: &mut Ui<'_>, name: &mut String) {
        if ui.button("Edit").clicked() {
            self.draft.clone_from(name);
            self.select = true;
            ui.open_dialog("edit");
        }
        ui.dialog("edit").title("Edit name").w(440).children(|ui| {
            let input = ui.field("Name").children(|ui| ui.text_input(&mut self.draft).response());
            ui.focus_on_open(&input);
            if std::mem::take(&mut self.select) {
                ui.select_text(&input, 0..self.draft.len());
            }
            let valid = !self.draft.trim().is_empty();
            ui.row().w_fill().justify_end().gap(8).children(|ui| {
                if ui.button("Cancel").outline().clicked() { ui.close_dialog("edit"); }
                let save = ui.button("Save").primary().disabled(!valid).clicked();
                if valid && (save || input.submitted()) {
                    *name = self.draft.trim().to_owned();
                    ui.close_dialog("edit");
                }
            });
        });
        if ui.dialog_dismissed("edit") { self.select = false; }
    }
}
```

- Dialogs consider the last `ui.focus_on_open(&input)` once per opening. Successful explicit focus wins.
- Dialog closure normally restores available prior focus.
- Check `ui.dialog_dismissed(id)` after declaring `ui.dialog` for Escape or scrim clicks.
- Handle `ui.close_dialog(id)` and alert confirmation separately from dismissal.
- Keep dialog data valid during fade-out while bodies can run.
- To confirm discarding edits, open a separately keyed alert on editor dismissal. Preserve the draft and reopen the editor if the alert is dismissed.

## Place floating content

- Use `.tooltip(text)` or `ui.tooltip_with(&r, text).side(Side::Top).align(Align::End).delay(Duration::ZERO)`.
- `ui.hover_card(&r).children(...)` supports clickable content.
- Place custom content with `ui.overlay(Place::At(x, y)).children(...)`.
- `ui.overlay_for(&r, Place::Below(r.rect())).children(...)` tracks anchor layout changes.

## Offer Undo on a toast

```rust
use cpui::{Edges, ToastPosition, Ui};

cpui::actions! { enum Notice { Undo = "undo" } }

fn notice(ui: &mut Ui<'_>, applied: bool) -> bool {
    ui.set_toast_position(ToastPosition::BottomCenter);
    ui.set_toast_insets(Edges { bottom: 56.0, ..Edges::default() });
    if applied { ui.toast("Updated").key("update").success().action("Undo", Notice::Undo); }
    ui.action(Notice::Undo)
}
```

- Post `ui.toast` once. Repeating a visible title or explicit `.key(id)` restarts expiry.
- Set a shared width with `ui.set_toast_width(320)`.
- Toasts last 4 seconds, 8 with actions. Hover or focus pauses expiry.
- Actions close toasts. Tie Undo to the corresponding change.
- Set toast `.duration(duration)` or use `.persistent()` with `ui.close_toast(id)`.
