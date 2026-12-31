// What the Rust source of the framework says about its widgets: the examples of the catalog, and
// the documentation comments of the methods that the component pages list.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** A body or parameter list, without its outer braces or parentheses. */
function block(source, open) {
	const left = source[open];
	const right = left === '(' ? ')' : '}';
	let depth = 0;
	for (let i = open; i < source.length; i++) {
		if (source[i] === left) {
			depth++;
		} else if (source[i] === right && --depth === 0) {
			return source.slice(open + 1, i);
		}
	}
	throw new Error(`unclosed ${left} in Rust source`);
}

function dedent(code) {
	const lines = code.replace(/^\n+|\s+$/g, '').split('\n');
	const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
	return lines.map((l) => l.slice(indent)).join('\n');
}

/** The examples of `catalog.rs`: `row(ui, "api", "what", |ui| { … })`, with their code. */
export function catalogRows(root) {
	const catalog = readFileSync(join(root, 'crates/cpui/examples/common/catalog.rs'), 'utf8');
	const snippets = [];
	// Possibly over several lines.
	const row = /\brow\(\s*ui,\s*"([^"]*)",\s*"([^"]*)",\s*(?:move )?\|ui\| \{/g;
	for (let match; (match = row.exec(catalog));) {
		const code = block(catalog, match.index + match[0].length - 1);
		snippets.push({ api: match[1], what: match[2], code: dedent(code) });
	}
	return snippets;
}

/** The first paragraph of the documentation comment above byte `at` of `file`, with links to
 * other items turned into plain code. */
function docBefore(file, at) {
	const doc = [];
	for (const line of file.slice(0, at).split('\n').reverse()) {
		const text = line.trim();
		if (text.startsWith('///')) {
			doc.unshift(text.slice(3).trim());
		} else if (!text.startsWith('#[')) {
			break;
		}
	}
	const end = doc.findIndex((line) => line === '' || line.startsWith('#'));
	return (end < 0 ? doc : doc.slice(0, end))
		.join(' ')
		.replace(/\[(`[^`]*`|[^\]]*)\](\([^)]*\))?/g, '$1')
		.replace(/`crate::/g, '`');
}

/**
 * The documentation of the widgets, read from the sources under `root`: `summary` of a method,
 * `reference` of the settings of what a method returns, and `shared`, the settings that every widget's
 * `Element` offers.
 */
export function rustDocs(root) {
	/** Every Rust source file of the framework, the widgets first. */
	function sources(dir) {
		return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
			const path = join(dir, entry.name);
			if (entry.isDirectory()) {
				return entry.name === 'tests' ? [] : sources(path);
			}
			return entry.name.endsWith('.rs') && entry.name !== 'tests.rs' ? [path] : [];
		});
	}
	const rank = (path) => (path.includes('/ui/') ? 0 : path.endsWith('/ui.rs') ? 1 : 2);
	const rustFiles = sources(join(root, 'crates/cpui/src'))
		.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))
		.map((path) => readFileSync(path, 'utf8'));
	// Where a setting that is not a method of `Ui` is documented: styles first, then every widget.
	const settingFiles = ['style.rs', 'ui/widget.rs', 'ui/container.rs'].map((name) =>
		readFileSync(join(root, 'crates/cpui/src', name), 'utf8'),
	);

	/** The first paragraph of the documentation of the public method `name`, on `Ui` if `onUi`. */
	function summary(name, onUi) {
		const signature = new RegExp(`\\n\\s*pub (?:const )?fn ${name}\\b`, 'g');
		for (const [index, file] of (onUi ? rustFiles : [...settingFiles, ...rustFiles]).entries()) {
			for (const match of file.matchAll(signature)) {
				const before = file.slice(0, match.index);
				const owner = before.slice(before.lastIndexOf('\nimpl')).split('\n')[1];
				if (onUi && !/ Ui<'/.test(owner)) {
					continue;
				}
				// A style setting forwards to `Style`, not to another type that shares the name,
				// such as `BoxShadow::offset`.
				if (!onUi && index === 0 && !/ Style\b/.test(owner)) {
					continue;
				}
				return docBefore(file, match.index);
			}
		}
		return '';
	}

	/** The public methods declared directly in the `impl` blocks whose header matches `header`. */
	function methodsOf(header, files = rustFiles) {
		const found = [];
		for (const file of files) {
			for (const match of file.matchAll(header)) {
				const open = match.index + match[0].length - 1;
				const body = block(file, open);
				// Methods of the block itself are one level deeper than its header.
				const indent = file.slice(match.index + 1).match(/^ */)[0].length + 4;
				const declared = new RegExp(`\\n {${indent}}pub (?:const )?fn (\\w+)(?:<[^(]*>)?\\(`, 'g');
				for (const fn of body.matchAll(declared)) {
					// Callback types such as FnOnce(&mut Ui) -> R have their own parentheses.
					const params = block(body, fn.index + fn[0].length - 1)
						.split(',')
						.map((p) => p.trim().replace(/\s+/g, ' '))
						.filter((p) => p && !/^(mut |&mut |&)?self$/.test(p))
						.map((p) => p.replace(/^mut /, ''));
					found.push({
						name: fn[1],
						signature: `${fn[1]}(${params.join(', ')})`,
						doc: docBefore(file, open + 1 + fn.index),
					});
				}
				// Container and Element forward style methods through `styled!` and `placed!`.
				const forwarded = body.match(/\n {4}(?:styled|placed)! \{([\s\S]*?)\n {4}\}/);
				for (const line of forwarded ? forwarded[1].matchAll(/\n {8}(\w+)\(([^)]*)\) =>/g) : []) {
					found.push({
						name: line[1],
						signature: `${line[1]}(${line[2].trim()})`,
						doc: summary(line[1], false),
					});
				}
			}
		}
		// A method declared for several platforms appears once.
		return found.filter((m, i) => found.findIndex((other) => other.name === m.name) === i);
	}

	/** The settings of the widget that `ui.<method>` returns, from the type it returns. */
	function reference(method) {
		// Match the outer return type even when a generic bound contains `Fn(&T) -> H`.
		const signature = new RegExp(`\\n\\s*pub fn ${method}\\b[^{]*\\) -> ([^{]+?)\\s*(?:where[^{]*)?\\{`, 'g');
		for (const file of rustFiles) {
			for (const match of file.matchAll(signature)) {
				const before = file.slice(0, match.index);
				const owner = before.slice(before.lastIndexOf('\nimpl')).split('\n')[1];
				if (!/ Ui<'/.test(owner)) {
					continue;
				}
				const returned = match[1];
				// `Element<'_, 'a, Button>`: the widget is the third argument.
				const element = returned.match(/^Element<[^,]+,[^,]+,\s*(\w+)/);
				if (element) {
					const own = methodsOf(new RegExp(`\\nimpl[^{\\n]*Element<[^{\\n]*\\b${element[1]}\\b[^{\\n]*\\{`, 'g'));
					// Only read shared settings from the macro invoked for this widget.
					const invoked = file.match(new RegExp(`\\n(\\w+)!\\(\\s*${element[1]},`));
					const macro = invoked && file.match(new RegExp(`\\nmacro_rules! ${invoked[1]} \\{`));
					if (macro) {
						const body = block(file, macro.index + macro[0].length - 1);
						own.unshift(...methodsOf(/\n +impl[^{\n]* Element<'_, '_, \$\w+[^{\n]*\{/g, [body]));
					}
					return { methods: own, element: true };
				}
				const builder = returned.match(/^(\w+)(?:<.*>)?$/);
				if (builder && /^[A-Z]/.test(builder[1]) && builder[1] !== 'Response') {
					return {
						methods: methodsOf(new RegExp(`\\nimpl(?:<[^{\\n]*>)? ${builder[1]}(?:<[^{\\n]*>)? \\{`, 'g')),
						element: false,
					};
				}
				return { methods: [], element: false };
			}
		}
		return { methods: [], element: false };
	}

	// What every widget's `Element` offers, whatever the widget.
	const shared = methodsOf(/\nimpl<'u, 'a, W: Widget> Element<'u, 'a, W> \{/g);
	return { summary, reference, shared };
}
