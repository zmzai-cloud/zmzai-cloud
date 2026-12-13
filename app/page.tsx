import { allProducts } from "@/lib/projects";
import { TaskStory } from "@/components/task-story";

const auth = process.env.NEXT_PUBLIC_AUTH_URL ?? "https://auth.zmzai.cloud";
const products = [
  ["workos", "WorkOS", "找回上次对话，整理笔记和待办"],
  ["agent", "Agent", "把复杂任务交给智能体，跟进执行和审批"],
  ["lectern", "ZMZAI Code", "在本地项目修改代码、查看差异、运行测试"],
  ["relay", "Relay", "用一个 API 接入模型，查看用量与费用"],
  ["sandbox", "Sandbox", "在隔离环境中运行代码"],
  ["memory", "Memory", "管理跨会话使用的项目记忆"],
  ["arena", "Arena", "比较不同交易策略的回测结果"],
  ["data", "Data", "获取行情报价和历史数据"],
  ["muzhi", "Muzhi", "阅读工程实践，学习搭建 Agent"],
].map(([id,name,task]) => {
  const product = allProducts.find(item => item.id === id);
  if (!product) throw new Error(`产品目录缺少 ${id}`);
  return { ...product, name, task };
});
const faq = [
  ["我应该从哪个产品开始？","整理个人工作从 WorkOS 开始。需要委托多步任务时打开 Agent。需要直接操作本机代码时，下载 ZMZAI Code。"],
  ["产品之间会自动共享我的项目吗？","工作流示例展示了在不同产品中的操作。你可以自行选择要带到下一步的内容，本地代码需要在 ZMZAI Code 中打开。"],
  ["我可以在自己的应用里接入模型吗？","可以。在 Relay 获取 API Key，按照接口文档配置兼容 OpenAI 的客户端。额度、计费和模型可用性以账户页面为准。"],
  ["桌面端支持哪些设备？","目前提供适用于 Apple Silicon Mac 的调试版，尚未完成 Apple Developer ID 签名和公证。请先阅读下载页的安装说明。"],
];

export default function HomePage() {
  return (
    <div className="orbit">
      <section className="orbit-hero">
        <div className="orbit-copy">
          <h1>把一个想法，<br/>做成能用的产品<span>。</span></h1>
          <p>在 WorkOS 理清需求，用 Agent 拆解任务，<br/>再用 ZMZAI Code 写代码、跑测试。</p>
          <div><a href="#products">选择产品　↓</a><a href="#workflow">查看任务示例　↗</a></div>
        </div>
        <div className="orbit-art" aria-hidden="true"/>
      </section>
      <div className="orbit-index">
        {products.slice(0,3).map(({id,name,task,href}) => <a key={id} href={href}>
          <strong>{name}<span>↗</span></strong><p>{task}</p>
        </a>)}
      </div>
      <TaskStory/>
      <section id="products" className="orbit-section">
        <span className="orbit-kicker">产品目录</span><h2>你今天想做什么？</h2>
        {products.map(({id,name,task,href,status}) => {
          return <a className="orbit-product" key={id} href={href}>
            <strong>{name}</strong><span>{task}</span><small>{status === "building" ? "内测 " : ""}↗</small>
          </a>;
        })}
      </section>
      <section id="faq" className="orbit-section">
        <span className="orbit-kicker">常见问题</span><h2>开始使用之前</h2>
        {faq.map(([q,a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        <div className="orbit-links">
          <a href={auth+"/register"}>注册账号 ↗</a>
          <a href="https://relay.zmzai.cloud/docs">接口文档 ↗</a>
          <a href="https://lectern.zmzai.cloud/download.html">下载 ZMZAI Code ↗</a>
        </div>
      </section>
    </div>
  );
}
