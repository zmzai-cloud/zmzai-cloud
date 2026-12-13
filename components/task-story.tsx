"use client";

import { useState } from "react";

const scenes = [
  {title:"记录问题", product:"WorkOS", href:"https://workos.zmzai.cloud", text:"把客服反馈整理成一条可以复现的笔记。", lines:["顾客反馈 · 订单 #018","商品合计 99 元，结算页仍收取 8 元运费。","复现条件　不使用优惠券，选择普通配送。"]},
  {title:"梳理边界", product:"WorkOS", href:"https://workos.zmzai.cloud/tasks", text:"切到任务视图，按免邮规则列出三个边界测试用例。", lines:["金额                 预期运费","¥ 98.99              ¥ 8.00","¥ 99.00              ¥ 0.00","¥ 99.01              ¥ 0.00"]},
  {title:"修复并验证", product:"ZMZAI Code", href:"https://lectern.zmzai.cloud", text:"在本机项目打开差异，确认临界值，运行回归测试。", lines:["src/shipping.ts","−  if (subtotal > 99) return 0;","+  if (subtotal >= 99) return 0;","✓  3 passed   0 failed"]},
];

export function TaskStory() {
  const [index,setIndex] = useState(0);
  const scene = scenes[index];
  return (
    <section id="workflow" className="orbit-section">
      <span className="orbit-kicker">工作流示例</span>
      <h2>订单满 99 元，为何还收运费？</h2>
      <div className="orbit-story">
        <div role="group" aria-label="查看示例步骤">{scenes.map((s,i) =>
          <button type="button" key={s.title} aria-pressed={index === i} onClick={() => setIndex(i)}>
            <small>0{i+1}</small>{s.title}<span>{s.product}</span>
          </button>)}</div>
        <div className="orbit-example" aria-live="polite">
          <p>{scene.text}</p>
          <pre>{scene.lines.map(line => <span key={line} data-tone={line[0]}>{line}</span>)}</pre>
          <a href={scene.href}>打开 {scene.product} ↗</a>
        </div>
      </div>
    </section>
  );
}
