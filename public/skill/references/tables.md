# Build a sortable table

## Keep headers alive and rows in sync

- `TableColumn::new(title)` borrows `&str`. Keep generated strings alive through `show`.
- Cache table headings until the schema changes. Generate names before mapping columns.
- Emit exactly one `row.text` or `row.cell` per column inside `show`, which builds visible rows plus overscan.

```rust
use cpui::{TableColumn, Ui};

fn preview(ui: &mut Ui<'_>, names: &[String], rows: &[Vec<String>],
           active: &mut Option<usize>, replaced: bool) {
    if replaced { *active = None; }
    let cols: Vec<_> = names.iter().map(|s| TableColumn::new(s).resizable()).collect();
    let table = ui.table(&cols, rows.len()).selected(active).h_fill().scrollbar_gutter()
        .striped().empty("No matching rows")
        .show(|row, i| {
            for j in 0..cols.len() {
                let value = rows[i].get(j).map_or("", String::as_str);
                row.text(value).tooltip(value);
            }
        });
    if replaced { ui.set_top_row(&table.response(), 0, 0); }
}
```

- Pass `replaced` once on source or filter change to clear `active` and reset the table viewport.
- Resetting `ui.set_top_row` alone preserves selection. Even unbound tables remember in-range indices.
- Scope independent tables with `ui.key(source_id, ...)`. Only `ui.list` has `.row_key(...)`.
- Jump with `ui.scroll_to_row(&table.response(), i)`.

## Fit columns and rows

- Tables fill width and scroll wide headers with the body.
- Budget 40 px per growing table column, 12 between columns and at each end, plus frame and gutter.
- `row.text(value)` truncates. Offer `.tooltip(value)` or a `.resizable()` column.
- `row.tooltip(text)` covers the whole row. Table `.column_widths(&mut widths)` binds `Vec<f32>`.
- Default table rows measure 28 px at normal scale. Automatic table height caps at 240 px.
- `.row_height(32)` sets header and row height. Bound the table with `.h(200)` or `.h_fill()`.
- Without horizontal overflow allow `(n + 1) * row_height + 3` px for a table with n full rows.

## Sort while preserving selection

- Table `.selected(&mut active)` binds `Option<usize>`. Add `.selection(&mut picked)` for `BTreeSet<usize>`.
- Command-click (Ctrl outside macOS) toggles table rows. Shift extends selection.
- A secondary click makes the row active. It keeps a selection containing that row or selects it alone.
- Navigate a table with Up, Down, Home, End and page keys.
- `table.changed()` reports user selection changes. `table.activated()` gives an index on Enter or double-click.
- `.sortable()` needs `.sort(&mut sort)` with `Option<Sort>`. The app sorts the rows.
- `s.order(cmp)` applies `s.direction`, either `SortDirection::Ascending` or `SortDirection::Descending`.
- Remap both selection bindings through IDs across changes. Keep hidden picks in a separate ID set.
- Changing the active table index from app code resets the Shift anchor.

```rust
use std::collections::BTreeSet;
use cpui::{Align, Sort, TableColumn, Ui};

struct Job { id: u64, name: String, score: i32 }

#[derive(Default)]
struct Queue {
    rows: Vec<Job>,
    active: Option<usize>,
    picked: BTreeSet<usize>,
    sort: Option<Sort>,
    target: Option<u64>,
}

impl Queue {
    fn reorder(&mut self, edit: impl FnOnce(&mut Vec<Job>)) {
        let id = |i: usize| self.rows.get(i).map(|r| r.id);
        let active = self.active.and_then(id);
        let picked: BTreeSet<_> = self.picked.iter().copied().filter_map(id).collect();
        edit(&mut self.rows);
        self.target = self.target.filter(|id| self.rows.iter().any(|r| r.id == *id));
        self.rows.sort_by(|a, b| {
            let original = a.id.cmp(&b.id);
            let Some(s) = self.sort else { return original };
            let cmp = if s.column == 0 { a.name.cmp(&b.name) } else { a.score.cmp(&b.score) };
            s.order(cmp).then(original)
        });
        self.active = self.rows.iter().position(|r| Some(r.id) == active);
        self.picked = self.rows.iter().enumerate()
            .filter_map(|(i, r)| picked.contains(&r.id).then_some(i)).collect();
    }

    fn view(&mut self, ui: &mut Ui<'_>) -> Option<u64> {
        let cols = [
            TableColumn::new("Job").sortable(),
            TableColumn::new("Score").w(104).align(Align::End).sortable(),
        ];
        let mut hit = None;
        let table = ui.table(&cols, self.rows.len()).h_fill().scrollbar_gutter()
            .selected(&mut self.active).selection(&mut self.picked)
            .sort(&mut self.sort).show(|row, i| {
                let job = &self.rows[i];
                if row.response().secondary_clicked() { hit = Some(job.id); }
                row.cell(|ui| { ui.text(&job.name).font_medium().truncate(); });
                row.text(job.score).tabular_nums(true);
            });
        let mut open = table.activated().map(|i| self.rows[i].id);
        let area = table.response();
        if area.secondary_clicked() { self.target = hit; }
        ui.context_menu(&area).children(|ui| {
            if ui.menu_item("Open").disabled(self.target.is_none()).clicked() {
                open = self.target;
            }
        });
        if table.sort_changed() { self.reorder(|_| {}); }
        open
    }
}
```

## Apply edits and handle right clicks

- With increasing IDs the `Queue` example restores insertion order when sort clears.
- After `show` apply edits via `queue.reorder(|rows| rows.retain(|r| r.id != removed))`.
- Capture a row ID on `secondary_clicked()` and resolve at commit. `table.hovered()` can change mid-menu.
- Table headers cycle ascending, descending, `None`. For two directions save `old = self.sort` before `show`.
- On `table.sort_changed()` replace `None` with `old.map(|s| Sort::ascending(s.column))` before reordering.
- Start descending with `Some(Sort::descending(1))` and sort the data too.
