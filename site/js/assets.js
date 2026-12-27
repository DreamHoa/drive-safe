// Keep the first visit from sending every model and texture to the preview
// server at once. Hold a slot until the response has been decoded.
const waiting = [];
let active = 0;
export async function asset(url, load) {
  if (active < 4) active++;
  else await new Promise(resolve => waiting.push(resolve));
  try {
    for (let attempt = 0; ; attempt++) {
      try {
        return await load(attempt ? url + '?retry=' + attempt : url);
      } catch (error) {
        if (attempt === 2 || error?.status === 404) {
          const name = url.split('/').slice(-2).join('/');
          throw new Error(name + ' · ' + (error?.message || '下载或解码失败'), { cause: error });
        }
        await new Promise(resolve => setTimeout(resolve, 400 * (attempt + 1)));
      }
    }
  } finally {
    if (waiting.length) waiting.shift()();
    else active--;
  }
}
export const data = (url, format = 'json') => asset(url, async path => {
  const response = await fetch(path);
  if (!response.ok) throw Object.assign(new Error('HTTP ' + response.status), { status: response.status });
  return response[format]();
});
