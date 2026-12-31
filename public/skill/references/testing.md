# Test headlessly with cpui-test

## Set up a window

- Import the app from its library or use a `#[cfg(test)]` module.
- `Harness::new(app)` draws immediately at 800 × 600, scale 1, light theme, motion off.
- Set size and theme with `Harness::with(Setup::new().size(360, 240).theme(Theme::dark()), app)`.
- Desktop `Options` do not apply to `Harness`. Input actions and `h.resize(w, height)` draw frames.
- Call `h.frame()` after editing `h.app` or `h.ctx`. See [host tests](state.md) for workers and windows.

## Check each idle view

- Copy `audit` into tests. Call `audit(&mut h)` on a fresh motion-off harness per size, theme and view.
- Call it again after steps that reveal controls, such as selecting a row that fills an inspector.
- `audit` moves focus and scrolls. Use a stable view without intentional continuous animation.
- `audit` checks immediate repaints for ten seconds of simulated time, allowing scheduled wakes.
- `audit` walks Tab until a focus ID repeats, at most 200 stops, and checks built controls for missing accessible names.
- `audit` retries unseen controls through assistive focus before reporting window clipping.
- `audit` cannot prove inner clip bounds, overlap, or reachability of unbuilt or unfocusable controls.
- Compare focused rectangles with `ui.scroll_viewport(&area)` in the app and inspect PNGs for overlap.

```rust
fn audit(h: &mut cpui_test::Harness<impl cpui::App>) {
    use cpui::accesskit::{Action, ActionRequest, Node, Role::*, TreeId};
    use std::{collections::HashSet, time::Duration};
    let mut errors = Vec::new();
    h.leave();
    let tree = h.ctx.accessibility();
    let scale = tree.nodes.iter().find_map(|(_, n)| n.transform()).unwrap().as_coeffs()[0];
    let (w, height) = (h.snapshot().width as f64 / scale, h.snapshot().height as f64 / scale);
    if (0..600).all(|_| h.advance(Duration::from_millis(17)).repaint) {
        errors.push(format!("idle repaint Window <root> [0, 0, {w}, {height}]"));
    }
    let clipped = |r: cpui::accesskit::Rect| {
        r.x0 < -0.5 || r.y0 < -0.5 || r.x1 > w + 0.5 || r.y1 > height + 0.5
            || r.x1 <= r.x0 || r.y1 <= r.y0
    };
    let describe = |n: &Node| {
        format!("{:?} {:?} {:?}", n.role(), n.label().unwrap_or(""), n.bounds().unwrap())
    };
    let mut stops = HashSet::new();
    let mut missed = HashSet::new();
    let mut unnamed = HashSet::new();
    let mut outside = HashSet::new();
    let mut checked = HashSet::new();
    h.ctx.inspect_focus(true);
    for _ in 0..200 {
        let tree = h.ctx.accessibility();
        for (id, n) in tree.nodes {
            let Some(r) = n.bounds() else { continue };
            let control = matches!(n.role(), Button | CheckBox | RadioButton | Switch | Link
                | TextInput | MultilineTextInput | PasswordInput | SpinButton | Slider | ComboBox
                | MenuItem | MenuItemCheckBox | Tab | TreeItem | ListBoxOption | ColumnHeader);
            if control && n.label().is_none_or(|s| s.trim().is_empty()) && unnamed.insert(id) {
                errors.push(format!("unnamed {}", describe(&n)));
            }
            if !clipped(r) {
                checked.insert(id);
            } else if id == tree.focus && missed.insert(id) {
                errors.push(format!("clipped focus {}", describe(&n)));
                checked.insert(id);
            } else if control {
                outside.insert(id);
            }
        }
        h.key(cpui::Key::Tab);
        if !stops.insert(h.ctx.focus_history().last().map(|f| f.id)) { break; }
    }
    h.ctx.inspect_focus(false);
    h.frame();
    for &id in outside.difference(&checked) {
        let request = ActionRequest {
            action: Action::Focus, target_node: id, target_tree: TreeId::ROOT, data: None,
        };
        if !h.ctx.accessibility_action(request) { continue; }
        h.frame();
        if let Some(e) = h.focused().filter(|e| e.id == id && clipped(e.node.bounds().unwrap())) {
            errors.push(format!("still clipped {}", describe(&e.node)));
        }
    }
    assert!(errors.is_empty(), "{}", errors.join("\n"));
}
```

## Find a control

- `h.get(role, name)` requires one exact match. `h.find(role, name)` permits none. Both reject duplicates.
- `h.all(role)` gives all matches. `h.only(role)` requires one. Requery owned snapshots after input.
- Debug roles via `e.node.role()` or print `h.ctx.accessibility().nodes` with `{:#?}`.
- `e.name()` uses the label, falling back to value only for `Label`. A placeholder is separate.
- `h.get(Role::ComboBox, "View").node.value()` gives selected text such as `Some("Grid")`.
- `e.id` identifies the node. `e.rect()` gives logical `x, y, w, h` even for clipped nodes.
- Modals hide background nodes. Scroll to build unseen rows before querying `h.all(role)`.
- Check `e.node.is_selected()`, `is_expanded()`, `is_disabled()`, `description()`, `invalid()` or `toggled()`.
- `e.node.sort_direction()` gives the order of a sortable column header.
- Node enums `Toggled`, `Invalid` and `SortDirection` live in `cpui::accesskit`.
- Compare `e.node.value()` (displayed number) with `e.node.numeric_value()` (bound number).

## Match widgets to cpui_test::Role

- Text and badges give `Label`, titles and headings `Heading`.
- Buttons including link style and toggles give `Button`.
- Checkbox, switch and radio give `CheckBox`, `Switch` and `RadioButton`. Segmented options give `RadioButton`.
- Text input, textarea and password give `TextInput`, `MultilineTextInput` and `PasswordInput`.
- Number, slider and progress give `SpinButton`, `Slider` and `ProgressIndicator` (fraction).
- `time_input` gives a `Group` of `SpinButton` segments (English `Hour`, `Minute`, optionally `AM/PM`).
- Select, combo and date picker give `ComboBox`. Options give `ListBoxOption`, days `Button` named YYYY-MM-DD.
- A `Table` contains unnamed `Row` nodes and `Label` text cells.
- Bound sortable headers give `ColumnHeader`, others `Label`. Dividers give `Splitter`.
- Tab and tree item give `Tab` and `TreeItem`.
- Sidebar items give `Link` with badge in description. Breadcrumbs give `Link`, current crumb `Label`.
- Menu bar gives `MenuBar`, top menus and items `MenuItem`, checkable items `MenuItemCheckBox`.
- Dialog and `alert_dialog` give `Dialog`.
- Toast gives `Status`, tooltip `Tooltip` containing `Label`, named canvas `Image` by default.

## Reproduce input

- `h.click(role, name)` and `h.double_click(role, name)` aim centrally.
- So do `h.secondary_click(role, name)` and `h.hover(role, name)`.
- Use `e.center()` on a unique cell for `h.click_at(at)` or `h.secondary_click_at(at)`.
- Drag with `h.drag_at(from, to)` or stage `h.press_at(from)`, `h.move_to(to)`, `h.release_at(to)`.
- `h.scroll_at(at, 0.0, 120.0)` scrolls down. Negative dy goes up and positive dx goes right.
- Give an opened menu `h.frame()` before targeting items or pressing Down.
- `h.hold_command(true)` and `h.hold_shift(true)` modify clicks. Reset with `false`.
- Check focus via `h.focused().unwrap().name()`. Reverse Tab with `h.shortcut(Shortcut::new(Key::Tab).shift())`.
- Send Alt+Down with `h.shortcut(Shortcut::new(Key::Down).alt())`.
- Replace text via `h.shortcut(Shortcut::command('a'))` then `h.type_text("new")`.
- Test simultaneous typing and Enter with `h.ctx.input.text.push_str("day")` just before `h.key(Key::Enter)`.
- For a keyed clipboard write, capture `let id = h.output().copy_id.unwrap();` on the requesting frame. Set `h.ctx.input.copy_result = Some((id, cpui::CopyOutcome::Failed));` then call `h.frame()`. Verify the UI preserves the source and reports no success.

## Inspect pixels and themes

- Call `write_png(&h, "preview.png").unwrap()` after interaction. Keep the explicit `Vec<u8>` type.
- `h.snapshot()` borrows physical pixels in row-major order with RGB in the low 24 bits.
- Save `h.snapshot().pixels.to_vec()` before more input. Compare antialiased text regions against background.
- For partial redraws, compare the updated pixels against a fresh harness drawing the same final state. Include the old location of moved content. `h.output().damaged_rects()` gives possible changes in physical pixels for the last frame only.

```rust
fn write_png(h: &cpui_test::Harness<impl cpui::App>, path: &str) -> std::io::Result<()> {
    use cpui::{Bitmap, ClipboardImage};
    let image = h.snapshot();
    let rgba: Vec<u8> = image.pixels.iter().flat_map(|p| (p << 8 | 255).to_be_bytes()).collect();
    let bitmap = Bitmap::from_rgba(image.width, image.height, rgba).unwrap();
    std::fs::write(path, ClipboardImage::from_bitmap(&bitmap).unwrap().png())
}
```

- Use `h.assert_snapshot("name")` for baselines. Record deliberately with `CPUI_UPDATE_SNAPSHOTS=1`.
- `Setup::theme` fills both slots. Install both palettes before testing `ui.set_appearance`.
- `h.ctx.set_system_dark(dark)` affects palette only in `Appearance::System`.
- After switching call `h.settle()` and check `h.ctx.appearance()` and `h.ctx.theme().is_dark()`.

```rust
use cpui::{App, Theme};
use cpui_test::Harness;

fn appearance(h: &mut Harness<impl App>, dark: bool) {
    let still = |t: Theme| Theme { motion: 0.0, ..t };
    h.ctx.set_themes(still(Theme::light()), still(Theme::dark()));
    h.ctx.set_system_dark(dark);
    h.settle();
}
```

## Advance time

- `h.now()` gives an `Instant`. `h.output().wake` is an `Option<Instant>`.
- `h.advance(duration)` follows scheduled frames then draws at destination for tooltip delay or click spacing.
- `h.settle()` drains immediate repaints and panics on sustained repaint. In 0.5 it returns while a spinner is running. Spinners schedule `FrameOutput::wake` instead of continuous `repaint`. Enable `Setup::new().motion(true)` and use `h.advance(duration)` to exercise the timer.
- Before aiming at a new toast call `h.settle()` then `h.frame()` since `Status` can still have zero height.
- Move focus away and use `h.leave()` to move the pointer off the toast before testing expiry.
- Without caret or timer check `!h.output().repaint` and `h.output().wake.is_none()` at idle.
