# Draw and hit-test a canvas

## Track the pointer

- `ui.canvas(w, h).paint(|p| { ... })` runs immediately, borrows data and returns `Response`.
- Cache static canvas geometry. Matching commands skip redraw but `paint` still runs.
- `p.size()` and `p.response().rect()` start empty and use prior layout.
- Read `ui.pointer()` before borrowing `ui` for canvas. Window coordinates are `Option<(f32, f32)>`.
- Subtract untransformed canvas origin before hit-testing with plot units and insets.
- `rect.contains(x, y)` excludes `rect.right()` and `rect.bottom()`.
- Detect outside presses via `ui.input().pressed && ui.pointer().is_some_and(|(x,y)| !r.rect().contains(x,y))`.
- `ui.input().down` tracks primary hold, `ui.input().released` release.
- Use `r.clicked()` for one-frame clicks even when `r.pressed()` is false.
- Compare hit IDs on `r.double_clicked()` because nearby shapes share a canvas.
- Handle `ui.key_pressed(Key::Escape)` even without a pointer during drag.
- `.track_pointer()` adds frames per canvas hover move. Drags already request frames.
- Put moving markers on small `.pointer_events_none()` canvases to limit damage and pass presses through.

## Track independent fingers

- For ordinary tap, drag or zoom, keep the default input path. Call `ui.pinch_on(&area)` each pass to receive zoom around a local center.
- Use `.multi_touch()` for independent fingers. Touches that begin here bypass pointer and pinch gestures. Mouse input still uses `Response`.

```rust
fn pad(ui: &mut cpui::Ui<'_>) {
    ui.canvas(240, 120).multi_touch().aria_label("Touch pad").paint(|p| {
        let ink = p.theme().accent;
        for finger in p.contacts().active() {
            p.circle(finger.position, 8.0, 2.0, ink);
        }
    });
}
```

- After drawing, use `ui.contacts_on(&area)` for either a canvas or a custom area. Track fingers by `id`. Local positions can leave the area.
- Process `events()` once in the first pass to catch short taps. Discard unfinished strokes on `TouchPhase::Cancel`. Reconcile with `active()` when a control returns after hiding or disabling it, since it can lose touches without a final event.

## Redraw part of a custom area

- Use `ui.custom_area(0, 240, 120).damage(&dirty)` with local logical rectangles covering both old and new ink, including stroke edges. Pass `&[]` when unchanged. Bump `.revision(version)` for a full content change.
- Keep state changes in `App::ui`. `App::paint` can run several times or be skipped. Cull tiles against `frame.damage_rect()` in physical pixels from the frame origin.

## Plot a series with a tooltip

```rust
use std::time::Duration;
use cpui::{Align, Font, Path, Rect, Side, Sizing, StrokeStyle, Ui};

fn plot(ui: &mut Ui<'_>, samples: &[f32]) -> Option<usize> {
    let pointer = ui.pointer();
    let mut hit = None;
    let area = ui.canvas(Sizing::FILL, 144).track_pointer()
        .aria_label("Levels").aria_value(format_args!("{} samples", samples.len()))
        .paint(|p| {
            let (w, h) = p.size();
            let t = *p.theme();
            let font = Font::ui(t.font_size_sm).tabular_nums();
            let left = p.measure(font, "100%") + 10.0;
            let (right, top, bottom) = (w - 8.0, t.font_size_sm, h - t.font_size_sm);
            if right <= left || bottom <= top || samples.is_empty() { return; }
            let dx = (right - left) / (samples.len() - 1).max(1) as f32;
            let point = |i: usize| {
                let y = bottom - samples[i].clamp(0.0, 1.0) * (bottom - top);
                (left + i as f32 * dx, y)
            };
            p.rect(Rect::new(0.0, 0.0, w, h), t.surface);
            for (y, label) in [(top, "100%"), ((top + bottom) / 2.0, "50%"), (bottom, "0%")] {
                let at = (left - 8.0 - p.measure(font, label), y - t.font_size_sm / 2.0);
                p.text(font, at, label, t.muted_foreground);
                p.line((left, y), (right, y), 1.0, t.border);
            }
            let mut path = Path::new();
            path.move_to(left, point(0).1);
            for i in 1..samples.len() {
                let (x, y) = point(i);
                path.line_to(x, y);
            }
            if samples.len() == 1 {
                p.circle(point(0), 3.0, 2.0, t.accent);
            } else {
                p.stroke_path(&path, StrokeStyle::new(2.0), t.accent);
            }
            if let Some((x, y)) = pointer && p.response().hovered() {
                let r = p.response().rect();
                let (x, y) = (x - r.x, y - r.y);
                if (left..=right).contains(&x) && (top..=bottom).contains(&y) {
                    let i = (((x - left) / dx).round() as usize).min(samples.len() - 1);
                    p.circle(point(i), 4.0, 2.0, t.accent);
                    hit = Some(i);
                }
            }
        });
    if let Some(i) = hit {
        ui.tooltip_with(&area, format_args!("{:.1}%", samples[i] * 100.0))
            .side(Side::Top).align(Align::Center).delay(Duration::ZERO);
    }
    hit
}
```

- `p.text(font, at, label, color)` anchors one line at top left. Reserve plot label space.
- `p.measure(font, "100%")` gives width with `Font::mono(12.0)` or `Font::ui(12.0).bold()`.
- Set weight via `Font::ui(12.0).weight(FontWeight::SEMIBOLD)`.
- `p.circle(center, radius, width, color)` draws an outline.
- Fill a dot via `p.rounded(square, side / 2.0, color)`.
- `p.icon(name, square, color)` takes `IconName`. Reserve `p.opaque()` for fully opaque areas.
- Tooltips follow widgets. Clamp cursor readouts inside the canvas.

## Fill paths and gradients

- `Color::hex(0x2563eb)` gives opaque RGB. `Color { r, g, b, a }` uses `f32` in 0 to 1.

```rust
use cpui::{ColorStop, FillRule, GradientShape, Painter, Path, Rect};

fn hill(p: &mut Painter<'_>) {
    let (w, h) = p.size();
    if w <= 0.0 || h <= 0.0 { return; }
    let mut path = Path::new();
    path.move_to(0.0, h).quad_to(w * 0.5, 0.0, w, h * 0.5).line_to(w, h).close();
    let c = p.theme().accent;
    let stops = [ColorStop::new(c, 0.0), ColorStop::new(c.alpha(0.0), 1.0)];
    let down = GradientShape::Linear(180.0);
    p.fill_path_gradient(&path, FillRule::NonZero, down, &stops, Rect::new(0.0, 0.0, w, h));
}
```

- `p.fill_path(&path, FillRule::NonZero, color)` fills solid paths.
- `p.fill_gradient(rect, radius, shape, &stops)` rounds gradients.

## Make a canvas a control

- Named canvases default to `Role::Image`. Override via `.aria_role(cpui::accesskit::Role::Slider)`.
- Canvas `.aria_range(value, min, max)` takes three `f64`s.
- Focus canvases via `.keys(&[Key::Left, Key::Right])`. Test `ui.key_pressed_on(&area, Key::Right)` after paint.
- `ui.grab(&area)` claims touch drags over scrolling.
