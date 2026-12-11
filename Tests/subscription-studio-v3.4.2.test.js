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

function mockSurge(settings = {}) {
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
            callback(upstream.error, { status: upstream.status ?? 200 }, upstream.body);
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
