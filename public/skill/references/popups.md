# Open dialogs and notices

## Confirm a stable target

- Dialog IDs span windows' contents even inside `ui.key`. Declare dialogs outside changing rows each pass.
- Call `ui.open_dialog(id)` on events. Guard conflicting [shortcuts](menus.md).
- Capture owner ID, record ID and name. On confirmation recheck IDs and skip missing targets.

```rust
use cpui::{Shortcut, Ui};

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
        let yes = ui.key("confirmation", |ui| {
            ui.alert_dialog("remove", &self.title).description("This cannot be undone.")
                .cancel("Keep").confirm("Remove").danger().confirmed()
        });
        if yes { return self.target.take(); }
        if ui.dialog_dismissed("remove") { self.target = None; }
        None
    }
}

fn search(ui: &Ui<'_>) -> bool {
    !ui.is_dialog_open("remove") && ui.shortcut_pressed(Shortcut::command('k'))
}
```

- `alert_dialog(...).danger()` focuses Cancel. Escape cancels, scrim clicks leave alerts open.

## Edit in a modal

- Absolute layers pass clicks through gaps or disabled controls. Use `ui.dialog` for modals.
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
        ui.dialog("edit").title("Edit name").children(|ui| {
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
- Check actions on tall scrolling dialogs with errors visible.

## Keep one Escape from dismissing two dialogs

- Declare confirmation before the editor to prevent scrim ID reuse on Escape with motion off.

```rust
fn discard(ui: &mut cpui::Ui<'_>, draft: &mut String) -> bool {
    let yes = ui.alert_dialog("discard", "Discard changes?")
        .confirm("Discard").danger().confirmed();
    ui.dialog("edit").title("Edit").children(|ui| {
        ui.text_input(draft).aria_label("Name");
    });
    if ui.dialog_dismissed("edit") { ui.open_dialog("discard"); }
    if ui.dialog_dismissed("discard") { ui.open_dialog("edit"); }
    yes
}
```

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
- Toasts last 4 seconds, 8 with actions. Hover or focus pauses expiry.
- Actions close toasts. Tie Undo to the corresponding change.
- Set toast `.duration(duration)` or use `.persistent()` with `ui.close_toast(id)`.
