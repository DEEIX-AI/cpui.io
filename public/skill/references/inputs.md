# Build and validate forms

## Choose a value

```rust
use cpui::{Date, Ui};

fn choices(ui: &mut Ui<'_>, enabled: &mut bool, mode: &mut u8, day: &mut Option<Date>) {
    let options = [(0, "List"), (1, "Grid")];
    ui.checkbox(enabled, "Show details");
    ui.select(mode, &options).aria_label("View");
    ui.row().w_fill().gap(8).children(|ui| {
        ui.date_picker(day).placeholder("No date").w_fill()
            .aria_label("Due date");
        if ui.button("Clear").ghost().clicked() { *day = None; }
    });
}
```

- Name pickers via `.aria_label("View")` or `ui.field("View")`. Separate text leaves them unnamed.
- `ui.select` fits the widest option plus padding and chevron.
- `ui.date_picker` budgets template and placeholder. Override widths with `.w(160)` or `.w_fill()`.
- `ui.select(mode, &options).disabled_options(&[1])` disables option values.
- `ui.combobox(mode, &options)` filters options and binds one of them.
- `ui.multi_combobox(&mut choices, &options)` binds a `Vec<V>`.
- `ui.switch(on, "Show")`, `ui.toggle(on, "Show")` and `ui.checkbox(on, "Show")` take `&mut bool`.
- Use `ui.checkbox(on, "All").indeterminate(partial)` for mixed state.
- `ui.radio(mode, 0, "List")` selects one value.
- `ui.segmented(mode).children(|g| { g.item(0, "List"); g.item(1, "Grid"); })` binds one choice.
- `ui.radio_group(mode).horizontal().children(|g| { g.item(0, "List"); })` lays out radios.

## Enter dates and times

- `Date::new(year, month, day)` takes `i32, u8, u8` and returns `Option<Date>`.
- `Date::today()` returns local `Date` with `date.year()`, `date.month()` and `date.day()`.
- `date.weekday()` gives `u8` from Monday 0 to Sunday 6.
- `date.add_days(delta)` takes `i64`. `date.days_until(other)` returns `i64`.
- `Date` displays `2026-03-09` and `Time` displays `09:30`.
- `ui.calendar(day)` and `ui.date_picker(day)` support `.min(first).max(last)` on `&mut Option<Date>`.
- `ui.date_range_picker(&mut span)` and `ui.calendar_range(&mut span)` bind `Option<(Date, Date)>`.
- `ui.time_input(&mut at).step(15).no_steppers()` uses minutes and `Option<Time>`.
- `Time::new(9, 30)` returns `Option<Time>`. Read `time.hour()` and `time.minute()`.
- Partial `time_input` segments bind `None` and expire after an absent frame.
- Keep partial times across pages in `text_input`. Split `HH:MM` at the colon and pass both numbers to `Time::new`.
- `ui.color_picker(&mut color).alpha()` edits `Color` including opacity.

## Validate on Save and Enter

- `ui.field("Name")` places a clickable label above the control, `ui.form()` to its left.
- `.required()` marks a field. Validate button clicks and `input.submitted()`.
- `ui.field(...).error(msg)` shows an error below and exposes invalid state.
- Reserve field error space or validate on submission to prevent blur moving buttons mid-click.

```rust
use cpui::Ui;

fn commit(ui: &mut Ui<'_>, draft: &mut String, tried: &mut bool) -> Option<String> {
    let error = (*tried && draft.trim().is_empty()).then_some("Enter a name.");
    let input = ui.form().children(|ui| {
        ui.field("Name").required().when_some(error, |f, msg| f.error(msg))
            .children(|ui| ui.text_input(draft).response())
    });
    let save = ui.button("Save").primary().clicked();
    if !save && !input.submitted() { return None; }
    *tried = draft.trim().is_empty();
    if *tried {
        ui.focus(&input);
        return None;
    }
    Some(draft.trim().to_owned())
}
```

## Move keyboard focus

- `r.focused()` includes composite parts. `r.lost_focus()` requires a present widget on transition.
- Cancel disappearing editors or retain drafts by record ID and refocus on return.
- `ui.text_input(draft).autofocus()` requests focus on first display.
- `ui.focus(&r)` accepts current or previous responses. `ui.clear_focus()` blurs.
- Tab visits reachable stops in declaration order. Save focused ID and column before moving rows.
- `.tab_stop(false)` skips Tab but keeps mouse focus on press. Provide keyboard access.

## Keep focus when a widget disappears

- CPUI moves focus nowhere when the focused widget disappears, for example a deleted row. Focus a neighbor yourself.
- Remember the neighbor's ID and call `ui.focus` where that row is built. With no row left focus a control that stays.

```rust
use cpui::{Response, Ui};

fn removable(ui: &mut Ui<'_>, rows: &mut Vec<(u64, String)>, focus: &mut Option<u64>,
             fallback: &Response) {
    let mut gone = None;
    for (i, (id, name)) in rows.iter().enumerate() {
        ui.key(*id, |ui| {
            let r = ui.button(format_args!("Remove {name}")).response();
            if *focus == Some(*id) { ui.focus(&r); *focus = None; }
            if r.clicked() { gone = Some(i); }
        });
    }
    if let Some(i) = gone {
        rows.remove(i);
        match rows.get(i).or(rows.last()) {
            Some(next) => *focus = Some(next.0),
            None => ui.focus(fallback),
        }
    }
}
```

- A button disabled by its own click, such as Undo, keeps a dead focus.
- Move it with `if !can_undo && undo.lost_focus() { ui.focus(&search); }` after the button.
- In virtual lists the neighbor may not be built yet. See [focus a new virtual row](collections.md).

## Edit text

- `ui.text_input(query).icon(IconName::Search).clearable().aria_label("Search")` binds a `String`.
- `text_input` accepts `.max_length(80)` and `.read_only()`.
- Size a `text_input` with `.small()` or `.w(180)`.
- The `.password().revealable()` eye skips Tab.
- For keyboard access pair a Show button with `ui.text_input(draft).when(!show, |i| i.password())`.
- `ui.textarea(body)` defaults to three rows. Grow with `.multiline(1).max_rows(5)`.
- Explicit `textarea` height overrides row counts. Try `.mono().no_wrap().h_fill()` for code.
- Intercept [Enter and Escape](editing.md) before building `textarea`.
- `ui.text_selection(&r).map(|s| s.range())` gives a UTF-8 byte range.
- `ui.select_text(&r, 0..text.len())` selects without focusing.
- `ui.replace_text(&r, range, "new")` adds undo without focus. Direct changes break local undo.

## Save numbers accurately

- `ui.number_input(rate, 0.0..=10.0).step(0.25).decimals(2).w(112)` takes `&mut f64`.
- Fixed/fit `number_input` widths exclude steppers and gaps. Fill includes them.
- Enabled steppers add Tab stops. `number_input` with `.no_steppers()` retains Up/Down.
- `number_input` clamps valid edits immediately and rounds fractions for integers.
- `number_input(...).step(0.5)` sets arrow/button increments without snapping typed values.
- Focused `number_input` can retain typed text after clamping or immediate rounding.
- `number_input(...).decimals(2)` displays in-range `2.349` as `2.35` on blur while storing `2.349`.
- On Save or shortcut round updated numbers to step and display sufficient decimals.
- After rounding `number_input` use `if r.focused() { ui.clear_focus(); }` to display saved values.
- Incomplete numbers can retain prior values. Validate `text_input` drafts for strict precision.
- `ui.slider(value, 0..=10).step(1)` snaps by step.
- `ui.range_slider(low, high, 0..=10)` uses matching bound types.
