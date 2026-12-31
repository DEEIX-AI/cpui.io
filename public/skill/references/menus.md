# Route keyboard and menu commands

## Handle unclaimed input

- `ui.key_pressed(Key::Delete)` respects claims by focused widgets and popups.
- `ui.shortcut_pressed(Shortcut::command('f'))` respects claims such as text undo.
- Limit Delete and Enter to visible selections even after navigation or Undo.
- Focused buttons and checkboxes claim Enter. `ui.clear_focus()` releases focus.
- Guard raw shortcuts with `!ui.is_dialog_open("edit")` per blocking dialog.
- `ui.key_pressed_on(&r, Key::Down)` checks focus. Boolean queries collapse repeats.
- `ui.take_key(Key::Down)` removes input even from later focused widgets. See [textarea](editing.md).
- Read `ui.input().shift` and `ui.input().command` on clicks.
- `Shortcut::command('s')` and `mod-s` use Command on Apple platforms, Ctrl elsewhere.
- `Shortcut::new('s').ctrl()` binds explicit Ctrl+S even on macOS.

## Handle every press of a repeated key

- One frame can hold several presses. `key_pressed`, `shortcut_pressed` and `take_key` report a key once per frame.
- `ui.input().shortcuts` lists every press in order, plain keys such as `Shortcut::new(Key::Down)` included.
- Filter that list with `ui.shortcut_pressed(s)` to skip letters typed into a focused text field.

```rust
use cpui::{Key, Response, Shortcut, Ui};

fn presses(ui: &Ui<'_>) -> Vec<Shortcut> {
    ui.input().shortcuts.iter().copied().filter(|&s| ui.shortcut_pressed(s)).collect()
}

fn steps(ui: &Ui<'_>, cell: &Response) -> isize {
    if !cell.focused() { return 0; }
    ui.input().shortcuts.iter().map(|&s| match s {
        s if s == Shortcut::new(Key::Down) => 1,
        s if s == Shortcut::new(Key::Up) => -1,
        _ => 0,
    }).sum()
}
```

- Apply `presses(ui)` in order, for example `j`, `j`, Delete. Call it once per pass, after the text fields.
- For arrow keys between text cells call `steps` with each cell's `Response` of the previous pass.
- Then `ui.focus` the target cell.
- Test with several `h.ctx.input.push_shortcut(Shortcut::new(Key::Down))` calls before one `h.frame()`.

## Bind one action to several controls

- `ui.menu_item("Save").shortcut(Shortcut::command('s'))` only displays a hint.
- Menu `.action(command)` displays the binding and routes clicks through it.
- Call `ui.set_action_enabled(command, enabled)` before controls each pass to block disabled actions.
- Install bindings via `Options::keymap` and `h.ctx.set_keymap(keys())` in tests.

```rust
use cpui::{Keymap, Options, Ui};

cpui::actions! { enum Command { Save = "save" } }

fn keys() -> Keymap { Keymap::new().bind("mod-s", Command::Save) }

fn options() -> Options { Options::new("Editor").keymap(keys()) }

fn save(ui: &mut Ui<'_>, dirty: bool) -> bool {
    ui.set_action_enabled(Command::Save, dirty);
    ui.menu_bar().children(|ui| {
        ui.menu("File").children(|ui| { ui.menu_item("Save").action(Command::Save); });
    });
    ui.button("Save").action(Command::Save);
    ui.action(Command::Save)
}
```

- Modals suppress external `ui.action` keyboard bindings.
- `ui.trigger(command)` queues until next pass this frame, including for outside handlers.

## Open anchored menus

- Constrain full-width `ui.menu_bar()` inside shared toolbars.
- Declare `ui.dropdown_menu(&more)` alongside its trigger each pass. Use `.anchor(&row)` on a dropdown or popover to position it against another widget while the trigger keeps activation and focus.
- Dropdowns open on press. Release over an item to choose, over the trigger to stay open.
- From focused dropdowns use Enter, Down, Enter. Opening needn't highlight anything. Escape closes.

```rust
use cpui::{Align, IconName, Ui};

fn tools(ui: &mut Ui<'_>, target: (u64, u64), pinned: &mut bool) -> Option<(u64, u64)> {
    ui.key(("tools", target), |ui| {
        let more = ui.button("More").icon(IconName::More).ghost().response();
        ui.dropdown_menu(&more).align(Align::End).children(|ui| {
            if ui.menu_item("Pin").checked(*pinned).keep_open(false).clicked() {
                *pinned = !*pinned;
            }
            ui.menu_separator();
            ui.menu_item("Remove").icon(IconName::Trash).danger().clicked().then_some(target)
        }).flatten()
    })
}
```

- Pass the owner and record IDs as `target`. Menu item `.danger()` only changes color. Send the returned IDs and row name to a [confirmation outside the menu](popups.md) before removing anything.
- Items with `.checked(...)` stay open by default, even when unchecked. Use `.keep_open(false)` to close on selection or `.keep_open(true)` to keep an ordinary item open.
- Group items with `ui.menu_label("View")` or `ui.submenu("Move").children(...)`. Use `.icon_size(16).icon_gap(6)` to match nearby buttons.
- For arbitrary controls use `ui.popover(&r).w(240).children(...)` and `ui.close_popover()` inside. Dropdown and popover bodies can run during fade-out. Act on clicks or the returned `Option<R>`.
- For small windows, `Options::new("Tools").popups_outside(true)` lets menus and popovers extend past the window on macOS, Windows and X11. Dialogs stay inside.

## Preserve context and text editing

- Attach `ui.context_menu(&row)` to a keyed row. A secondary press on a child can open it. Use the row's ID even if another row is selected.
- A nested text input or selectable text keeps its own edit menu. Attaching the context menu directly to the text replaces Copy and other built-in commands.
- Escape or an outside press, including a right-click, closes a menu or popover. Using a text field's edit menu inside a popover leaves the popover open.
