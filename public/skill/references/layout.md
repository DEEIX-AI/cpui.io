# Fit a CPUI window in logical pixels

## Choose a breakpoint

- `ui.window_size()` returns window `(width, height)` as `(f32, f32)`.
- `ui.available_width()` measures pane content, initially window width in local units.
- Changing `ui.available_width()` rebuilds within the frame. Size the parent independently.
- Budget siblings, padding, gaps and gutters for `Options::min_size`.

```rust
use cpui::{Style, Ui};

fn filters(ui: &mut Ui<'_>, query: &mut String, pinned: &mut bool) {
    ui.column().w_fill().px(16).py(8).children(|ui| {
        let line = if ui.available_width() >= 340.0 { Style::row() } else { Style::column() };
        ui.container(line.w_fill().gap(8)).children(|ui| {
            ui.text_input(query).aria_label("Search").placeholder("Search").clearable();
            ui.checkbox(pinned, "Pinned only");
        });
    });
}
```

## Fix missing width or height

- Size the first fit-sized ancestor via `.w_fill()`, `.h_fill()`, `.fill()` or `.size(200, 40)`.
- Plain `ui.row()` and `ui.column()` default to zero gap and padding.
- Container width includes padding. Borders draw inside, margins outside.
- `.w(Sizing::Percent(0.5))` halves parent content width. Two halves plus gaps can overflow.
- Row `.w_fill()` and `.w(Sizing::Grow(2.0))` split remaining width 1:2 within limits.
- Container minimums override conflicting maximums.
- `text_input`, `number_input`, `slider` and `progress` fill width by default. Buttons fit.
- `ui.text(s).line_clamp(1)` needs the longest word. `.truncate()` shrinks to an ellipsis.
- Fix `ui.text` width for grapheme breaks.
- Raise `.layout_priority(1.0)` to shrink other fitting children first.
- Pair `ui.checkbox(on, "").aria_label(name)` with `ui.text(name).truncate()` for long labels.

## Leave space for scrolling

- Bound `ui.scroll()` along scrolling to avoid collapse to padding.
- Use `ui.scroll().w_fill().max_h(240)` for short panels or `.fill()` for remaining space.
- `ui.scroll().flex_row()` scrolls horizontally. Bound both axes for `.both_axes()`.
- `.scrollbar_gutter()` reserves 14 px per bar instead of overlaying content.
- `.scrollbar(Scrollbar::Auto)` shows on overflow. `Scrollbar::Never` removes bar and gutter.

## Align, wrap and layer controls

- Use `.p(12)`, `.px(16).py(8)` or `.pt(4).pr(8).pb(4).pl(8)` for padding, `m` for margins.
- `.gap(8)` spaces siblings. `.gap_x(8).gap_y(4)` splits axes.
- Along flow use `.justify_between()`, `.justify_end()` or `ui.spacer()`.
- `ui.row().items_center()` aligns vertically in the middle by default. `.center()` aligns both axes.
- Across flow use `.items_start()`, `.items_end()`, `.items_stretch()` or child `.self_end()`.
- Align mixed fonts with `.items_baseline()`.
- Separate groups with `ui.separator()`, `ui.vertical_separator()` or `ui.labeled_separator("Earlier")`.
- `ui.flow().w_fill()` wraps rows. `ui.line_break()` forces breaks.
- `ui.grid(160)` fits equal columns by minimum width. `ui.grid_cols(3)` fixes count.
- Span grid columns with `.col_span(2)`, weight with `.col_weights(&[1.0, 2.0, 1.0])`.
- Bound grid height for `.row_weights(&[1.0, 2.0])`.
- `ui.stack()` paints last child on top. Use [sheets](popups.md) for modals.
- `.absolute().top(8).right(8)` takes no space. `.offset(x, y)` retains its slot.
- Give an `.overflow_hidden()` container a size along the flow.

## Switch themes and check contrast

- Desktop defaults to `Appearance::System`. Check `ui.theme().is_dark()` before toggling.
- Use `ui.set_appearance(Appearance::Dark)`, `Appearance::Light` or `Appearance::System`.
- `ui.set_theme(theme)` replaces both palettes. `ui.set_themes(light, dark)` preserves both.
- Adjust `Theme::light()` and `Theme::dark()` with `.with_accent(color)` or `.compact()`.
- Scope changes via `ui.with_theme(theme, |ui| { ... })`.
- Pair page `t.background` with `t.foreground` from `let t = ui.theme()`.
- Use `.bg_muted()` or `.bg(t.muted)` behind `t.muted_foreground` secondary text.
- Pair `t.accent`, `t.success`, `t.danger` and `t.warning` fills with matching `_foreground` variants.
- Test small `t.success.mix(t.foreground, 0.4)` text in both themes.
- `ui.card()` builds a padded full-width column with border and shadow.
- Try `.bg_surface().bordered().rounded_md()`. Light theme surface and background are white.
- `.border(1, t.border).rounded(8)` frames all sides. Use `.border_b(1, t.border)` for just the bottom edge.
- Apply `.hover(|s| s.bg(t.muted))`, `.active(...)` or `.focus_within(...)` after base styles.
- Default control heights at scale 1 are 24/32/40.
- Pass unscaled widget font sizes and line heights. `ui.theme()` includes text scaling.
- Test `ui.set_text_scale(TextScale::Fixed(1.5))` against unchanged padding and fixed boxes.
