// Admin 071 prototype: the rules of refunds-assistant · Acme Billing · refund_order in the Acme demo
// (populate.py and limit_rules.py), in the order of the tool panel, and their evaluation for a sample.
// The real evaluation is the PDP's (Backend 120 Implementation Decision 1); this copy only draws the layout.

export type Sample = {
  amount: string;
  customer_id: string;
  order_id: string;
  refund_limit: string;
  daily_earlier: string;
  listed_before: boolean;
  hour_earlier: string;
};

export const initialSample: Sample = {
  amount: '120',
  customer_id: 'CUS-2201',
  order_id: 'ORD-10482',
  refund_limit: '300',
  daily_earlier: '900',
  listed_before: true,
  hour_earlier: '1',
};

export type RuleResult = {
  name: string;
  state: 'passed' | 'failed' | 'not_evaluated' | 'error';
  reason?: 'condition' | 'reach_limit';
  clause?: string;
  read?: string;
  error?: string;
};

type Rule = { name: string; check: (s: Sample) => Omit<RuleResult, 'name' | 'state'> & { ok: boolean } };

const num = (v: string) => (v.trim() === '' ? NaN : Number(v));

const rules: Rule[] = [
  { name: 'Refund up to 500', check: s => ({ ok: num(s.amount) <= 500, reason: 'condition', clause: 'amount is at most 500' }) },
  { name: 'Within the employee refund limit', check: s => ({ ok: num(s.amount) <= num(s.refund_limit), reason: 'condition', clause: 'amount is at most subject.refund_limit' }) },
  { name: 'Daily refunds per customer', check: s => {
    const total = num(s.daily_earlier) + num(s.amount);
    return { ok: total <= 1000, reason: 'reach_limit', clause: 'sum of amount per customer_id in the last 24 hours is at most 1000', read: `sum of amount: ${total.toLocaleString('en-US')}` };
  } },
  { name: 'Check refunds first', check: s => ({ ok: s.listed_before, reason: 'reach_limit', clause: 'formerly_within list_refunds in the last 1 hour with the same order_id', read: s.listed_before ? 'list_refunds was called' : 'list_refunds was not called' }) },
  { name: 'Refunds per customer per hour', check: s => {
    const calls = num(s.hour_earlier) + 1;
    return { ok: calls <= 3, reason: 'reach_limit', clause: 'count_calls of refund_order per customer_id in the last 1 hour is at most 3', read: `count of calls: ${calls}` };
  } },
];

export function schemaErrors(s: Sample) {
  const errors: string[] = [];
  if (!/^ORD-\d{5}$/.test(s.order_id)) errors.push('order_id does not match the pattern ^ORD-\\d{5}$.');
  const amount = num(s.amount);
  if (Number.isNaN(amount)) errors.push('amount must be a number.');
  else if (amount <= 0 || amount > 10000) errors.push('amount must be greater than 0 and at most 10000.');
  return errors;
}

export function evaluate(s: Sample): { outcome: 'allowed' | 'denied' | 'error'; results: RuleResult[] } {
  const results: RuleResult[] = [];
  let stopped: RuleResult['state'] | undefined;
  for (const rule of rules) {
    if (stopped) { results.push({ name: rule.name, state: 'not_evaluated' }); continue; }
    if (rule.name === 'Within the employee refund limit' && s.refund_limit.trim() === '') {
      results.push({ name: rule.name, state: 'error', error: 'Missing trusted attribute subject.refund_limit.' });
      stopped = 'error';
      continue;
    }
    if (rule.name !== 'Refund up to 500' && rule.name !== 'Within the employee refund limit' && rule.name !== 'Check refunds first' && s.customer_id.trim() === '') {
      results.push({ name: rule.name, state: 'error', error: 'Missing argument customer_id.' });
      stopped = 'error';
      continue;
    }
    const { ok, ...rest } = rule.check(s);
    results.push({ name: rule.name, state: ok ? 'passed' : 'failed', ...(ok ? { read: rest.read } : rest) });
    if (!ok) stopped = 'failed';
  }
  const outcome = stopped === 'error' ? 'error' : stopped === 'failed' ? 'denied' : 'allowed';
  return { outcome, results };
}

// The list of what the test does not evaluate (Backend 120 Implementation Decision 5).
export const notCovered = [
  'who delegates to the agent and the grant of the tool',
  'the allowed values parameter and the instance limits of a token',
  'whether the context source answers and how fresh its values are',
  'the window of a limit: the earlier totals count as inside it',
  'a tool suspended by Barricade, the lethal trifecta and Report-only',
];
