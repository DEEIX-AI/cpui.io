# Edit and submit text

## Protect single-line values

Single-line inputs normally turn line breaks into spaces. For a token or identifier, reject the entire paste if it contains `\r` or `\n`. The text, selection and undo history stay intact.

```rust
use cpui::Ui;

fn token_field(ui: &mut Ui<'_>, token: &mut String) -> bool {
    let field = ui.text_input(token).aria_label("Access token")
        .password().reject_multiline_paste().response();
    if field.paste_rejected() {
        ui.toast("Paste a single line").danger();
        return false;
    }
    field.submitted()
}
```

`field.pasted()` signals an attempt, even if the clipboard had no text. Validate the draft before using it. Multiline editors ignore `.reject_multiline_paste()`.

## Submit or cancel a text draft

- Use `ui.text_input(draft).submitted()` for single-line Enter.
- `ui.textarea` applies typed text then inserts Enter's newline before returning.
- Without popups Escape clears `textarea` focus before later `ui.key_pressed_on` checks.
- Check `textarea` focus first via one previous `Response` per field.
- Let completion menus take Enter and Escape first. Unconditional `ui.take_key` steals later input.
- Read updated `textarea` text to retain typing delivered with Enter. Preserve Shift+Enter newlines.

```rust
use cpui::{Key, Response, Shortcut, Ui};

#[derive(Default)]
struct Draft {
    text: String,
    previous: Option<Response>,
}

enum Change { Submit(String), Cancel }

impl Draft {
    fn show(&mut self, ui: &mut Ui<'_>, editing: bool) -> Option<Change> {
        let on = |key| self.previous.is_some_and(|r| ui.key_pressed_on(&r, key));
        let escape = editing && on(Key::Escape);
        let enter = Shortcut::new(Key::Enter);
        let input = ui.input();
        let plain = !input.shift && !input.command
            && input.shortcuts.iter().all(|s| s.key != enter.key || *s == enter);
        let submit = plain && on(Key::Enter) && ui.take_key(Key::Enter);
        if escape { ui.take_key(Key::Escape); }

        let label = if editing { "Edit text" } else { "Message" };
        let r = ui.textarea(&mut self.text).multiline(1).max_rows(5)
            .aria_label(label).response();
        if editing && self.previous.is_none() { ui.focus(&r); }
        self.previous = Some(r);
        let blank = self.text.trim().is_empty();
        let action = if editing { "Save" } else { "Send" };
        let click = ui.button(action).primary().disabled(blank).clicked();
        if escape { return Some(Change::Cancel); }
        if !blank && (submit || click) {
            if !editing { ui.focus(&r); }
            return Some(Change::Submit(std::mem::take(&mut self.text)));
        }
        None
    }
}
```

- Keep the sending `Draft` across passes with `draft.show(ui, false)`.
- Start inline `Draft` under the record ID with current text and `previous: None`.
- End editing on either `draft.show(ui, true)` outcome. Only `Change::Submit` updates records.
