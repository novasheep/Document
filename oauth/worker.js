/**
 * GitHub OAuth 令牌交换服务（Cloudflare Worker）
 *
 * 为什么需要它：GitHub 的 /login/oauth/access_token 不返回 CORS 头，
 * 浏览器里的静态站点拿不到结果；把 client_secret 写进前端又会泄露。
 * 所以用这个只有几十行的 Worker 代收一次请求：它持有机密，前端只拿 token。
 *
 * 部署方式见同目录 README.md。
 */

const TOKEN_URL = 'https://github.com/login/oauth/access_token';

function corsHeaders(origin) {
  return {
    'Access-Control-Allow-Origin': origin || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin'
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign({ 'Content-Type': 'application/json; charset=utf-8' }, headers)
  });
}

export default {
  async fetch(request, env) {
    const allowed = env.ALLOWED_ORIGIN || '*';
    const origin = request.headers.get('Origin') || '';
    // 只允许站点自己的来源，避免被别的网站当成免费换令牌的通道。
    // ALLOWED_ORIGIN 未配置时退回 '*'（便于本地调试，生产环境应显式配置）。
    const allowOrigin = allowed === '*' ? '*' : (origin === allowed ? allowed : 'null');
    const headers = corsHeaders(allowOrigin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }
    if (request.method !== 'POST') {
      return json({ error: 'method_not_allowed' }, 405, headers);
    }

    // 前端可能发 JSON，也可能发表单（application/x-www-form-urlencoded）。
    // 两种都接，避免前后端协议不一致导致 invalid_json。
    let payload = {};
    const contentType = (request.headers.get('Content-Type') || '').toLowerCase();
    try {
      if (contentType.indexOf('application/json') !== -1) {
        payload = await request.json();
      } else {
        const form = await request.formData();
        payload = {};
        for (const [key, value] of form.entries()) {
          payload[key] = typeof value === 'string' ? value : '';
        }
      }
    } catch (e) {
      return json({ error: 'invalid_body' }, 400, headers);
    }

    const code = String(payload.code || '');
    const redirectUri = String(payload.redirect_uri || '');
    const clientId = String(payload.client_id || env.GITHUB_CLIENT_ID || '');
    const verifier = payload.code_verifier ? String(payload.code_verifier) : '';

    if (!code) return json({ error: 'missing_code' }, 400, headers);
    if (!clientId) return json({ error: 'missing_client_id' }, 400, headers);

    const body = new URLSearchParams({
      client_id: clientId,
      code: code,
      redirect_uri: redirectUri
    });
    // 有 secret 就用 secret（更稳妥）；只配了 Client ID 时走 PKCE
    if (env.GITHUB_CLIENT_SECRET) body.set('client_secret', env.GITHUB_CLIENT_SECRET);
    if (verifier) body.set('code_verifier', verifier);

    const resp = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });

    const data = await resp.json().catch(() => ({}));
    // 只把前端需要的字段返回，避免把多余信息带出去
    return json(
      data.access_token
        ? { access_token: data.access_token, token_type: data.token_type, scope: data.scope }
        : { error: data.error || 'exchange_failed', error_description: data.error_description || '' },
      resp.status,
      headers
    );
  }
};
