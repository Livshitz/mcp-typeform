// Targeted edits on a Typeform form definition. Typeform's PATCH covers only a few settings,
// so edits are applied to the live JSON and the whole form is PUT back.

type Rec = Record<string, unknown>;

export interface FormOp { path: string; value: unknown; expect?: unknown }

const keys = (path: string) => {
	if (!path.startsWith('/')) throw new Error(`path must be a JSON pointer starting with "/": ${path}`);
	return path.slice(1).split('/').map((k) => k.replace(/~1/g, '/').replace(/~0/g, '~'));
};

export function getAt(obj: unknown, path: string): unknown {
	return keys(path).reduce<unknown>((o, k) => (o == null ? undefined : (o as Rec)[k]), obj);
}

/** Replace the value at `path` (must already exist); `expect` guards against editing the wrong thing. */
export function applyOp(form: Rec, op: FormOp) {
	const ks = keys(op.path), last = ks.pop()!;
	const parent = ks.reduce<unknown>((o, k) => (o == null ? undefined : (o as Rec)[k]), form) as Rec | undefined;
	if (parent == null || !(last in parent)) throw new Error(`path not found: ${op.path}`);
	const before = parent[last];
	if ('expect' in op && JSON.stringify(before) !== JSON.stringify(op.expect))
		throw new Error(`expect mismatch at ${op.path}: current is ${JSON.stringify(before)}`);
	parent[last] = op.value;
	return { path: op.path, before, after: op.value };
}

/** Fields Typeform returns on GET but owns itself; not sent back on PUT. */
export function stripReadOnly(form: Rec): Rec {
	const { _links, created_at, last_updated_at, published_at, ...rest } = form;
	return rest;
}
