# Build and validate forms

## Choose a value

```rust
use cpui::{Date, Ui};

fn choices(ui: &mut Ui<'_>, enabled: &mut bool, mode: &mut u8, day: &mut Option<Date>) {
    let options = [(0, "List"), (1, "Grid")];
    ui.checkbox(enabled, "Show details").label_left().w_fill();
    ui.select(mode, &options).aria_label("View");
    ui.row().w_fill().gap(8).children(|ui| {
        ui.date_picker(day).placeholder("No date").today_button().w_fill()
            .aria_label("Due date");
        if ui.button("Clear").ghost().clicked() { *day = None; }
    });
}
```

- Name pickers via `.aria_label("View")` or `ui.field("View")`. Separate text leaves them unnamed.
- `ui.select` fits the widest option. Use `.disabled_options(&[1])` to disable by value.
- For optional choices bind `Option<V>`, wrap option values in `Some` and use `.placeholder("None").clearable()`. Clearing resets to `V::default()` for a plain `V`, which may select a real option.
- `ui.combobox(mode, &options)` filters the list. For a `String`, `.free_text()` also accepts custom values. Enter chooses a highlighted option first.
- `ui.multi_combobox(&mut choices, &options).clearable()` keeps disabled entries in the bound `Vec<V>` when cleared.
- On all three pickers, `.groups(&groups)` takes pairs of first option value and heading in option order.
- `ui.switch(on, "Show")`, `ui.toggle(on, "Show")` and `ui.checkbox(on, "Show")` take `&mut bool`.
- Use `ui.checkbox(on, "All").indeterminate(partial)` for mixed state.
- `ui.radio(mode, 0, "List")` selects one value. For a star rating use `ui.rating(stars).clearable()` with `&mut u8` and zero for unrated.
- `ui.segmented(mode).children(|g| { g.item(0, "List"); g.item(1, "Grid"); })` binds one choice.
- `ui.radio_group(mode).horizontal().children(|g| { g.item(0, "List"); })` lays out radios.

## Enter dates and times

- `Date::new(year, month, day)` takes `i32, u8, u8` and returns `Option<Date>`.
- `Date::today()` returns local `Date` with `date.year()`, `date.month()` and `date.day()`.
- `date.weekday()` gives `u8` from Monday 0 to Sunday 6.
- `date.add_days(delta)` takes `i64`. `date.days_until(other)` returns `i64`.
- Parse display values with `"2026-03-09".parse::<Date>()` or `"09:30".parse::<Time>()`. Handle invalid dates and times as errors.
- `ui.calendar(day)` and `ui.date_picker(day)` support `.min(first).max(last)` on `&mut Option<Date>`.
- `ui.date_range_picker(&mut span)` and `ui.calendar_range(&mut span)` bind `Option<(Date, Date)>`.
- `ui.time_input(&mut at).step(15).no_steppers()` uses minutes and `Option<Time>`.
- `Time::new(9, 30)` returns `Option<Time>`. Read `time.hour()` and `time.minute()`.
- Partial `time_input` segments bind `None` and expire after an absent frame.
- Keep partial times across pages in a `text_input` draft and parse on Save.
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
- `.max_length(80).counter()` shows the character budget. A paste can insert only the part that fits. For tokens, [reject multiline pastes](editing.md) and validate the full draft on Save.
- Size a `text_input` with `.small()` or `.w(180)`.
- The `.password().revealable()` eye skips Tab.
- For keyboard access pair a Show button with `ui.text_input(draft).when(!show, |i| i.password())`.
- `ui.textarea(body)` defaults to three rows. Grow with `.multiline(1).max_rows(5)`.
- Explicit `textarea` height overrides row counts. Use `.mono().no_wrap().h_fill()` for code or `.break_anywhere()` to wrap long hashes.
- Intercept [Enter and Escape](editing.md) before building `textarea`.
- `ui.text_selection(&r).map(|s| s.range())` gives a UTF-8 byte range.
- `ui.select_text(&r, 0..text.len())` selects without focusing.
- `ui.replace_text(&r, range, "new")` adds undo without focus. Direct changes break local undo.

## Save numbers accurately

- `ui.number_input(rate, 0.0..=10.0).step(0.25).decimals(2).suffix("%")` displays the unit separately from the bound `f64`.
- Fixed/fit `number_input` widths exclude steppers and gaps. Fill includes them.
- Enabled steppers add Tab stops. `number_input` with `.no_steppers()` retains Up/Down.
- `number_input` clamps valid edits immediately and rounds fractions for integers.
- `number_input(...).step(0.5)` sets arrow/button increments without snapping typed values.
- Focused `number_input` can retain typed text after clamping or immediate rounding.
- `number_input(...).decimals(2)` displays in-range `2.349` as `2.35` on blur while storing `2.349`.
- If the value must land on a step, round it on Save. In 0.5, the input displays changes to the bound value even while focused.
- Incomplete numbers can retain prior values. Validate `text_input` drafts for strict precision.
- `ui.slider(value, 0..=10).step(1).marks(&[0, 5, 10]).value_tooltip()` snaps by step. Marks are visual guides.
- `ui.range_slider(low, high, 0..=10)` uses matching bound types.
