// The page starts here. Says what went wrong when the game cannot start, also when main.js itself does not arrive.
const $ = (id) => document.getElementById(id);
export const NO3D = '这个浏览器没能启动 3D 画面。请换用新版 Chrome 或 Edge，并确认已开启硬件加速。';
const LOST = '有文件没下载下来。请检查网络，再重新加载。';
export function failed(error, why = '启动时出错了，请重新加载。') { // why: what to say unless a download failed
  console.error(error); $('l-msg').textContent = error?.file ? LOST : why;
  $('l-detail').textContent = (error?.file ? `没收到：${error.file}` : why === LOST ? `没收到：${/js\/[\w/.-]+/.exec(error?.message)?.[0] ?? '程序文件'}` : error?.message || '').slice(0, 200); $('l-track').hidden = true; $('l-retry').hidden = false; $('l-retry').onclick = () => location.reload();
}
import('./main.js').catch((e) => failed(e, e instanceof SyntaxError ? NO3D : e instanceof TypeError ? LOST : undefined)); // a browser too old for the game cannot read it; a file that did not arrive is a TypeError
