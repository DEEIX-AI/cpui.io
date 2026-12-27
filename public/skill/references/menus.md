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
- Declare `ui.dropdown_menu(&more)` alongside its trigger each pass.
- Dropdowns open on press. Release over an item to choose, over the trigger to stay open.
- From focused dropdowns use Enter, Down, Enter. Opening needn't highlight anything. Escape closes.

```rust
use cpui::{Align, IconName, Ui};

fn tools(ui: &mut Ui<'_>, pinned: &mut bool) -> bool {
    let more = ui.button("More").icon(IconName::More).ghost().response();
    ui.dropdown_menu(&more).align(Align::End).children(|ui| {
        if ui.menu_item("Pin").checked(*pinned).clicked() { *pinned = !*pinned; }
        ui.menu_separator();
        ui.menu_item("Remove").icon(IconName::Trash).danger().clicked()
    }).unwrap_or(false)
}
```

- Even `.checked(false)` keeps the menu open after a click on that item.
- Group menu items with `ui.menu_label("View")` or `ui.submenu("Move").children(...)`.
- Capture context targets on secondary press when `ui.context_menu(&r).children(...)` opens.
- For arbitrary controls use `ui.popover(&r).w(240).children(...)` and `ui.close_popover()` inside.
- Anchored menu and popover `.children(...)` return `Option<R>`.
