# Scroll lists and keep focus

## Choose which rows to build

- Use keyed `ui.scroll().fill()` rows for all Tab stops. CPUI builds every row.
- Format virtual rows inside `ui.list(n).show(|ui, i| { ... })`.
- Nest `ui.column().w_fill()` to stack children in horizontal list rows.
- `ui.list(n).row_height(40)` fixes height and defaults text to truncation.
- Fixed list overscan adds one trailing row when available. No `.overscan()` setter exists.
- Use `.estimated_row_height(40)` for wrapping, variable rows or inline editors. Lists fill width.
- Put `.row_key(|i| items[i].id)` last. Immediate ID reads let `show` mutate the slice.
- List IDs default to positions. Keep explicit IDs unique across deletions.
- Scrolled `.row_key` lists track the top record through changes above.

## Follow additions or jump to the end

```rust
use cpui::Ui;

fn feed(ui: &mut Ui<'_>, lines: &[(u64, String)], jump: bool) -> f32 {
    let list = ui.list(lines.len()).h_fill().estimated_row_height(36)
        .stick_to_end().scrollbar_gutter().row_key(|i| lines[i].0).show(|ui, i| {
            ui.text(&lines[i].1).w_fill();
        });
    let away = !ui.is_scrolled_to_end(&list);
    let clicked = ui.button("Latest").disabled(!away).clicked();
    if jump || clicked { ui.scroll_to_end(&list); }
    ui.scroll_offset(&list)
}
```

- `.stick_to_end()` starts at the end and follows additions until scrolled away.
- `ui.is_scrolled_to_end(&list)` defaults true before layout or when all fits, false even 1 px back.
- `ui.scroll_to_end(&list)` once resumes following and reveals the bottom including new or tall rows.
- `ui.scroll_to_row(&list, i)` reveals the top of an oversized row.

## Read the viewport and restore a position

- Get a scroll `Response` via `let (_, area) = ui.scroll().fill().children_with_response(...)`.
- `ui.scroll_offset(&area)` reads logical pixels from start at last layout, initially zero.
- `ui.set_scroll_offset(&area, y)` requests a move.
- `ui.scroll_metrics(&area)` returns `Option<ScrollMetrics>` with `offset`, `extent`, `viewport`, `max_offset()`.
- Two-axis areas expose `scroll_offset_x(&area)`, `set_scroll_offset_x(&area, x)` and `scroll_metrics_x(&area)`.
- `ui.scroll_viewport(&area)` returns clipped `Option<Rect>` in window units after layout, ignoring overlaps.
- Offsets read before list planning can miss `scroll_to_row`.
- After jumps read `ui.scroll_offset(&list)` inside the row callback via the prior response.
- Check each image and caption separately via `rect.intersect(viewport)`.
- Save `let (i, dy) = ui.top_row(&list)` since measured row heights change.
- Restore with `ui.set_top_row(&list, i, dy)`.
- `ui.scroll_into_view(&child)` reveals a built widget without changing focus.

## Focus a new virtual row

- Until the field builds, keep its ID and request `ui.scroll_to_row` by current index.

```rust
use cpui::Ui;

fn edit(ui: &mut Ui<'_>, items: &mut [(u64, String)], focus: &mut Option<u64>) {
    let list = ui.list(items.len()).h_fill().row_height(44).scrollbar_gutter()
        .row_key(|i| items[i].0).show(|ui, i| {
            let (id, text) = &mut items[i];
            let field = ui.text_input(text).aria_label(format_args!("Line {id}")).response();
            if *focus == Some(*id) {
                ui.focus(&field);
                *focus = None;
            }
        });
    if let Some(id) = *focus {
        if let Some(i) = items.iter().position(|x| x.0 == id) {
            ui.scroll_to_row(&list, i);
        } else {
            *focus = None;
        }
    }
}
```
