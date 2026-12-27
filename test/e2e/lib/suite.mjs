const STATUS_ORDER = { fail: 0, gap: 1, pass: 2, fixed: 3, skip: 4 }

export function createRecorder(meta) {
  const checks = []
  const push = (check) => { checks.push(check); return check }

  const api = {
    meta,
    checks,
    ok(label, condition, detail) {
      return push({ label, status: condition ? 'pass' : 'fail', detail: condition ? undefined : detail })
    },
    eq(label, actual, expected, detail) {
      const same = JSON.stringify(actual) === JSON.stringify(expected)
      return push({
        label,
        status: same ? 'pass' : 'fail',
        expected: same ? undefined : expected,
        actual: same ? undefined : actual,
        detail: same ? undefined : detail,
      })
    },
    includes(label, haystack, needle, detail) {
      const text = String(haystack == null ? '' : haystack)
      const found = text.includes(String(needle))
      return push({ label, status: found ? 'pass' : 'fail', detail: found ? undefined : (detail || ('missing ' + JSON.stringify(needle) + ' in: ' + text.slice(0, 300))) })
    },
    notIncludes(label, haystack, needle, detail) {
      const text = String(haystack == null ? '' : haystack)
      const found = text.includes(String(needle))
      return push({ label, status: found ? 'fail' : 'pass', detail: found ? (detail || ('unexpected ' + JSON.stringify(needle))) : undefined })
    },
    true(label, value, detail) { return api.ok(label, value === true, detail) },
    false(label, value, detail) { return api.ok(label, value === false, detail) },
    /**
     * Known baseline gap. stillBroken=true -> gap (expected debt, exit 0);
     * stillBroken=false -> fixed (gap closed; also exit 0).
     */
    gap(label, stillBroken, detail) {
      const status = stillBroken ? 'gap' : 'fixed'
      return push({ label, status, detail: status === 'gap' ? detail : undefined })
    },
    skip(label, reason) {
      return push({ label, status: 'skip', detail: reason })
    },
    note(label, detail) {
      return push({ label, status: 'note', detail })
    },
  }
  api.summary = () => summarize(checks)
  return api
}

export function summarize(checks) {
  const counts = { pass: 0, fail: 0, gap: 0, fixed: 0, skip: 0, note: 0 }
  for (const check of checks) counts[check.status] = (counts[check.status] || 0) + 1
  const status = counts.fail > 0 ? 'FAIL' : counts.gap > 0 ? 'GAP' : counts.pass > 0 || counts.fixed > 0 ? 'PASS' : 'SKIP'
  return { status, counts }
}

export function printChecks(recorder, indent) {
  const pad = indent || '  '
  const icon = { pass: 'ok', fail: 'FAIL', gap: 'GAP', fixed: 'FIXED', skip: 'SKIP', note: 'note' }
  for (const check of recorder.checks) {
    if (check.status === 'pass' && !process.env.DSH_E2E_VERBOSE) continue
    let line = pad + '[' + (icon[check.status] || check.status) + '] ' + check.label
    if (check.status !== 'pass' && check.detail) line += ' -- ' + check.detail
    if (check.status === 'fail' && check.expected !== undefined) line += ' | expected=' + JSON.stringify(check.expected) + ' actual=' + JSON.stringify(check.actual)
    console.log(line)
  }
}
