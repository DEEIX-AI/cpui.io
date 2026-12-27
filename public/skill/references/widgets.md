# Style controls and text

## Build buttons

- `ui.button("Save").primary().icon(IconName::Save).loading(busy).clicked()` tests activation.
- `.loading(true)` disables the button and shows a spinner.
- Button styles include `.outline()`, `.ghost()`, `.link()`, `.danger()`, `.small()`, `.large()` and `.icon_end(icon)`.
- `ui.button("More").icon(IconName::More).icon_only().tooltip("More")` passes the debug tooltip check.
- Keyboard activation counts as one button click in `r.clicked()` and `r.clicks()`.
- `r.double_clicked()` tests `r.clicks() == 2`. `r.secondary_clicked()` fires on right press.
- `r.pressed()` tracks a hold. `r.released()` includes cancellation.

## Find an icon

- `ui.icon(IconName::Star).size(16).text_color(t.accent)` sets icon size and tint.
- Search `IconName::ALL` via `.name()` (Rust spelling) or `.keywords()`.
- `IconName` actions include `Plus Minus Check Close Edit Trash Copy Save Download Upload Send Undo Redo Refresh`.
- `IconName` includes `Search Filter Sort More Menu Settings Gear Home List ListTree Table Sidebar Pin`.
- `IconName` includes `ChevronLeft ChevronRight ChevronUp ChevronDown ArrowLeft ArrowRight ArrowUp ArrowDown`.
- `IconName` includes `File FilePlus FileText FileImage FileCode FileArchive Folder FolderOpen FolderPlus Archive`.
- `IconName` includes `Calendar Clock Timer History Bell Mail User Users Eye EyeOff Lock Help Info Warning Error`.
- `IconName` includes `Sun Moon Palette Image Heart Play Pause Stop Cpu HardDrive Monitor Database Hash Inbox Link`.

## Show status

```rust
use cpui::{IconName, Ui};

fn status(ui: &mut Ui<'_>, done: usize, total: usize) {
    let fraction = (total > 0).then(|| done as f64 / total as f64);
    ui.progress(fraction).aria_label("Completed");
    ui.badge("Active").primary().icon(IconName::Clock);
}
```

- `ui.progress` takes a fraction (0 to 1) as `f64` or `Option<f64>`.
- Hide indeterminate `ui.progress(None)` and `ui.spinner().size(16)` at idle.
- Badges and alerts offer `.primary()` (accent), `.success()`, `.warning()`, `.danger()` and `.tone(Tone::Neutral)`.
- Hide `ui.alert("Try again").title("Offline").danger().closable()` on `.closed()`.
- Use `ui.empty("No matches").description("Clear the filter")` for empty results.
- `ui.steps(current).children(|s| { s.item("Review"); s.item("Send"); })` takes a zero-based step.

## Switch pages

- Put `ui.sidebar_label("Workspace")` in a bounded column.
- `ui.sidebar_item(&mut view, 0, "Queue").icon(IconName::Inbox).badge(3).changed()` reports selection.
- Contrast the `t.muted` sidebar selection with `.bg_surface()`.
- `ui.tabs(&mut view, &[(0, "Queue"), (1, "History")]).line()` scrolls when crowded.
- For tabs use `.closable(&mut closed)`. Remove the request in `closed: Option<V>`.
- Scope tab pages with `ui.key(view, ...)`. `ui.pagination(&mut page, pages)` counts from zero.

## Format text and images

- Use `ui.title(s)` for pages, `ui.heading(s)` for sections and `ui.text(s).text_sm().muted()` for detail.
- Set bold text and tint via `ui.text(s).text_color(t.foreground).font_bold()`.
- Style `ui.text` with `.font_medium()`, `.font_semibold()`, `.italic()` or `.mono()`.
- Size `ui.text` with `.text_size(16)` and `.line_height(22)`.
- Align numbers with `ui.text(n).w_fill().text_align(Align::End).tabular_nums(true)`.
- For copying use `ui.text(s).selectable()`.
- `ui.rich_text(|t| { t.bold("New "); t.link("details", 7); }).clicked_key()` gives an optional ID.
- Supply `ui.rich_text::<()>` without links or tags.
- Decode once via `Bitmap::from_png(bytes)?`. Enable `jpeg` for JPEG or `webp` for WebP.
- Use `ui.image(&bitmap).size(96, 64).alt("Preview")` or `ui.avatar("Mira").image(&bitmap)`.
