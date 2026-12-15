import { expect, test } from 'bun:test';
import { applyOp, getAt, stripReadOnly } from './form-ops.ts';

const form = () => ({
	id: 'f1', _links: { display: 'x' }, created_at: 't', last_updated_at: 't', published_at: 't',
	thankyou_screens: [{ ref: 'a' }, { ref: 'b', properties: { redirect_url: 'https://x?utm_campaign=OLD' } }],
});
const P = '/thankyou_screens/1/properties/redirect_url';

test('replaces the value at a pointer and reports before/after', () => {
	const f = form();
	expect(applyOp(f, { path: P, value: 'NEW' })).toEqual({ path: P, before: 'https://x?utm_campaign=OLD', after: 'NEW' });
	expect(getAt(f, P)).toBe('NEW');
});

test('expect guard: matching passes, mismatch throws and leaves the form untouched', () => {
	const f = form();
	expect(() => applyOp(f, { path: P, value: 'NEW', expect: 'https://x?utm_campaign=OLD' })).not.toThrow();
	const g = form();
	expect(() => applyOp(g, { path: P, value: 'NEW', expect: 'something else' })).toThrow(/expect mismatch/);
	expect(getAt(g, P)).toBe('https://x?utm_campaign=OLD');
});

test('refuses missing paths and non-pointers (never creates keys)', () => {
	expect(() => applyOp(form(), { path: '/thankyou_screens/5/properties/redirect_url', value: 1 })).toThrow(/path not found/);
	expect(() => applyOp(form(), { path: '/thankyou_screens/1/properties/nope', value: 1 })).toThrow(/path not found/);
	expect(() => applyOp(form(), { path: 'thankyou_screens', value: 1 })).toThrow(/JSON pointer/);
});

test('stripReadOnly drops Typeform-owned fields only', () => {
	expect(Object.keys(stripReadOnly(form()))).toEqual(['id', 'thankyou_screens']);
});
