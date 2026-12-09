import assert from 'node:assert/strict';
import { test } from 'node:test';
import { block } from './rust-docs.mjs';

test('a block is the text between its braces, nested ones included', () => {
	const source = 'fn a() { if x { y } else { z } } fn b() {}';
	assert.equal(block(source, source.indexOf('{')), ' if x { y } else { z } ');
	assert.throws(() => block('fn a() { {', 7), /unbalanced/);
});
