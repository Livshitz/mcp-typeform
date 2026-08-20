type Rec = Record<string, unknown>;

export function slimForms(data: { items?: Rec[]; total_items?: number; page_count?: number }) {
  return {
    total_items: data.total_items,
    page_count: data.page_count,
    items: (data.items ?? []).map((f) => ({
      id: f.id,
      title: f.title,
      last_updated_at: f.last_updated_at,
      created_at: f.created_at,
      type: f.type,
    })),
  };
}

export function slimResponse(r: Rec) {
  const answers = (r.answers as Rec[] | undefined)
    ?.filter((a): a is Rec => a != null && typeof a === 'object')
    .map((a) => ({
      field: { id: (a.field as Rec)?.id, ref: (a.field as Rec)?.ref, type: (a.field as Rec)?.type },
      type: a.type,
      [String(a.type)]: a[String(a.type)],
    }));
  return {
    response_id: r.response_id,
    // response_type distinguishes completed vs partial — without it "completions" cannot be counted.
    response_type: r.response_type,
    submitted_at: r.submitted_at,
    landed_at: r.landed_at,
    // hidden fields (utm_*, ad_id, fbclid…) are the ONLY place attribution lives; never project them away.
    hidden: r.hidden,
    answers,
  };
}

export function slimResponses(data: { items?: Rec[]; total_items?: number; page_count?: number }) {
  return {
    total_items: data.total_items,
    page_count: data.page_count,
    items: (data.items ?? []).map(slimResponse),
  };
}
