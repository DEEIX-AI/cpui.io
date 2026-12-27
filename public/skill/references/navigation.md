# Navigate trees, breadcrumbs and split panes

```rust
use std::collections::BTreeSet;
use cpui::{IconName, TreeUi, Ui};

struct Branch { id: u64, title: String, children: Vec<Branch> }

fn branches(tree: &mut TreeUi<'_, '_, u64>, nodes: &[Branch]) {
    for node in nodes {
        let item = tree.item(node.id, &node.title);
        if node.children.is_empty() {
            item.icon(IconName::File).show();
        } else {
            item.icon(IconName::Folder).children(|tree| branches(tree, &node.children));
        }
    }
}

fn panes(ui: &mut Ui<'_>, width: &mut f32, nodes: &[Branch], open: &mut BTreeSet<u64>,
         current: &mut Option<u64>) {
    ui.resizable(width).min(128).max(320).min_rest(200)
        .first(|ui| {
            ui.scroll().fill().children(|ui| {
                ui.tree(current).expanded(open).children(|tree| branches(tree, nodes));
            });
        })
        .second(|ui| {
            ui.breadcrumb().children(|b| {
                if b.item("All").clicked() { *current = None; }
                if let Some(id) = *current { b.current(format_args!("Item {id}")); }
            });
        });
}
```

## Keep the selected branch visible

- Give `ui.tree` unique values. Seed `.expanded(open)` with ancestors to reveal selections.
- Tree `.expanded(open)` overrides `.default_open(true)`. `.selection(set)` binds `BTreeSet<T>`.
- Tree `.show()` and `.children(...)` return `Response`.
- Tree `.submitted()` flags Enter or unmodified double-click. Disclosure arrows toggle branches.

## Size a split pane

- `ui.resizable(width)` fills both axes with clipped columns. `.vertical()` stacks panes.
- `.size_second()` transfers size control from the first resizable pane.
- Budget both pane minima plus 5 px handle. Window shrinkage can clamp display without changing storage.
