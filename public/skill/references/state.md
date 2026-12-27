# Run workers, windows and timers

## Share results across windows

- Start workers on events and send before `wake.wake()`. Drain without blocking.
- Separate overlapping jobs by receiver or reject stale request IDs.
- Desktop `App::update` runs before redraw at startup, wake and after window closure.
- Overriding `App::update` replaces the default quit on last close.

```rust
use cpui::{App, AppControl, Options, Ui, Window};
use std::sync::mpsc::{Receiver, channel};

#[derive(Default)]
struct Report {
    text: String,
    inbox: Option<Receiver<usize>>,
    count: usize,
}

impl Report {
    fn drain(&mut self) {
        if let Some(rx) = &self.inbox {
            for n in rx.try_iter() { self.count = n; }
        }
    }
}

impl App for Report {
    fn update(&mut self, app: &mut AppControl<'_>) {
        self.drain();
        if app.windows().is_empty() { app.quit(); }
    }

    fn ui(&mut self, ui: &mut Ui<'_>) {
        self.drain();
        ui.text(format_args!("Count {}", self.count));
        if ui.window() == Window::MAIN {
            ui.textarea(&mut self.text).aria_label("Source");
            if ui.button("Count").clicked() {
                let text = self.text.clone();
                let (tx, rx) = channel();
                self.inbox = Some(rx);
                let wake = ui.waker();
                std::thread::spawn(move || {
                    if tx.send(text.split_whitespace().count()).is_ok() { wake.wake(); }
                });
            }
            if ui.button("Details").clicked() {
                let options = Options::new("Details").size(280, 160).parent(ui.window());
                ui.open_window(Window::named("details"), options);
            }
        } else if ui.button("Done").clicked() {
            ui.close_window();
        }
    }
}
```

- `ui.open_window` raises existing windows.
- CPUI windows share appearance, themes, fonts, keymap and locale.
- Closing parents closes children. `ui.request_close()` consults children first.
- Return false from `App::close_requested(&mut self, window: Window) -> bool` to prompt next UI call.
- `ui.close_window()` bypasses vetoes. `ui.quit()` exits.

## Test the host boundary

- `Harness` skips `App::update`. Drain shared results once before routing by `ui.window()`.
- Test both draw orders on successive jobs.

```rust
use std::sync::mpsc::{Receiver, channel};
use cpui::{App, Waker};
use cpui_test::Harness;

fn watch_wakes(h: &mut Harness<impl App>) -> Receiver<()> {
    let (send, receive) = channel();
    h.ctx.set_waker(Waker::new(move || { let _ = send.send(()); }));
    receive
}
```

- Install `watch_wakes` before launch. Wait via `recv_timeout` since virtual time cannot await workers.
- Read `h.output().open_windows` for `(Window, Options)` pairs including `.parent` on the triggering frame.
- Check `FrameOutput` fields `request_close`, `close_window`, `quit` or `clipboard` before another frame.
- Redraw after `h.ctx.set_windows(window, &open)`. Test vetoes via `h.app.close_requested(window)`.

## Open files and copy text

- On click use `ui.show_file_dialog("pick", FileDialog::open_file().filter("Text", &["txt"]))`.
- Read `ui.file_dialog_result("pick")` as `Option<&[PathBuf]>` on the closing frame.
- `ui.file_dialog_outcome("pick")` reports `FileDialogOutcome::Chosen(paths)`, `Cancelled` or `Unavailable`.
- `FileDialog` offers `open_files()`, `open_folder()` and `save_file().file_name("note.txt")`.
- Read `ui.dropped_files()` for drops. Copy with `ui.copy_text(value)`.

## Schedule without drift

- `ui.elapsed()` measures `Duration` since the first frame on the UI clock.
- Store deadlines and call `ui.request_repaint_after(remaining)` each pass across relevant pages.
- Earliest repaint deadline wins per pass. Restarting delays on input causes drift.

```rust
use std::time::Duration;
use cpui::Ui;

#[derive(Default)]
struct Clock { next: Option<Duration>, seconds: u64 }

impl Clock {
    fn update(&mut self, ui: &mut Ui<'_>, running: bool) {
        if !running {
            self.next = None;
            return;
        }
        let now = ui.elapsed();
        let next = self.next.get_or_insert(now + Duration::from_secs(1));
        if now >= *next {
            let count = 1 + (now - *next).as_secs();
            self.seconds += count;
            *next += Duration::from_secs(count);
        }
        ui.request_repaint_after(*next - now);
    }
}
```

- `Clock::update` catches up missed seconds together and restarts whole seconds on resume.
- `ui.animate("opacity", target)` and `ui.spring("x", target)` take `f32` targets.
- Use repeated `ui.request_repaint()` for continuous animation. Resuming a pass resets repaint.
