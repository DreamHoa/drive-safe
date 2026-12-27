// This panel must also work when the game module or its fleet data fails.
const el = id => document.getElementById(id);
export function failed(stage, error) {
  console.error(stage, error);
  el('load').hidden = false;
  el('l-track').hidden = true;
  el('l-msg').textContent = stage;
  el('l-detail').textContent = String(error?.message || error || '请重新加载').slice(0, 350);
  el('l-actions').hidden = false;
  el('l-retry').onclick = () => location.reload();
  const url = new URL(location.href);
  el('l-lite').hidden = url.searchParams.get('lite') === '1';
  el('l-lite').onclick = () => {
    url.searchParams.set('lite', '1');
    location.assign(url);
  };
}
