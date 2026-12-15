// Live check of PATCH /typeform/forms/:id against a throwaway form: create → patch (dry run, guarded, real) → verify → delete.
// Usage: bun scripts/live-patch-check.ts   (needs TYPEFORM_PERSONAL_TOKEN with forms:write)
import { createTypeformMcp } from '../src/app.ts';
import { requireToken, typeformApi } from '../src/typeform-api.ts';

const token = requireToken();
const { httpFetch } = createTypeformMcp();
const created = await typeformApi<any>(token, '/forms', { method: 'POST', body: {
	title: 'mcp-typeform live patch check (temp, auto-deleted)',
	hidden: ['utm_campaign'],
	fields: [{ title: 'q', type: 'short_text' }],
	thankyou_screens: [{ title: 'redirect', type: 'url_redirect', properties: { redirect_url: 'https://example.com/?utm_campaign=OLD' } }],
} });
const id = created.id;
const call = async (body: unknown) => (await httpFetch(new Request(`http://_/typeform/forms/${id}`, { method: 'PATCH', body: JSON.stringify(body) }))).json() as Promise<any>;
try {
	const live = await typeformApi<any>(token, `/forms/${id}`);
	const i = live.thankyou_screens.findIndex((s: any) => s.type === 'url_redirect');
	const path = `/thankyou_screens/${i}/properties/redirect_url`, NEW = 'https://example.com/?utm_campaign={{hidden:utm_campaign}}';
	const dry = await call({ dry_run: true, ops: [{ path, value: NEW }] });
	const stillOld = (await typeformApi<any>(token, `/forms/${id}`)).thankyou_screens[i].properties.redirect_url;
	const bad = await call({ ops: [{ path, value: NEW, expect: 'wrong' }] });
	const real = await call({ ops: [{ path, value: NEW, expect: 'https://example.com/?utm_campaign=OLD' }] });
	const after = await typeformApi<any>(token, `/forms/${id}`);
	console.log({ dry_ok: dry.ok && dry.changes[0].after === NEW, dry_did_not_write: stillOld.endsWith('OLD'),
		guard_refused: !bad.ok && /expect mismatch/.test(bad.error), real_ok: real.ok, verified: real.verified, backup: real.backup,
		live_now: after.thankyou_screens[i].properties.redirect_url, fields_kept: after.fields.length, hidden_kept: after.hidden });
} finally {
	await typeformApi(token, `/forms/${id}`, { method: 'DELETE' });
	console.log('deleted temp form', id);
}
