'use strict';

const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const scriptPath = '../Scripts/subscription-studio-v3.4.js';
const { convertText } = require(scriptPath);
const script = new vm.Script(readFileSync(join(__dirname, scriptPath), 'utf8'));
const sourceKey = 'surge-subconverter-source-url-v1';
const outputKey = 'surge-subconverter-output-v1';
const statusKey = 'surge-subconverter-status-v1';
const logsKey = 'surge-subconverter-logs-v1';
const sourceUrl = 'https://synthetic-provider.invalid/sub?token=fake-token';
const agents = ['FlClash/0.8.93', 'Shadowrocket/2.2.80', 'v2rayN/7.13.0', undefined];
const id = '00000000-0000-4000-8000-000000000001';
const password = Buffer.alloc(32, 1).toString('base64');
const publicKey = Buffer.alloc(32, 2).toString('base64url');
const realityURI = `vless://${id}@reality.invalid:443?security=reality&pbk=${publicKey}&sid=000001&flow=xtls-rprx-vision&fp=safari#Reality`;
const ssURI = 'ss://' + Buffer.from('aes-128-gcm:fake-pass').toString('base64') + '@ss.invalid:8388#SS';
const anyURI = 'anytls://fake-pass@any.invalid:443?sni=front.invalid#AnyTLS';
const oldOutput = 'Old = ss, old.invalid, 443, encrypt-method=aes-128-gcm, password=fake';

globalThis.$persistentStore = { read: () => '6.0' };

const block = [
  'mode: rule',
  'proxies:',
  ...Array.from({ length: 48 }, (_, i) => [
    `  - name: '🇭🇰 香港 SS ${i + 1}'`,
    '    type: ss',
    '    server: ss.invalid',
    '    port: 8388',
    '    cipher: 2022-blake3-aes-256-gcm',
    `    password: ${password}:${password}`,
    `    udp: ${i % 2 === 0}`,
    '    ip-version: ipv4-prefer',
  ].join('\n')),
  ...Array.from({ length: 53 }, (_, i) => [
    `  - name: 🇯🇵 日本 AnyTLS ${i + 1}`,
    '    type: anytls',
    '    server: any.invalid',
    '    port: "443"',
    '    password: "fake,#password" # trailing comment',
    '    sni: front.invalid',
    '    alpn:',
    '      - h2',
    "      - 'http/1.1'",
    '    skip-cert-verify: true',
  ].join('\n')),
  ...Array.from({ length: 11 }, (_, i) => [
    `  - name: "🇺🇸 美国 Reality ${i + 1}"`,
    '    type: vless',
    '    server: reality.invalid',
    '    port: 443',
    `    uuid: ${id}`,
    '    tls: true',
    '    network: tcp',
    '    servername: front.invalid',
    '    flow: xtls-rprx-vision',
    `    client-fingerprint: ${i % 2 === 0 ? 'safari' : 'ios'}`,
    '    reality-opts:',
    `      public-key: ${publicKey}`,
    '      short-id: 000001',
  ].join('\n')),
  'proxy-groups:',
  '  - name: Group',
  '    proxies:',
  '      - {name: Ignore Group, type: ss}',
  'rules:',
  '  - MATCH,Group',
].join('\n');

const flow = [
  'proxies:',
  `- {name: '🇭🇰 香港 ''SS'', #2', type: ss, server: 2001:db8::1, port: 8388, cipher: aes-128-gcm, password: 000007, udp: false, ip-version: ipv6}`,
  '- {"name":"AnyTLS 1", "type":"anytls", "server":"any.invalid", "port":443, "password":"fake-pass", "alpn":["h2","http/1.1"]}',
  '- {name: AnyTLS 2, type: anytls, server: any.invalid, port: 443, password: "fake \\"quote\\" # secret", servername: front.invalid}',
  `- {name: Reality, type: vless, server: reality.invalid, port: 443, uuid: ${id}, tls: true, client-fingerprint: ios, flow: xtls-rprx-vision, reality-opts: {public-key: ${publicKey}, short-id: "000001"}}`,
  `- {name: 香港 🎈 WS, type: vless, server: ws.invalid, port: 443, uuid: ${id}, tls: true, network: ws, ws-opts: {path: '/hello,world', headers: {Host: front.invalid, X-Test: fake}}, alpn: [h2, http/1.1]}`,
  '- {name: Trojan, type: trojan, server: tj.invalid, port: 443, password: fake, sni: front.invalid, skip-cert-verify: true}',
  '- {name: SS2, type: ss, server: ss.invalid, port: 8388, cipher: aes-128-gcm, password: "fake", udp: true}',
  'proxy-groups: [{name: Group, type: select, proxies: [Reality]}]',
].join('\n');

test('block YAML exports all 112 nodes and preserves Reality and Vision fields', () => {
  const result = convertText(block);
  assert.deepEqual([result.total, result.ss, result.anytls, result.vless, result.other], [112, 48, 53, 11, 0]);
  const lines = result.output.split('\n');
  assert.match(lines[0], /^🇭🇰 香港 SS 1 = ss, ss\.invalid, 8388, encrypt-method=2022-blake3-aes-256-gcm/);
  assert.ok(lines[0].includes(`password=${password}:${password}`));
  assert.match(lines[0], /udp-relay=true.*ip-version=prefer-v4|ip-version=prefer-v4.*udp-relay=true/);
  assert.doesNotMatch(lines[1], /udp-relay=true/);
  assert.match(lines[48], /password="fake,#password".*sni=front\.invalid.*alpn="h2,http\/1\.1".*skip-cert-verify=true/);
  const realities = lines.filter(line => line.includes(' = vless,'));
  assert.equal(realities.length, 11);
  for (const line of realities) {
    assert.ok(line.includes(`reality-public-key=${publicKey}`));
    assert.match(line, /reality-short-id=000001/);
    assert.match(line, /flow=xtls-rprx-vision/);
    assert.doesNotMatch(line, /client-fingerprint/);
  }
  assert.doesNotMatch(result.output, /Ignore Group|MATCH,Group/);
});

test('flow YAML preserves punctuation, quoted values and nested WS settings', () => {
  const result = convertText(flow);
  assert.deepEqual([result.total, result.ss, result.anytls, result.vless, result.other], [7, 2, 2, 2, 1]);
  assert.match(result.output, /^🇭🇰 香港 'SS', #2 = ss, 2001:db8::1, 8388,.*password=000007.*ip-version=v6-only/);
  assert.match(result.output, /AnyTLS 1 = anytls,.*alpn="h2,http\/1\.1"/);
  assert.match(result.output, /AnyTLS 2 = anytls,.*password="fake \\"quote\\" # secret".*sni=front\.invalid/);
  assert.match(result.output, /Reality = vless,.*reality-short-id=000001.*flow=xtls-rprx-vision/);
  assert.match(result.output, /香港 🎈 WS = vless,.*ws-path="\/hello,world".*ws-headers=Host:front\.invalid\|X-Test:fake/);
  assert.match(result.output, /Trojan = trojan,.*sni=front\.invalid.*skip-cert-verify=true/);
  assert.doesNotMatch(result.output, /client-fingerprint/);
});

test('only the root proxies section is read, including an indentless block ALPN list', () => {
  const result = convertText([
    'proxy-groups:',
    '  - name: Before',
    '    proxies: [DIRECT]',
    'proxies:',
    '- name: 中文',
    '  type: anytls',
    '  server: any.invalid',
    '  port: 443',
    '  password: fake',
    '  alpn:',
    '  - h2',
    '  - http/1.1',
    'rules:',
    '  - this is outside proxies',
  ].join('\n'));
  assert.equal(result.total, 1);
  assert.match(result.output, /alpn="h2,http\/1\.1"/);
});

test('strict mode retains a Safari Reality URI on Surge 6.0', () => {
  const result = convertText([ssURI, realityURI].join('\n'));
  assert.equal(result.total, 2);
  assert.equal(result.vless, 1);
  assert.match(result.output, /Reality = vless,.*flow=xtls-rprx-vision/);
  assert.doesNotMatch(result.output, /client-fingerprint/);
});

function mockSurge(settings = {}, now = Date.now()) {
  const requests = [];
  const memory = {
    [sourceKey]: sourceUrl,
    [outputKey]: oldOutput,
    [statusKey]: JSON.stringify({ total: 1, ss: 1 }),
    ...settings,
  };
  async function request(path, method = 'GET', responses = []) {
    requests.length = 0;
    let pending = false;
    let done;
    const completion = new Promise(resolve => { done = resolve; });
    script.runInNewContext({
      Date: class extends Date {
        constructor(...args) { super(...(args.length ? args : [now])); }
        static now() { return now; }
      },
      $request: { url: 'http://surge-converter.test' + path, method },
      $httpClient: {
        get(options, callback) {
          assert.equal(pending, false, 'HTTP requests must run serially');
          assert.equal(options.url, sourceUrl);
          const upstream = responses[requests.length];
          assert.ok(upstream, 'unexpected mock HTTP request');
          requests.push(options);
          pending = true;
          queueMicrotask(() => {
            pending = false;
            now += upstream.elapsed ?? 1;
            callback(upstream.error, upstream.error ? undefined : { status: upstream.status ?? 200 }, upstream.body);
          });
        },
      },
      $persistentStore: {
        read: key => memory[key],
        write: (value, key) => { memory[key] = value; return true; },
      },
      $done: result => { done(result.response); },
    });
    return completion;
  }
  return { memory, request, requests };
}

test('refresh picks the largest successful response, records safe metadata and preserves it on failure', async () => {
  const { memory, request, requests } = mockSurge();
  let result = await request('/api/convert', 'POST', [
    { body: ssURI }, { body: block }, { status: 503 }, { body: anyURI },
  ]);
  assert.equal(result.status, 200);
  assert.deepEqual(requests.map(options => options.headers?.['User-Agent']), agents);
  assert.ok(requests.every(options => options.timeout > 0));
  const moduleText = readFileSync(join(__dirname, '../Modules/subscription-converter.sgmodule'), 'utf8');
  const scriptTimeout = Number(moduleText.match(/主服务[^\n]*timeout=(\d+)/)[1]);
  assert.ok(requests.reduce((total, options) => total + options.timeout, 0) < scriptTimeout);
  assert.deepEqual(JSON.parse(result.body), JSON.parse((await request('/api/status')).body));
  const status = JSON.parse(result.body);
  assert.deepEqual([status.total, status.source_format, status.source_ua], [112, 'yaml', 'Shadowrocket/2.2.80']);
  assert.doesNotMatch(result.body, /synthetic-provider\.invalid|reality\.invalid|fake-token|fake,#password/);
  assert.doesNotMatch(memory[statusKey], /synthetic-provider\.invalid|reality\.invalid|fake-token|fake,#password/);
  const cache = memory[outputKey];
  const saved = memory[statusKey];
  assert.equal(cache.split('\n').length, 112);

  const fail = [{ status: 403 }, { body: '<html>mock</html>' }, { error: 'mock network error' }, { body: '' }];
  result = await request('/api/convert', 'POST', fail);
  assert.equal(requests.length, 4);
  assert.equal(result.status, 502);
  assert.equal(JSON.parse(result.body).stale_cache, true);
  assert.equal(memory[outputKey], cache);
  assert.equal(memory[statusKey], saved);
  result = await request('/subscription', 'GET', fail);
  assert.equal(result.status, 200);
  assert.equal(result.headers['X-Surge-Subscription-Stale'], '1');
  assert.equal(result.body, cache);
  assert.equal(JSON.parse((await request('/api/status')).body).source_ua, 'Shadowrocket/2.2.80');
});

test('refresh can select the default request and labels Base64 subscriptions', async () => {
  const { request } = mockSurge();
  const result = await request('/api/convert', 'POST', [
    { status: 502 }, { body: 'proxies: []' }, { body: ssURI },
    { body: Buffer.from([ssURI, anyURI].join('\n')).toString('base64') },
  ]);
  assert.equal(result.status, 200);
  const status = JSON.parse(result.body);
  assert.deepEqual([status.total, status.source_format, status.source_ua], [2, 'base64', 'default']);
});

test('the first response wins a tie and Surge 6.1 still maps YAML fingerprints', async () => {
  const { request } = mockSurge({ 'surge-subconverter-compat-v1': '6.1' });
  const inline = 'proxies: [' + flow.split('\n').find(line => line.includes('name: Reality')).slice(2) + ']';
  const result = await request('/subscription', 'GET', [
    { body: inline }, { body: ssURI }, { body: anyURI }, { body: oldOutput },
  ]);
  assert.equal(result.status, 200);
  assert.equal(result.headers['X-Surge-Subscription-Studio'], '3.4.3');
  assert.match(result.body, /^Reality = vless,.*client-fingerprint=apple-26/);
  const status = JSON.parse((await request('/api/status')).body);
  assert.deepEqual([status.total, status.source_format, status.source_ua], [1, 'yaml', 'FlClash/0.8.93']);
});

test('original URI, Base64 and native Surge formats still convert', () => {
  const vmess = Buffer.from(JSON.stringify({ ps: 'VMess', add: 'vm.invalid', port: 443, id, aid: 0 })).toString('base64');
  const links = [
    ssURI, anyURI, 'trojan://fake-pass@trojan.invalid:443#Trojan', 'hy2://fake-pass@hy.invalid:443#HY2',
    `tuic://${id}:fake-pass@tuic.invalid:443#TUIC`, 'vmess://' + vmess,
  ].join('\n');
  const plain = convertText(links);
  assert.equal(plain.total, 6);
  assert.deepEqual(plain.output.split('\n').map(line => line.match(/ = ([^,]+),/)[1]),
    ['ss', 'anytls', 'trojan', 'hysteria2', 'tuic-v5', 'vmess']);
  assert.equal(convertText(Buffer.from(links).toString('base64')).output, plain.output);
  assert.equal(convertText('[Proxy]\n' + oldOutput + '\n[Proxy Group]\nGroup = select, Old').output, oldOutput);
});

test('YAML double quotes decode Unicode flags, short hex and single-character escapes', () => {
  const input = String.raw`proxies: [{"n\u0061me": "\U0001F1ED\U0001F1F0 \u9999\x41 \\U0001F1ED \"quote\"\/", type: anytls, server: any.invalid, port: 443, password: "\0\a\b\t\f\v\e\ \_\N\L\P"}]`;
  const { output } = convertText(input);
  assert.ok(output.startsWith('🇭🇰 香A \\U0001F1ED "quote"/ = anytls,'));
  assert.ok(output.endsWith('password="\0\x07\b\t\f\v\x1b \u00a0\u0085\u2028\u2029"'));
  const { output: name } = convertText('proxies: [{name: "a\\nb\\rc", type: anytls, server: any.invalid, port: 443, password: fake}]');
  assert.ok(name.startsWith('a b c = anytls,'));
});

test('YAML double quotes reject unknown, malformed and out-of-range escapes', () => {
  for (const escape of [String.raw`\q`, String.raw`\X41`, String.raw`\xXZ`, String.raw`\u123`, String.raw`\U00110000`]) {
    assert.throws(() => convertText('proxies:\n  - name: "' + escape + '"'), /双引号字符串格式有误/);
  }
});

test('full synthetic YAML converts 110 proxies and ignores other top-level sections', () => {
  const config = [
    'mixed-port: 7890',
    'dns:',
    '  enable: true',
    '  nameserver: [192.0.2.1]',
    'proxies:',
    ...Array.from({ length: 48 }, (_, i) => [
      String.raw`  - name: "\U0001F1ED\U0001F1F0 SS ${i}"`,
      '    type: ss', '    server: ss.invalid', '    port: 8388', '    cipher: aes-128-gcm', '    password: fake',
    ].join('\n')),
    ...Array.from({ length: 50 }, (_, i) => [
      i < 35 ? String.raw`  - name: "\U0001F1EF\U0001F1F5 AnyTLS ${i}"` : `  - name: "🇯🇵 AnyTLS ${i}"`,
      '    type: anytls', '    server: any.invalid', '    port: 443', '    password: fake',
      '    alpn:', '      - h2',
    ].join('\n')),
    ...Array.from({ length: 12 }, (_, i) => [
      String.raw`  - name: "\U0001F1FA\U0001F1F8 VLESS ${i}"`,
      '    type: vless', '    server: reality.invalid', '    port: 443', '    uuid: ' + id,
      '    reality-opts:', '      public-key: ' + publicKey, '      short-id: 000001',
    ].join('\n')),
    'proxy-groups:',
    '  - name: Sample',
    '    proxies: [DIRECT]',
    'hosts:',
    '  some.invalid: 192.0.2.2',
    'rules:',
    ...Array.from({ length: 6500 }, (_, i) => `  - DOMAIN-SUFFIX,synthetic-rule-${i}.invalid,Sample`),
  ].join('\n');
  assert.ok(Buffer.byteLength(config) > 350000);
  const result = convertText(config);
  assert.deepEqual([result.total, result.ss, result.anytls, result.vless], [110, 48, 50, 12]);
  assert.match(result.output, /^🇭🇰 SS 0 = ss,/);
  assert.match(result.output, /^🇺🇸 VLESS 11 = vless,/m);
  assert.doesNotMatch(result.output, /192\.0\.2|DOMAIN-SUFFIX|DIRECT/);
});

test('reading logs drops expired entries from storage and keeps the three-day boundary', async () => {
  const now = Date.UTC(2026, 11, 11, 8);
  const cutoff = now - 3 * 24 * 60 * 60 * 1000;
  const legacy = time => ({ time: new Date(time).toISOString(), action: 'source_saved' });
  const expired = legacy(cutoff - 1);
  const keep = [legacy(cutoff), legacy(now)];
  const { memory, request } = mockSurge({ [logsKey]: JSON.stringify([expired, ...keep]) }, now);
  assert.deepEqual(JSON.parse((await request('/api/logs')).body).entries, keep);
  assert.deepEqual(JSON.parse(memory[logsKey]), keep);
});

test('recent legacy logs replace unknown schemes with a safe protocol label', async () => {
  const legacy = {
    time: new Date().toISOString(), action: 'refresh_error',
    issues: [{ index: 1, protocol: 'secrettoken', reason: '存在暂不支持的协议参数' }],
  };
  const { memory, request } = mockSurge({ [logsKey]: JSON.stringify([legacy]) });
  const result = await request('/api/logs');
  assert.equal(JSON.parse(result.body).entries[0].issues[0].protocol, 'unknown');
  assert.doesNotMatch(memory[logsKey], /secrettoken/);
});

test('writing logs prunes expired events and keeps the newest records within the byte cap', async () => {
  const now = Date.UTC(2026, 11, 11, 8);
  const oldTime = new Date(now - 4 * 24 * 60 * 60 * 1000).toISOString();
  const { memory, request } = mockSurge({
    [logsKey]: JSON.stringify([{ time: oldTime, action: 'source_saved' }]),
  }, now);
  const fail = Array.from({ length: 4 }, () => ({
    body: ssURI + '\n' + Array(40).fill('anytls://fake@any.invalid:invalid').join('\n'),
  }));
  for (let i = 0; i < 16; i++) {
    assert.equal((await request('/api/convert', 'POST', fail)).status, 502);
    if (i === 0) assert.equal(JSON.parse(memory[logsKey]).length, 1);
  }
  const stored = JSON.parse(memory[logsKey]);
  assert.ok(Buffer.byteLength(memory[logsKey]) <= 26000);
  assert.ok(stored.length > 1 && stored.length < 16);
  const retainedTimes = Array.from({ length: stored.length }, (_, i) =>
    new Date(now + 4 * (17 - stored.length + i)).toISOString());
  assert.deepEqual(stored.map(entry => entry.time), retainedTimes);
  assert.ok(stored.every(entry => entry.attempts.length === 4));
});

test('successful refresh logs every UA and the selected protocol counts and elapsed time', async () => {
  const { request } = mockSurge();
  const links = [realityURI, ssURI, anyURI, 'trojan://fake-pass@tj.invalid:443#Trojan',
    'hy2://fake-pass@hy.invalid:443#HY2'];
  const selected = links.join('\n') + '\n原生 🎈 = socks5, sock.invalid, 1080';
  const blocked = '<html>禁止访问</html>';
  const result = await request('/api/convert', 'POST', [
    { body: ssURI, elapsed: 7 }, { body: selected, elapsed: 20 },
    { status: 403, body: blocked, elapsed: 9 }, { body: anyURI, elapsed: 10 },
  ]);
  assert.equal(result.status, 200);
  const { entries } = JSON.parse((await request('/api/logs')).body);
  assert.equal(entries.length, 1);
  const [entry] = entries;
  assert.deepEqual([entry.action, entry.mode, entry.source_ua, entry.source_format, entry.total, entry.elapsed],
    ['refresh_ok', 'manual', 'Shadowrocket/2.2.80', 'uri', 6, 46]);
  assert.deepEqual(entry.protocols, { ss: 1, anytls: 1, vless: 1, trojan: 1, hysteria2: 1, socks5: 1 });
  assert.deepEqual(entry.attempts.map(a => [a.ua, a.http_status, a.bytes, a.format, a.elapsed]), [
    ['FlClash/0.8.93', 200, Buffer.byteLength(ssURI), 'uri', 7],
    ['Shadowrocket/2.2.80', 200, Buffer.byteLength(selected), 'uri', 20],
    ['v2rayN/7.13.0', 403, Buffer.byteLength(blocked), 'html', 9],
    ['default', 200, Buffer.byteLength(anyURI), 'uri', 10],
  ]);
  assert.deepEqual(entry.attempts.map(a => a.total), [1, 6, undefined, 1]);
  assert.deepEqual(entry.attempts[1].protocols, entry.protocols);
  assert.deepEqual(entry.attempts[0].protocols, { ss: 1 });
  assert.deepEqual(entry.attempts[3].protocols, { anytls: 1 });
  assert.match(entry.attempts[2].error, /HTTP 403/);
});

test('failed policy refresh logs specific sanitized errors and keeps the cache event', async () => {
  const { memory, request } = mockSurge();
  const malformed = String.raw`proxies: [{name: "\q fake-password", server: node.invalid, uuid: ${id}}]`;
  const unsupported = 'secrettoken://fake-password@node.invalid:443\n' + ssURI;
  const badTransport = 'proxies: [{name: Invalid, type: vless, server: node.invalid, port: 443, uuid: ' + id
    + ', network: "fake-password@node.invalid"}]';
  const result = await request('/subscription', 'GET', [
    { error: 'could not reach ' + sourceUrl, elapsed: 30 }, { body: malformed, elapsed: 10 },
    { body: unsupported, elapsed: 20 }, { body: badTransport, elapsed: 15 },
  ]);
  assert.equal(result.headers['X-Surge-Subscription-Stale'], '1');
  assert.equal(result.body, oldOutput);
  const { entries } = JSON.parse((await request('/api/logs')).body);
  const [failed, fallback] = entries;
  assert.equal(entries.length, 2);
  assert.deepEqual([failed.action, failed.mode, failed.elapsed, fallback.action],
    ['refresh_error', 'policy', 75, 'cache_used']);
  assert.deepEqual(failed.attempts.map(a => [a.ua, a.http_status, a.bytes, a.format, a.elapsed]), [
    ['FlClash/0.8.93', null, 0, 'empty', 30],
    ['Shadowrocket/2.2.80', 200, Buffer.byteLength(malformed), 'yaml', 10],
    ['v2rayN/7.13.0', 200, Buffer.byteLength(unsupported), 'uri', 20],
    ['default', 200, Buffer.byteLength(badTransport), 'yaml', 15],
  ]);
  assert.match(failed.attempts[0].error, /网络错误/);
  assert.match(failed.attempts[1].error, /YAML\/Clash 双引号字符串格式有误/);
  assert.match(failed.attempts[2].error, /第 1 行（unknown）/);
  assert.match(failed.attempts[3].error, /不支持的传输类型/);
  for (const entry of [JSON.stringify(entries), memory[logsKey]]) {
    for (const secret of [sourceUrl, 'synthetic-provider.invalid', 'fake-token', 'fake-password', 'node.invalid', id, 'secrettoken']) {
      assert.ok(!entry.includes(secret));
    }
  }
});

test('a policy refresh without a source logs the failure with zero UA attempts', async () => {
  const { request } = mockSurge({ [sourceKey]: '' });
  const result = await request('/subscription');
  assert.equal(result.headers['X-Surge-Source-Missing'], '1');
  const { entries } = JSON.parse((await request('/api/logs')).body);
  assert.equal(entries.length, 2);
  assert.deepEqual([entries[0].action, entries[0].issue_type, entries[0].attempts, entries[1].action],
    ['refresh_error', 'not_configured', [], 'cache_used']);
});
