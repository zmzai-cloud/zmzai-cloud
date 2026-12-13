// 固定几何只在构建时算一次，避免每次打开首页都传输整组路径。
export const dynamic = "force-static";

export function GET() {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-330 -330 660 660">
      <defs>
        <linearGradient id="filament" x1=".15" x2=".8" y1=".1" y2=".96">
          <stop stop-color="#ffae68"/><stop offset=".26" stop-color="#fff2d8"/>
          <stop offset=".53" stop-color="#ff7848"/><stop offset=".84" stop-color="#e33a12"/>
          <stop offset="1" stop-color="#ff9752"/>
        </linearGradient>
      </defs>
      ${Array.from({length: 104}, (_,i) => {
        const phase = i * Math.PI / 52;
        const path = Array.from({length: 61}, (_,j) => {
          const a = j * Math.PI / 30;
          const v = 3 * a + phase;
          const r = 173 + 85 * Math.cos(v) + 28 * Math.cos(a*3);
          const x = r * Math.cos(a);
          const y = r * Math.sin(a) * .82 + 69 * Math.sin(v);
          return [x,y];
        });
        // 每段用中点连接，避免折线在大屏上出现锯齿。
        const f = (n:number) => n.toFixed(2);
        const mid = (j:number) => path[j].map((p,k) => f((p+path[j+1][k])/2)).join(" ");
        const d = "M" + mid(59) + path.slice(0,60).map(([x,y],j) => `Q${f(x)} ${f(y)} ${mid(j)}`).join("") + "Z";
        return `<path d="${d}" stroke="url(#filament)" fill="none" strokeWidth=".95" opacity="${f(.54 + .24 * Math.cos(phase))}"/>`;
      }).join("")}
  </svg>`;
  return new Response(svg, {headers: {"Content-Type":"image/svg+xml; charset=utf-8"}});
}
