'use strict';
const byId = (id) => document.getElementById(id);
const stages = [
  ['初始化', '候选任务启动，当前版本承接生产请求。'],
  ['首次暂停', '核对任务健康及候选目标组零权重后，允许首次流量切换。'],
  ['金丝雀观察', 'ECS 分配小流量，观察健康检查和部署告警。'],
  ['等待人工审批', '小流量权重保持到审批决定或 Hook 到期。'],
  ['晋级至全量', 'Runner 核对本次 Hook，ECS 切换到候选版本。'],
  ['全量观察', '检查全量运行时的指标，保留回滚机会。'],
  ['发布完成', '观察通过，旧任务清理完毕。'],
  ['已回滚', '旧版本重新承接全部流量。']
];
let phase = 0;
let trigger = '';
function render() {
  const pct = Number(byId('ratio').value);
  const inCanary = phase === 2 || phase === 3;
  const atFullWeight = phase >= 4 && phase <= 6;
  const weight = inCanary ? pct : atFullWeight ? 100 : 0;
  byId('pct').textContent = pct + '%';
  byId('ratio').disabled = phase !== 0;
  byId('old-bar').style.width = (100 - weight) + '%';
  byId('weights').textContent = '旧版本 ' + (100 - weight) + '% ／ 新版本 ' + weight + '%';
  byId('phase').textContent = stages[phase][0];
  byId('status').textContent = trigger + stages[phase][1];
  byId('advance').disabled = phase === 3 || phase >= 6;
  for (const id of ['approve','reject','timeout']) byId(id).disabled = phase !== 3;
  byId('alarm').disabled = phase < 2 || phase > 5;
}
byId('ratio').oninput = render;
byId('advance').onclick = () => { phase += 1; render(); };
byId('approve').onclick = () => { phase = 4; render(); };
for (const [id, message] of Object.entries({reject:'审批拒绝。', timeout:'等待超时。', alarm:'部署告警触发。'})) {
  byId(id).onclick = () => { phase = 7; trigger = message; render(); };
}
byId('reset').onclick = () => { phase = 0; trigger = ''; render(); };
render();
