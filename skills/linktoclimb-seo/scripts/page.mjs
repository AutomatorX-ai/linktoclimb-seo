// The page the browser shows after sign-in. It is served from this computer, so everything is inline.
const LOGO = `<svg class="logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1048.79 161.5" role="img" aria-label="LinkToClimb"><g transform="translate(86.145 75.355) scale(1.952) rotate(45)" fill="none" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path stroke="#0F855F" d="M-22.5 2V20a22.5 22.5 0 0 0 45 0V2"/><path stroke="#F0921C" d="M0 20V-44M-19 -25L0 -44L19 -25"/></g><path fill="#0B3B2E" d="M221.5 130.75L221.5 30.75L241.93 30.75L241.93 112.04L286.5 112.04L286.5 130.75ZM300.79 130.75L300.79 59.61L320.36 59.61L320.36 130.75ZM310.64 52.04Q305.36 52.04 301.86 48.68Q298.36 45.32 298.36 39.89Q298.36 34.46 301.86 31.11Q305.36 27.75 310.64 27.75Q315.93 27.75 319.43 31.11Q322.93 34.46 322.93 39.89Q322.93 45.32 319.43 48.68Q315.93 52.04 310.64 52.04ZM340.93 130.75L340.93 59.61L360.21 59.61L360.21 68.32L362.93 68.32Q364.5 64.89 369.07 61.75Q373.64 58.61 382.93 58.61Q391.36 58.61 397.5 62.46Q403.64 66.32 407 73.04Q410.36 79.75 410.36 88.46L410.36 130.75L390.79 130.75L390.79 90.04Q390.79 82.61 387.14 78.82Q383.5 75.04 376.64 75.04Q368.79 75.04 364.64 80.25Q360.5 85.46 360.5 94.46L360.5 130.75ZM430.5 130.75L430.5 30.75L450.07 30.75L450.07 85.18L452.79 85.18L474.21 59.61L499.5 59.61L468.21 94.04L500.64 130.75L475.64 130.75L452.79 103.18L450.07 103.18L450.07 130.75ZM535.5 130.75L535.5 49.46L507.07 49.46L507.07 30.75L584.5 30.75L584.5 49.46L556.07 49.46L556.07 130.75ZM619.64 132.75Q609.07 132.75 600.57 128.54Q592.07 124.32 587.14 116.11Q582.21 107.89 582.21 96.32L582.21 94.04Q582.21 82.46 587.14 74.32Q592.07 66.18 600.57 61.89Q609.07 57.61 619.64 57.61Q630.21 57.61 638.79 61.89Q647.36 66.18 652.29 74.32Q657.21 82.46 657.21 94.04L657.21 96.32Q657.21 107.89 652.29 116.11Q647.36 124.32 638.79 128.54Q630.21 132.75 619.64 132.75ZM619.64 115.32Q627.21 115.32 632.36 110.39Q637.5 105.46 637.5 95.89L637.5 94.46Q637.5 84.89 632.5 79.96Q627.5 75.04 619.64 75.04Q612.07 75.04 606.93 79.96Q601.79 84.89 601.79 94.46L601.79 95.89Q601.79 105.46 606.93 110.39Q612.07 115.32 619.64 115.32ZM712.21 132.75Q693.36 132.75 682.5 122.39Q671.64 112.04 671.64 92.89L671.64 68.61Q671.64 49.46 682.5 39.11Q693.36 28.75 712.21 28.75Q730.79 28.75 741 38.89Q751.21 49.04 751.21 66.75L751.21 67.61L730.93 67.61L730.93 66.04Q730.93 57.75 726.29 52.39Q721.64 47.04 712.21 47.04Q702.79 47.04 697.43 52.82Q692.07 58.61 692.07 68.32L692.07 93.18Q692.07 102.75 697.43 108.61Q702.79 114.46 712.21 114.46Q721.64 114.46 726.29 108.96Q730.93 103.46 730.93 95.46L730.93 92.75L751.21 92.75L751.21 94.75Q751.21 112.46 741 122.61Q730.79 132.75 712.21 132.75ZM767.93 130.75L767.93 30.75L787.5 30.75L787.5 130.75ZM808.07 130.75L808.07 59.61L827.64 59.61L827.64 130.75ZM817.93 52.04Q812.64 52.04 809.14 48.68Q805.64 45.32 805.64 39.89Q805.64 34.46 809.14 31.11Q812.64 27.75 817.93 27.75Q823.21 27.75 826.71 31.11Q830.21 34.46 830.21 39.89Q830.21 45.32 826.71 48.68Q823.21 52.04 817.93 52.04ZM848.21 130.75L848.21 59.61L867.5 59.61L867.5 67.18L870.21 67.18Q872.07 63.61 876.29 61.11Q880.5 58.61 887.21 58.61Q894.64 58.61 899.07 61.32Q903.5 64.04 905.93 68.61L908.79 68.61Q911.21 64.32 915.5 61.46Q919.79 58.61 927.64 58.61Q934.21 58.61 939.57 61.32Q944.93 64.04 948.14 69.75Q951.36 75.46 951.36 84.32L951.36 130.75L931.79 130.75L931.79 85.75Q931.79 80.18 929.07 77.54Q926.36 74.89 921.36 74.89Q915.5 74.89 912.57 78.54Q909.64 82.18 909.64 88.89L909.64 130.75L889.93 130.75L889.93 85.75Q889.93 80.18 887.21 77.54Q884.5 74.89 879.5 74.89Q873.79 74.89 870.79 78.54Q867.79 82.18 867.79 88.89L867.79 130.75ZM1014.93 132.75Q1005.79 132.75 1000.86 129.68Q995.93 126.61 993.5 122.89L990.79 122.89L990.79 130.75L971.5 130.75L971.5 30.75L991.07 30.75L991.07 67.04L993.79 67.04Q995.36 64.75 997.86 62.61Q1000.36 60.46 1004.57 59.04Q1008.79 57.61 1014.93 57.61Q1023.36 57.61 1030.64 61.82Q1037.93 66.04 1042.36 74.18Q1046.79 82.32 1046.79 94.04L1046.79 96.32Q1046.79 108.04 1042.36 116.18Q1037.93 124.32 1030.71 128.54Q1023.5 132.75 1014.93 132.75ZM1008.93 115.61Q1016.64 115.61 1021.93 110.68Q1027.21 105.75 1027.21 95.89L1027.21 94.46Q1027.21 84.75 1022 79.75Q1016.79 74.75 1008.93 74.75Q1001.21 74.75 996 79.75Q990.79 84.75 990.79 94.46L990.79 95.89Q990.79 105.75 996 110.68Q1001.21 115.61 1008.93 115.61Z"/></svg>`;
const ICON = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A//www.w3.org/2000/svg%22%20viewBox%3D%220%200%20512%20512%22%20role%3D%22img%22%20aria-label%3D%22LinkToClimb%22%3E%3Cg%20transform%3D%22translate%28273.105%20238.895%29%20scale%286.187%29%20rotate%2845%29%22%20fill%3D%22none%22%20stroke-width%3D%2215%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20stroke%3D%22%230F855F%22%20d%3D%22M-22.5%202V20a22.5%2022.5%200%200%200%2045%200V2%22/%3E%3Cpath%20stroke%3D%22%23F0921C%22%20d%3D%22M0%2020V-44M-19%20-25L0%20-44L19%20-25%22/%3E%3C/g%3E%3C/svg%3E";
const STYLE = `
body{margin:0;min-height:100vh;display:grid;place-items:center;overflow-x:hidden;background:#f7f6f2;color:#5b635f;font:1.125rem/1.55 system-ui,sans-serif;text-align:center}
main{box-sizing:border-box;width:min(42rem,calc(100% - 2rem));padding:2.5rem 1.5rem;background:#fff;border:1px solid #e4e2da;border-radius:20px;box-shadow:0 10px 30px #0b3b2e12}
.logo{display:block;width:min(17rem,80%);margin:0 auto}
h1{margin:1.5rem 0 .5rem;font-size:clamp(1.75rem,6vw,2.75rem);line-height:1.2;color:#052e22}
p{max-width:28rem;margin:0 auto;text-wrap:balance}
.done{position:relative;width:12rem;height:7.5rem;margin:1.75rem auto 0}
.done svg{display:block;width:100%;height:100%;overflow:visible}
.done i{position:absolute;left:50%;top:50%;width:8px;height:14px;border-radius:2px;opacity:0;animation:burst 1.6s cubic-bezier(.15,.7,.4,1) forwards}
.check{animation:pop .5s cubic-bezier(.3,1.6,.5,1) both;transform-origin:96px 60px}
@keyframes pop{from{transform:scale(.4);opacity:0}}
@keyframes burst{0%{opacity:1;transform:translate(-50%,-50%)}70%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) rotate(var(--r))}}
@media (prefers-reduced-motion:reduce){.check{animation:none}.done i{display:none}}
`;

const star = (x, y, size, color) =>
  `<path fill="${color}" transform="translate(${x} ${y}) scale(${size})" d="M0-10C1.5-3.5 3.5-1.5 10 0 3.5 1.5 1.5 3.5 0 10-1.5 3.5-3.5 1.5-10 0-3.5-1.5-1.5-3.5 0-10Z"/>`;

const CHECK =
  `<svg viewBox="0 0 192 120" aria-hidden="true">` +
  `<g class="check"><circle cx="96" cy="60" r="60" fill="#e3f6ea"/><circle cx="96" cy="60" r="48" fill="#079455"/>` +
  `<path d="M73 62l16 16 32-35" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>` +
  star(14, 33, 1.1, "#f5a623") + star(7, 68, 0.65, "#0b6b47") + star(172, 37, 0.65, "#0b6b47") + star(181, 75, 1, "#f5a623") +
  `</svg>`;

// One burst from behind the check mark, spread evenly around it.
const CONFETTI = Array.from({ length: 36 }, (_, n) => {
  const angle = (n / 36) * 2 * Math.PI;
  const reach = 130 + ((n * 53) % 140);
  const color = ["#079455", "#f5a623", "#0b3b2e", "#7fd1a6"][n % 4];
  const x = Math.round(Math.cos(angle) * reach);
  const y = Math.round(Math.sin(angle) * reach);
  return `<i style="--x:${x}px;--y:${y}px;--r:${(n * 97) % 720}deg;background:${color};animation-delay:${(n % 3) * 60}ms"></i>`;
}).join("");

export const page = (title, text, { success = false } = {}) =>
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title><link rel="icon" href="${ICON}"><style>${STYLE}</style><body><main>${LOGO}${success ? `<div class="done">${CHECK}${CONFETTI}</div>` : ""}<h1>${title}</h1><p>${text}</p></main>`;
