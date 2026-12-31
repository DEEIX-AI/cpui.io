# Click, drag and reorder

## Drop a payload on a target

- `.children_with_response(...)` returns the closure result and a clickable container `Response`.
- Inner buttons keep clicks. Provide keyboard access for clickable containers.
- Dragging cancels source clicks. Escape cancels drags.

```rust
use cpui::Ui;

fn transfer(ui: &mut Ui<'_>, id: u64) -> (bool, Option<u64>) {
    let (_, source) = ui.row().w_fill().p(12).bg_surface().bordered()
        .children_with_response(|ui| { ui.text("Drag or open"); });
    if ui.drag_source(&source, || id) {
        ui.drag_preview(|ui| { ui.text("Moving item"); });
    }
    let (_, area) = ui.column().w_fill().h(96).bordered()
        .children_with_response(|ui| { ui.text("Destination"); });
    let mut target = ui.drop_target::<u64>(&area);
    let over = target.hovered();
    let dropped = target.drop();
    if over && dropped.is_none() { ui.text("Release to move here"); }
    (source.clicked(), dropped)
}
```

- `ui.drag_source(&source, || id)` creates the payload at drag start. Match type and window.
- `ui.drop_target::<u64>(&area)` borrows `ui`. Read `hovered()` or `payload()` before `drop()`.
- `target.pointer_relative()` gives 0 to 1 per axis.
- First successful `target.drop()` clears hover. Apply once after traversal.
- For drop tint, cache hover per target and call `ui.request_repaint()` only on changes.
- `ui.is_dragging()` checks drag state. `ui.drag_payload::<u64>()` borrows the value.
- For an OS drag use `ui.drag_out(&r, || DragOut::text("Report"))`.
- In 0.5, `DragOut::files_later(count, prepare)` runs `prepare` on a worker only if a receiver requests the files. Capture owned data on the window thread and move it into the `Send + 'static` closure. Report progress through a channel and a `Waker`.

## Reorder a slice

- `ui.reorderable(items, |v| v.id).w_fill().gap(4).show(|ui, item, r| { ... })` builds every item.
- Reorderable `show` takes `FnMut(&mut Ui<'_>, &mut T, &Response)` returning no callback value.
- Drag outside row controls or use Alt+Up/Down on focused rows, Alt+Left/Right with `.row()`.
- Reorderable `show` returns `Option<(usize, usize)>`. On `Some((from, to))` the slice has moved in place.
- Keyboard reorder leaves scroll unchanged. Call `ui.scroll_into_view(r)` for `items[to].id` in `show` next pass.
- Repeat `scroll_into_view` while sliding or use `ui.with_theme` to disable `MotionEffect::Reorder`.
- Compare saved rows in order, excluding UI-only IDs.
