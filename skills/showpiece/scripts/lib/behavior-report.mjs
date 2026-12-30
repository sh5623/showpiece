// A local, non-executable companion to report.json. Keep private. A mismatch can include observed text and values.
const escape = (value) => String(value).replace(/[&<>"']/g, (ch) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const headings = {
  recorded: 'Approved behavior recorded',
  preserved: 'Recorded behavior preserved',
  different: 'Behavior changed',
  unverified: 'Verification incomplete',
};

function stepLabel(step) {
  const target = step.expect ?? step.click ?? step.press ?? step.select ?? step.fill;
  const label = typeof target === 'string' ? target : target.role + ' “' + target.name + '”';
  if (!step.expect) {
    const verb = step.click ? 'Click' : step.press ? 'Press ' + step.key + ' on' : step.select ? 'Select in' : 'Fill';
    return verb + ' ' + escape(label);
  }
  const check = Object.keys(step).find((key) => key !== 'expect');
  const value = check === 'attribute' ? step.attribute.name + ' = ' + step.attribute.value : step[check];
  return escape(label) + ' · ' + check + ' <strong>' + escape(value) + '</strong>';
}

export function renderReport(report, plan) {
  const scenarios = plan.scenarios.map(({ name, steps }) =>
    `<details><summary>${escape(name)} · ${steps.length} steps</summary>
      <ol>${steps.map((step) => '<li>' + stepLabel(step) + '</li>').join('')}</ol></details>`).join('');
  const rows = report.results.map((r) => {
    const label = typeof r.target === 'string' ? r.target : r.target?.name;
    const detail = r.status === 'matched' ? r.completed + ' steps completed'
      : (r.step ? 'Step ' + r.step + ' · ' + escape(label) : 'Page load') + '<br>' +
        (r.status === 'different'
          ? escape(r.check) + ' · Expected <strong>' + escape(JSON.stringify(r.expected)) +
            '</strong>, observed <strong>' + escape(JSON.stringify(r.actual)) + '</strong>'
          : escape(r.reason));
    return `<tr><th scope="row">${escape(r.name)}</th><td>${r.width} × ${r.height}</td>
      <td><b class="${r.status}">${r.status}</b></td><td>${detail}</td></tr>`;
  }).join('');
  const matched = report.results.filter((r) => r.status === 'matched').length;
  return `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
<title>showpiece · ${headings[report.status]}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f5f6f2;color:#152c26;font:16px/1.5 system-ui}
main{max-width:1120px;margin:auto;padding:clamp(18px,5vw,72px)}
header{border-bottom:1px solid #bccfc8;padding-bottom:18px;font-weight:680}
h1{letter-spacing:-.04em;line-height:1.1;font-size:clamp(28px,5vw,56px);margin:36px 0 12px}
p,footer{color:#486157}table{border-collapse:collapse;width:100%;margin:32px 0;background:white}
td,th{padding:16px;text-align:left;border-bottom:1px solid #dee6e2;overflow-wrap:anywhere}
thead,footer{font-size:13px}td:nth-child(2){white-space:nowrap}b{display:inline-block;padding:4px 10px;border-radius:6px;font-size:14px}
.matched{color:#085839;background:#ddf5e6}.different{color:#97291d;background:#ffe4df}.unverified{color:#714513;background:#ffedca}
details{border-top:1px solid #bccfc8;padding:14px 0;overflow-wrap:anywhere}
summary{font-weight:600;cursor:pointer}li{margin:6px 0}footer{margin-top:26px}
@media(max-width:760px){thead{display:none}tr{display:grid;grid-template-columns:1fr auto;padding:10px;border-bottom:1px solid #dee6e2}
td,th{border:0;padding:5px}td:last-child{grid-column:1/-1}}
</style>
<main><header>showpiece · Behavior replay</header><h1>${headings[report.status]}</h1>
<p>${matched} of ${report.results.length} scenario runs matched. Only the recorded steps were checked. Typography, color and layout require visual review.</p>
<table><thead><tr><th>Scenario</th><th>Viewport</th><th>Result</th><th>Observation</th></tr></thead>
<tbody>${rows}</tbody></table>
<h2>What the plan expects</h2>${scenarios}
<footer>Selection <code>${report.revision.slice(0,12)}</code> · ${report.entryHash ? 'Entry ' + report.entryHash.slice(0,12) : 'Loopback preview'} · ${report.checkedAt}</footer>
</main></html>`;
}
