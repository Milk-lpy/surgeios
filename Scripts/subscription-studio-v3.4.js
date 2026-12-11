// Surge Subscription Studio v3.4.3 — Surge 6 multi-protocol conversion
(function(){'use strict';
var KS='surge-subconverter-source-url-v1',KO='surge-subconverter-output-v1',KT='surge-subconverter-status-v1',KU='surge-subconverter-ui-v3.4',KF='surge-subconverter-failure-v1',KL='surge-subconverter-logs-v1',KC='surge-subconverter-compat-v1',KM='surge-subconverter-mode-v1';
var UI='https://raw.githubusercontent.com/Milk-lpy/surgeios/main/Web/subscription-studio-v3.4.html';
function du(s){try{return decodeURIComponent(s)}catch(_){return s}}
function bb(x){var s=String(x||'').replace(/\s+/g,'').replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';var a='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/',o=[],i,c1,c2,c3,c4,n;for(i=0;i<s.length;i+=4){c1=a.indexOf(s[i]);c2=a.indexOf(s[i+1]);c3=s[i+2]==='='?-1:a.indexOf(s[i+2]);c4=s[i+3]==='='?-1:a.indexOf(s[i+3]);if(c1<0||c2<0||(c3<0&&s[i+2]!=='=')||(c4<0&&s[i+3]!=='='))throw Error('invalid base64');n=(c1<<18)|(c2<<12)|((c3<0?0:c3)<<6)|(c4<0?0:c4);o.push((n>>16)&255);if(c3>=0)o.push((n>>8)&255);if(c4>=0)o.push(n&255)}return o}
function utf8(b){var o='',i=0,b1,b2,b3,b4,cp;while(i<b.length){b1=b[i++];if(b1<128)o+=String.fromCharCode(b1);else if((b1&224)===192&&i<b.length){b2=b[i++];o+=String.fromCharCode(((b1&31)<<6)|(b2&63))}else if((b1&240)===224&&i+1<b.length){b2=b[i++];b3=b[i++];o+=String.fromCharCode(((b1&15)<<12)|((b2&63)<<6)|(b3&63))}else if((b1&248)===240&&i+2<b.length){b2=b[i++];b3=b[i++];b4=b[i++];cp=((b1&7)<<18)|((b2&63)<<12)|((b3&63)<<6)|(b4&63);cp-=65536;o+=String.fromCharCode(55296+(cp>>10),56320+(cp&1023))}else o+='�'}return o}
function b64(s){return utf8(bb(s))}
function clean(s){return String(s||'').replace(/^\uFEFF/,'').trim()}
function has(s){return /(^|\r?\n)\s*(ss|anytls|vless|trojan|trojan-go|hy2|hysteria2|tuic|vmess):\/\//i.test(String(s||''))}
var nativeProtocol=/^(ss|anytls|vless|trojan|vmess|hysteria2|tuic|tuic-v5|http|https|socks5|socks5-tls|snell|masque|wireguard|tailscale|ssh|trust-tunnel)$/i;
function nativeLine(s){var m=String(s||'').match(/^\s*[^#;\[\]\r\n=]+\s*=\s*([a-z0-9-]+)\s*,/i);return !!m&&nativeProtocol.test(m[1])}
function nativeLines(s){return String(s||'').split(/\r?\n/).map(function(x){return x.trim()}).filter(nativeLine)}
function looksB64(s){var t=clean(s).replace(/\s+/g,'');return t.length>=24&&t.length%4!==1&&/^[A-Za-z0-9+\/_=-]+$/.test(t)}
var yamlProxies=/^(?:proxies|"proxies"|'proxies')[ \t]*:/m;
function kind(s){var t=clean(s),h=t.slice(0,512);if(!t)return'empty';if(yamlProxies.test(t))return'yaml';if(has(t))return'uri';if(nativeLines(t).length)return'surge';if(/^<!doctype\s+html|^<html(?:\s|>)/i.test(t)||/<html(?:\s|>)/i.test(h))return'html';if(/^[\[{]/.test(t)){try{JSON.parse(t);return'json'}catch(_){}}if(/^(proxy-providers|mixed-port|socks-port|allow-lan|mode|rules)[ \t]*:/mi.test(t))return'yaml';if(looksB64(t))return'base64';return'unknown'}
function decodeSubscription(s,format){var raw=clean(s),k=format||kind(raw),d,dk;if(k==='uri'||k==='surge'||k==='yaml')return raw;if(k==='base64'){try{d=clean(b64(raw))}catch(_){throw subscriptionError('订阅内容看起来像 Base64，但解码失败')}dk=kind(d);if(dk==='uri'||dk==='surge'||dk==='yaml')return d;if(dk==='html')throw subscriptionError('Base64 解码后得到 HTML，不是节点订阅');if(dk==='json')throw subscriptionError('Base64 解码后得到 JSON，当前不支持 Clash/JSON');throw subscriptionError('Base64 解码后未发现可识别的代理节点')}if(k==='html')throw subscriptionError('订阅接口返回 HTML，可能是登录页、WAF 或验证页');if(k==='json')throw subscriptionError('订阅接口返回 JSON，当前不支持 Clash/JSON');if(k==='empty')throw subscriptionError('订阅接口返回空内容');throw subscriptionError('无法识别订阅格式')}

// Only the scalar, sequence and mapping forms used in Mihomo's proxies section.
var yamlDash=/^-(?: +|$)/;
var yamlKey=/^("(?:\\.|[^"\\])*"|'(?:''|[^'])*'|[\w.-]+)[ \t]*:/;

function yamlParts(text, flow) {
  var parts=[], closes=[], quote='', start=0, valueStart=true;
  for(var i=0;i<text.length;i++){
    var c=text[i], next=text[i+1];
    if(quote){
      if(quote==='"'&&c==='\\')i++;
      else if(c===quote){
        if(quote==="'"&&next==="'")i++;
        else quote='';
      }
      continue;
    }
    if(c==='#'&&(i===0||/\s/.test(text[i-1]))){text=text.slice(0,i);break}
    if(/\s/.test(c)||(valueStart&&c==='-'&&next===' '))continue;
    if(valueStart&&(c==='"'||c==="'")){quote=c;valueStart=false;continue}
    if(flow&&(c==='{'||c==='['))closes.push(c==='{'?'}':']');
    if(flow&&(c==='}'||c===']')&&closes.pop()!==c)throw subscriptionError('YAML/Clash 流式括号不匹配');
    if(flow&&c===','&&!closes.length){parts.push(text.slice(start,i).trim());start=i+1}
    valueStart=c==='{'||c==='['||c===','||(c===':'&&/[\s"'[{]/.test(next||''));
  }
  if(quote||closes.length)throw subscriptionError('YAML/Clash 流式括号或引号未闭合');
  return flow?parts.concat(text.slice(start).trim()):text.trimEnd();
}

function yamlPair(text, flow) {
  var match=text.match(yamlKey);
  if(!match||(!flow&&text.length>match[0].length&&!/\s/.test(text[match[0].length])))return null;
  return [yamlValue(match[1]),text.slice(match[0].length).trim()];
}

// YAML 1.2.2 §5.7 double-quoted escapes.
var yamlEscapes={'0':'\0',a:'\x07',b:'\b',t:'\t','\t':'\t',n:'\n',v:'\v',f:'\f',r:'\r',
  e:'\x1b',' ':' ','"':'"','/':'/','\\':'\\',_:'\u00a0',N:'\u0085',L:'\u2028',P:'\u2029'};

function yamlDoubleQuoted(text) {
  var message='YAML/Clash 双引号字符串格式有误';
  if(!/^"(?:[^"\\\x00-\x08\x0a-\x1f]|\\[^\r\n])*"$/.test(text))throw subscriptionError(message);
  return text.slice(1,-1).replace(/\\(?:x[\da-fA-F]{2}|u[\da-fA-F]{4}|U[\da-fA-F]{8}|[\s\S])/g,function(escape){
    var code=escape[1];
    if(escape.length>2){
      var point=parseInt(escape.slice(2),16);
      if(point<=0x10ffff)return String.fromCodePoint(point);
    }else if(Object.prototype.hasOwnProperty.call(yamlEscapes,code))return yamlEscapes[code];
    throw subscriptionError(message);
  });
}

function yamlValue(text) {
  var first=text[0], last=text.slice(-1);
  if(first==='"')return yamlDoubleQuoted(text);
  if(first==="'"){
    if(!/^'(?:''|[^'])*'$/.test(text))throw subscriptionError('YAML/Clash 单引号字符串格式有误');
    return text.slice(1,-1).replace(/''/g,"'");
  }
  if(first==='{'||first==='['){
    if(last!==(first==='{'?'}':']'))throw subscriptionError('YAML/Clash 流式括号未闭合');
    var items=yamlParts(text.slice(1,-1),true);
    if(items[items.length-1]==='')items.pop();
    if(first==='[')return items.map(yamlValue);
    var fields=Object.create(null);
    items.forEach(function(item){
      var pair=yamlPair(item,true);
      if(!pair)throw subscriptionError('YAML/Clash 流式映射格式有误');
      fields[pair[0]]=yamlValue(pair[1]);
    });
    return fields;
  }
  if(/^[&*!|>]/.test(text)||text==='<<')throw subscriptionError('YAML/Clash 暂不支持锚点、别名、标签或多行标量');
  return text; // Keep passwords and numeric-looking short IDs as written.
}

function yamlProxyRows(text) {
  var source=text.split(/\r?\n/), header=source.findIndex(function(l){return yamlProxies.test(l)});
  if(header<0)throw subscriptionError('YAML/Clash 配置缺少顶层 proxies 段');
  var inline=yamlParts(source[header].replace(yamlProxies,''),false).trim();
  if(inline){
    var entries=yamlValue(inline);
    if(!Array.isArray(entries))throw subscriptionError('YAML/Clash proxies 必须为列表');
    return entries.map(function(value){return {value:value,index:header+1}});
  }

  var lines=[], at=0;
  for(var i=header+1;i<source.length;i++){
    var raw=source[i];
    if(/^\s*(?:#|$)/.test(raw))continue;
    if(!/^\s/.test(raw)&&!yamlDash.test(raw))break;
    lines.push({text:yamlParts(raw.trimStart(),false),indent:raw.length-raw.trimStart().length,index:i+1});
  }
  if(!lines.length)return [];

  function sequence(indent) {
    var rows=[];
    while(lines[at]&&lines[at].indent===indent&&yamlDash.test(lines[at].text)){
      var row=lines[at++], dash=row.text.match(yamlDash)[0], item=row.text.slice(dash.length);
      var value=yamlPair(item,false)?mapping(indent+dash.length,item)
        : !item&&lines[at]&&lines[at].indent>indent?mapping(lines[at].indent)
        : yamlValue(item);
      rows.push({value:value,index:row.index});
    }
    return rows;
  }
  function mapping(indent, first) {
    var fields=Object.create(null);
    while(first||(lines[at]&&lines[at].indent===indent&&!yamlDash.test(lines[at].text))){
      var pair=yamlPair(first||lines[at++].text,false);
      if(!pair)throw subscriptionError('YAML/Clash 块式映射格式有误');
      first='';
      var next=lines[at], value=pair[1];
      if(value)fields[pair[0]]=yamlValue(value);
      else if(next&&next.indent>=indent&&yamlDash.test(next.text)){
        fields[pair[0]]=sequence(next.indent).map(function(row){return row.value});
      }else if(next&&next.indent>indent)fields[pair[0]]=mapping(next.indent);
      else fields[pair[0]]='';
    }
    return fields;
  }
  var rows=sequence(lines[0].indent);
  if(at!==lines.length)throw subscriptionError('YAML/Clash proxies 列表缩进有误');
  return rows;
}
function frag(u){var i=u.indexOf('#');return i<0?{body:u,name:''}:{body:u.slice(0,i),name:du(u.slice(i+1))}}
function sq(s){var i=s.indexOf('?');return i<0?{body:s,query:''}:{body:s.slice(0,i),query:s.slice(i+1)}}
function qo(q){var o={};if(!q)return o;q.split('&').forEach(function(p){if(!p)return;var i=p.indexOf('='),k=du(i<0?p:p.slice(0,i)),v=du(i<0?'':p.slice(i+1));if(!(k in o))o[k]=v});return o}
// SIP002 permits a trailing slash after the port; reject actual paths and malformed ports.
function hp(input){var s=String(input||'').trim(),h='',port='',i,e,p;if(s.slice(-1)==='/')s=s.slice(0,-1);if(s.charAt(0)==='['){e=s.indexOf(']');if(e<2||s.charAt(e+1)!==':')throw Error('invalid IPv6 host/port');h=s.slice(1,e);port=s.slice(e+2)}else{i=s.lastIndexOf(':');if(i<1)throw Error('missing host/port');h=s.slice(0,i);port=s.slice(i+1);if(h.indexOf(':')>=0)throw Error('IPv6 host must be enclosed in []')}if(!h||!(/^[0-9]{1,5}$/.test(port))||/[\/?#@\s,\[\]]/.test(h))throw Error('invalid host/port');p=Number(port);if(!Number.isInteger(p)||p<1||p>65535)throw Error('invalid host/port');return{host:h,port:p}}
function q(v){v=String(v);return /[,"\r\n]|^\s|\s$/.test(v)?'"'+v.replace(/\\/g,'\\\\').replace(/"/g,'\\"')+'"':v}
function truth(v){return /^(1|true|yes|on)$/i.test(String(v||''))}
function parseSS(uri,i){var f=frag(uri),n=f.name||('SS-'+i),r=sq(f.body.slice(5)).body,a=r.lastIndexOf('@'),c,x;if(a>=0){try{c=b64(r.slice(0,a))}catch(_){c=du(r.slice(0,a))}x=hp(r.slice(a+1))}else{var d=b64(r),da=d.lastIndexOf('@');if(da<0)throw Error('invalid SS URI');c=d.slice(0,da);x=hp(d.slice(da+1))}var z=c.indexOf(':');if(z<=0)throw Error('invalid SS credential');var m=c.slice(0,z),pw=c.slice(z+1);if(!pw)throw Error('empty SS password');return{name:n,protocol:'ss',line:n+' = ss, '+x.host+', '+x.port+', encrypt-method='+q(m)+', password='+q(pw)+', tfo=true, udp-relay=true'}}
function parseAnyTLS(uri,i){var f=frag(uri),n=f.name||('AnyTLS-'+i),r=sq(f.body.slice(9)),a=r.body.lastIndexOf('@');if(a<=0)throw Error('invalid AnyTLS URI');var pw=du(r.body.slice(0,a)),x=hp(r.body.slice(a+1)),p=qo(r.query),ps=['password='+q(pw)],sni=p.sni||p.peer||p.serverName||p.server_name;if(sni)ps.push('sni='+q(sni));if(truth(p.insecure)||truth(p.allowInsecure)||truth(p['skip-cert-verify']))ps.push('skip-cert-verify=true');if(p.reuse!==undefined){if(/^(0|false|no|off)$/i.test(String(p.reuse)))ps.push('reuse=false');else if(truth(p.reuse))ps.push('reuse=true')}if(p.alpn)ps.push('alpn='+q(p.alpn));return{name:n,protocol:'anytls',line:n+' = anytls, '+x.host+', '+x.port+', '+ps.join(', ')}}

function safeName(s,f){s=String(s||'').replace(/[=\r\n]/g,' ').trim()||f;if(/^(DIRECT|REJECT|REJECT-DROP)$/i.test(s))s='Node '+s;return s}
function addParam(a,k,v){if(v!==undefined&&v!==null&&String(v)!==''){v=String(v);if(/[\r\n]/.test(v))throw Error('参数包含换行符');a.push(k+'='+q(v))}}
function mkNode(type,n,h,p,args){return{name:n,protocol:type,line:n+' = '+type+', '+h+', '+p+(args.length?', '+args.join(', '):'')}}
function linkInfo(uri,scheme,i){var f=frag(uri),r=sq(f.body.slice(scheme.length+3)),p=qo(r.query),at=r.body.lastIndexOf('@');if(at<1)throw Error('分享链接缺少用户信息');var x=hp(r.body.slice(at+1));return{p:p,name:safeName(f.name||p.remarks||p.name,scheme.toUpperCase()+'-'+i),user:du(r.body.slice(0,at)),host:x.host,port:x.port}}
function tlsParams(p,a,notReality){addParam(a,'sni',p.sni||p.peer||p.serverName||p.server_name);addParam(a,'alpn',p.alpn);if(notReality&&(truth(p.insecure)||truth(p.allowInsecure)||truth(p['skip-cert-verify'])))a.push('skip-cert-verify=true');addParam(a,'server-cert-fingerprint-sha256',p.pcs||p.pinSHA256);addParam(a,'server-cert-verify-name',p.vcn)}
function compatMode(){return $persistentStore.read(KC)==='6.1'?'6.1':'6.0'}
function conversionMode(){return $persistentStore.read(KM)==='skip-fingerprint'?'skip-fingerprint':'strict'}
function normalizedFP(raw){var f=String(raw||'').toLowerCase().trim().replace(/[\s-]+/g,'_');if(!f)return'';if(/^(?:hello)?chrome(?:_?\d+)?$/.test(f)||/^(?:hello)?chromium(?:_?\d+)?$/.test(f))return'chrome';if(/^(?:hello)?edge(?:_?\d+)?$/.test(f))return'edge';if(/^(?:hello)?android(?:_?\d+)?$/.test(f))return'android';if(/^(?:hello)?safari(?:_?\d+)?$/.test(f))return'safari';if(/^(?:hello)?ios(?:_?\d+)?$/.test(f))return'ios';if(/^(?:hello)?firefox(?:_?\d+)?$/.test(f))return'firefox';if(/^(?:hello)?golang(?:_?\d+)?$/.test(f))return'golang';if(/^(?:hello)?random(?:ized)?(?:_?.*)?$/.test(f))return'random';if(f==='360'||f==='qq'||f==='auto'||f==='none')return f;return'unknown'}
function ensureFingerprint(p,a,sec){var fp=String(p.fp||'').trim(),full=String(p['client-fingerprint']||'').trim(),f=fp||full;if(!f||compatMode()==='6.0')return;if(fp&&full&&fp!==full)throw Error('fp 和 client-fingerprint 值冲突');var kind=normalizedFP(f);if(kind==='unknown')throw Error('不支持的 fp 指纹标识');if(kind==='auto')return;if(sec!=='tls'&&sec!=='reality'){if(kind==='none')return;throw Error('没有 TLS 的节点无法设置 fp 指纹')}
var mapping={chrome:'chromium-155',edge:'chromium-155',android:'chromium-155','360':'chromium-155',qq:'chromium-155',safari:'apple-26',ios:'apple-26',firefox:'auto',golang:'auto',random:'auto',none:'none'};
if(!mapping[kind])throw Error('不支持的 fp 指纹');addParam(a,'client-fingerprint',mapping[kind])}
function parseTransport(p,a,allowed,wsHeaders){var type=String(p.type||p.net||'tcp').toLowerCase();if(allowed.indexOf(type)===-1)throw Error('不支持的传输类型：'+type);if(type==='ws'||type==='httpupgrade'){a.push('ws=true');if(type==='httpupgrade')a.push('ws-http-upgrade=true');addParam(a,'ws-path',p.path);addParam(a,'ws-headers',wsHeaders||(p.host?'Host:'+p.host:''))}else if(type==='grpc'){a.push('grpc=true');addParam(a,'grpc-service-name',p.serviceName||p.path);addParam(a,'grpc-authority',p.authority);if(p.mode&&p.mode!=='gun'){if(p.mode!=='multi')throw Error('不支持的 gRPC 模式');a.push('grpc-mode=multi')}}else if(type==='xhttp'||type==='splithttp'){a.push('xhttp=true');addParam(a,'xhttp-path',p.path);addParam(a,'xhttp-host',p.host);if(p.mode){if(!/^(auto|packet-up|stream-up|stream-one)$/.test(p.mode))throw Error('不支持的 XHTTP 模式');addParam(a,'xhttp-mode',p.mode)}if(p.extra&&p.extra!=='{}')throw Error('XHTTP extra 包含必须保留的高级配置，当前拒绝不完整转换')}else if(p.path||p.host)throw Error('RAW/TCP 节点带有未映射的 path/host 参数');return type}
function vlessParams(o){var p=o.p,a=['username='+q(o.user)],sec=String(p.security||(p.pbk?'reality':(truth(p.tls)?'tls':'none'))).toLowerCase(),enc=p.encryption||'none';ensureFingerprint(p,a,sec);if(sec==='tls')a.push('tls=true');else if(sec==='reality'){if(!p.pbk)throw Error('REALITY 缺少 pbk');addParam(a,'reality-public-key',p.pbk);addParam(a,'reality-short-id',p.sid)}else if(sec!=='none')throw Error('不支持的 VLESS 安全层：'+sec);if(p.pbk&&sec!=='reality')throw Error('REALITY 与 security 冲突');if(p.sid&&!p.pbk)throw Error('REALITY sid 缺少 pbk');if(enc!=='none'){if(!/^mlkem768x25519plus\./.test(enc))throw Error('不支持的 VLESS Encryption');addParam(a,'encryption',enc)}var t=parseTransport(p,a,['tcp','raw','ws','httpupgrade','grpc','xhttp','splithttp'],o.wsHeaders),flow=p.flow||(String(p.xtls)==='2'?'xtls-rprx-vision':'');if(flow){if(!/^xtls-rprx-vision(?:-udp443)?$/.test(flow))throw Error('不支持的 Vision flow');if(t==='grpc')throw Error('Vision 不能与 gRPC 同用');if(enc==='none'&&((t!=='tcp'&&t!=='raw')||(sec!=='tls'&&sec!=='reality')))throw Error('Vision 无加密时仅支持 RAW + TLS/REALITY');addParam(a,'flow',flow)}if(t==='grpc'&&sec==='none')throw Error('VLESS gRPC 需要 TLS/REALITY');if((t==='ws'||t==='httpupgrade')&&sec==='reality')throw Error('VLESS WebSocket/HTTPUpgrade 不支持 REALITY');tlsParams(p,a,sec!=='reality');return a}
function parseVLESS(uri,i){var o=linkInfo(uri,'vless',i);return mkNode('vless',o.name,o.host,o.port,vlessParams(o))}
function trojanParams(o){var p=o.p,a=['password='+q(o.user)];if(p.pbk||p.security&&p.security!=='tls')throw Error('Trojan 仅支持普通 TLS，不支持 REALITY');ensureFingerprint(p,a,'tls');parseTransport(p,a,['tcp','raw','ws','httpupgrade'],o.wsHeaders);tlsParams(p,a,true);return a}
function parseTrojan(uri,i){var sch=/^trojan-go:\/\//i.test(uri)?'trojan-go':'trojan',o=linkInfo(uri,sch,i);return mkNode('trojan',o.name,o.host,o.port,trojanParams(o))}
function parseHY2(uri,i){var scheme=/^hy2:\/\//i.test(uri)?'hy2':'hysteria2',f=frag(uri),r=sq(f.body.slice(scheme.length+3)),p=qo(r.query),at=r.body.lastIndexOf('@');if(at<1)throw Error('HY2 缺少密码');var passwd=du(r.body.slice(0,at)),hpr=r.body.slice(at+1),hops='',x,a=['password='+q(passwd)],idx=hpr.lastIndexOf(':');if(idx>=0&&hpr.indexOf(',')>idx){hops=hpr.slice(idx+1).replace(/,/g,';');hpr=hpr.slice(0,idx+1)+hpr.slice(idx+1).split(',')[0]}x=hp(hpr);if(p.mport)hops=p.mport.replace(/,/g,';');if(hops){if(!/^\d+(?:[-;]\d+)*$/.test(hops))throw Error('HY2 跳端口范围无效');addParam(a,'port-hopping',hops)}if(p['hop-interval'])addParam(a,'port-hopping-interval',p['hop-interval']);if(p.obfs){if(p.obfs!=='salamander'&&p.obfs!=='gecko')throw Error('不支持的 HY2 混淆：'+p.obfs);var op=p['obfs-password']||p.obfsPassword;if(!op)throw Error('HY2 混淆密码缺失');addParam(a,p.obfs==='gecko'?'gecko-password':'salamander-password',op)}if(p.downmbps||p.down)addParam(a,'download-bandwidth',p.downmbps||p.down);tlsParams(p,a,true);return mkNode('hysteria2',safeName(f.name||p.remarks,'HY2-'+i),x.host,x.port,a)}
function parseTUIC(uri,i){var o=linkInfo(uri,'tuic',i),p=o.p,user=o.user,a=[],k=user.indexOf(':'),type;if(k>=0){type='tuic-v5';if(!user.slice(0,k)||!user.slice(k+1))throw Error('TUIC v5 缺少 UUID/密码');addParam(a,'uuid',user.slice(0,k));addParam(a,'password',user.slice(k+1))}else{type='tuic';if(!user)throw Error('TUIC v4 缺少 Token');addParam(a,'token',user)}tlsParams(p,a,true);if(p.mport)addParam(a,'port-hopping',p.mport.replace(/,/g,';'));if(p['hop-interval'])addParam(a,'port-hopping-interval',p['hop-interval']);return mkNode(type,o.name,o.host,o.port,a)}
function parseVMess(uri,i){var f=frag(uri),raw=f.body.slice(8),o;try{o=JSON.parse(b64(raw))}catch(_){throw Error('VMess 仅支持 v2rayN Base64 JSON 格式')}if(!o||!o.add||!o.port||!o.id)throw Error('VMess 缺少服务器、端口或用户 ID');if(o.aid&&String(o.aid)!=='0')throw Error('暂不支持 VMess alterId > 0');if(o.type&&o.type!=='none')throw Error('暂不支持 VMess 额外头部伪装');var x=hp((String(o.add).indexOf(':')>=0&&String(o.add).charAt(0)!=='['?'['+o.add+']':o.add)+':'+o.port),a=['username='+q(o.id)],security=String(o.tls||'').toLowerCase();if(o.scy&&['auto','aes-128-gcm','chacha20-ietf-poly1305'].indexOf(o.scy)<0)throw Error('不支持的 VMess 加密方法');if(o.scy&&o.scy!=='auto')addParam(a,'encrypt-method',o.scy);if(String(o.aid||'0')==='0')a.push('vmess-aead=true');if(security==='tls')a.push('tls=true');else if(security&&security!=='none')throw Error('VMess 不支持的安全层：'+security);parseTransport({type:o.net||'tcp',path:o.path,host:o.host},a,['tcp','raw','ws','httpupgrade']);addParam(a,'sni',o.sni);addParam(a,'alpn',o.alpn);return mkNode('vmess',safeName(f.name||o.ps,'VMess-'+i),x.host,x.port,a)}
function parseSS6(uri,i){var f=frag(uri),p=qo(sq(f.body.slice(5)).query);if(p.plugin||p.obfs||p.obfsParam||p['shadow-tls'])throw Error('Shadowsocks 插件参数未映射，拒绝丢弃插件');var it=parseSS(uri,i);it.name=safeName(it.name,'SS-'+i);it.line=it.name+' = '+it.line.slice(it.line.indexOf('=')+1).trim();return it}

var yamlProtocols=['ss','anytls','vless','trojan'];

function yamlProtocol(node) {
  var type=node&&typeof node.type==='string'?node.type.toLowerCase():'';
  return yamlProtocols.indexOf(type)>=0?type:'unknown';
}

function parseYamlProxy(node, index) {
  if(!node||typeof node!=='object'||Array.isArray(node))throw Error('YAML/Clash 节点必须为映射');
  var type=yamlProtocol(node), name=safeName(node.name,type.toUpperCase()+'-'+index);
  if(type==='unknown')throw Error('不支持的 YAML/Clash 节点类型');
  var server=node.server;
  if(typeof server!=='string'||!server)throw Error('invalid host/port');
  var endpoint=hp((server.indexOf(':')>=0&&server[0]!=='['?'['+server+']':server)+':'+node.port);
  var user=type==='vless'?node.uuid:node.password;
  if(typeof user!=='string'||!user||/[\r\n]/.test(user))throw Error('节点用户信息无效');

  var args=[];
  if(type==='ss'){
    if(node.plugin||node['plugin-opts'])throw Error('Shadowsocks 插件参数未映射');
    if(typeof node.cipher!=='string'||!node.cipher)throw Error('Shadowsocks 缺少 cipher');
    addParam(args,'encrypt-method',node.cipher);
    addParam(args,'password',user);
    if(node.udp!==undefined)addParam(args,'udp-relay',truth(node.udp));
  }else{
    var ws=node['ws-opts']||{}, reality=node['reality-opts'], grpc=node['grpc-opts']||{};
    var headers=ws.headers||{};
    var p={
      type:truth(ws['v2ray-http-upgrade'])?'httpupgrade':node.network,
      path:ws.path,
      serviceName:grpc['grpc-service-name'],
      sni:node.servername||node.sni,
      alpn:Array.isArray(node.alpn)?node.alpn.join(','):node.alpn,
      'skip-cert-verify':node['skip-cert-verify'],
      'client-fingerprint':node['client-fingerprint'],
      fp:node.fp,
      tls:node.tls,
      security:reality?'reality':undefined,
      pbk:reality&&reality['public-key'],
      sid:reality&&reality['short-id'],
      flow:node.flow,
      encryption:node.encryption
    };
    var o={name:name,host:endpoint.host,port:endpoint.port,user:user,p:p,
      wsHeaders:Object.keys(headers).map(function(key){return key+':'+headers[key]}).join('|')};
    if(type==='vless')args=vlessParams(o);
    else if(type==='trojan')args=trojanParams(o);
    else{
      addParam(args,'password',user);
      ensureFingerprint(p,args,'tls');
      tlsParams(p,args,true);
    }
  }
  var versions={dual:'dual',ipv4:'v4-only',ipv6:'v6-only','ipv4-prefer':'prefer-v4','ipv6-prefer':'prefer-v6'};
  if(Object.prototype.hasOwnProperty.call(versions,node['ip-version']))addParam(args,'ip-version',versions[node['ip-version']]);
  if(node.tfo!==undefined)addParam(args,'tfo',truth(node.tfo));
  return mkNode(type,name,endpoint.host,endpoint.port,args);
}

function knownProtocol(type){
  return nativeProtocol.test(type)||/^(trojan-go|hy2)$/.test(type)?type:'unknown';
}
function lineProtocol(s){var m=s.match(/^([a-z][a-z0-9+.-]*):\/\//i)||s.match(/=\s*([a-z][a-z0-9-]*)\s*,/i);return m?knownProtocol(m[1].toLowerCase()):'unknown'}
// Only errors built from fixed messages and validated metadata may reach the logs.
function subscriptionError(message){var error=Error(message);error.logSafe=true;return error}
function safeError(e){return e&&e.logSafe?e:subscriptionError('订阅处理时发生内部错误')}
function safeReason(e){var m=String(e&&e.message||e||'');if(/host\/port|missing port|invalid IPv6|IPv6 host|地址|端口/.test(m))return'服务器地址或端口格式不正确';if(/SS credential|SS URI|SS password|AnyTLS URI/.test(m))return'用户信息或分享链接编码有误';if(/Base64|base64/.test(m))return'Base64 编码格式有误';if(/不支持的 fp 指纹|指纹标识|fp 和 client-fingerprint/.test(m))return'无法识别或冲突的 fp 指纹';if(/没有 TLS 的节点无法设置 fp/.test(m))return'无 TLS 节点不能设置 fp';if(/Shadowsocks 插件|SS 插件/.test(m))return'Shadowsocks 插件参数未映射';if(/HY2 混淆/.test(m))return'不支持的 HY2 混淆参数';if(/fp 指纹|客户端指纹/.test(m))return'fp 客户端指纹要求未适配';if(/XHTTP extra/.test(m))return'XHTTP extra 扩展参数未适配';if(/gRPC 需要 TLS/.test(m))return'VLESS gRPC 需要 TLS/REALITY';if(/不支持的传输类型/.test(m))return'不支持的传输类型';if(/REALITY|Vision/.test(m))return'安全层或 Vision 参数不完整';if(/不支持|unsupported|未映射|拒绝|无法安全/.test(m))return'存在暂不支持的协议参数';return'节点格式不符合要求'}
function convertText(text,format=kind(text)){
var body=decodeSubscription(text,format),
yaml=format==='yaml'||(format==='base64'&&kind(body)==='yaml'),
ls=yaml?yamlProxyRows(body):body.split(/\r?\n/),out=[],er=[],seen=Object.create(null),
protocols=Object.create(null),ignored=0,
hasSection=!yaml&&/^\s*\[[^\]]+\]/m.test(body),inProxy=false;
ls.forEach(function(raw,i){
 var l=yaml?'':raw.trim(),it,m,n,b,k;
 if(!yaml&&(!l||/^(#|;|\/\/)/.test(l)))return;
 if(/^\[[^\]]+\]$/.test(l)){inProxy=/^\[Proxy\]$/i.test(l);return}
 if(hasSection&&!inProxy)return;
 try{
  if(yaml)it=parseYamlProxy(raw.value,i+1);
  else if(/^ss:\/\//i.test(l))it=parseSS6(l,i+1);
  else if(/^anytls:\/\//i.test(l))it=parseAnyTLS(l,i+1);
  else if(/^vless:\/\//i.test(l))it=parseVLESS(l,i+1);
  else if(/^trojan(?:-go)?:\/\//i.test(l))it=parseTrojan(l,i+1);
  else if(/^hysteria2:\/\//i.test(l)||/^hy2:\/\//i.test(l))it=parseHY2(l,i+1);
  else if(/^tuic:\/\//i.test(l))it=parseTUIC(l,i+1);
  else if(/^vmess:\/\//i.test(l))it=parseVMess(l,i+1);
  else if(nativeLine(l)){m=l.match(/^\s*(.+?)\s*=\s*([a-z0-9-]+)\s*,/i);it={name:safeName(m[1],'Node-'+i),protocol:m[2].toLowerCase(),line:l}}
  else if(/^[a-z][\w+.-]*:\/\//i.test(l)||/^[^=]+\s*=\s*[a-z][\w-]*\s*,/i.test(l))throw Error('不支持的节点类型，拒绝静默丢弃');
  else{ignored++;return}
  b=safeName(it.name,'Node-'+i);n=b;k=2;
  while(seen[n])n=b+' #'+k++;
  seen[n]=1;
  if(n!==it.name)it.line=n+' = '+it.line.slice(it.line.indexOf('=')+1).trim();
  out.push(it.line);
  protocols[it.protocol]=(protocols[it.protocol]||0)+1;
 }catch(e){
  var protocol=yaml?yamlProtocol(raw.value):lineProtocol(l);
  er.push({index:yaml?raw.index:i+1,protocol:protocol,reason:safeReason(e)});
 }
});
if(er.length){var ex=subscriptionError('有 '+er.length+' 条节点无法安全转换；首个失败：第 '+er[0].index+' 行（'+er[0].protocol+'），'+er[0].reason+'。已保留旧缓存。');ex.errors=er;throw ex}
if(!out.length)throw subscriptionError('没有可用节点，拒绝用空订阅覆盖已有缓存');
var ss=protocols.ss||0,anytls=protocols.anytls||0,vless=protocols.vless||0;
return{output:out.join('\n'),total:out.length,ss:ss,anytls:anytls,vless:vless,protocols:protocols,
other:out.length-ss-anytls-vless,ignored:ignored,failed:0,errors:[],
skipped:0,skippedIssues:[],sourceFormat:format};
}
function maskSourceUrl(s){var t=String(s||'').trim(),m=t.match(/^(https?):\/\/([^/?#]+)/i);if(!m)return'';var host=m[2];if(host.indexOf('@')>=0)host=host.slice(host.lastIndexOf('@')+1);return m[1].toLowerCase()+'://'+host+(t.length>m[0].length?'/••• （路径、查询参数已隐藏）':'')}
function parseSourceBody(body){var r=String(body||'').trim(),u='';if(!r)throw Error('请输入原订阅 URL');try{var o=JSON.parse(r);u=String(o&&o.url||'').trim()}catch(_){u=r}if(!/^https?:\/\//i.test(u))throw Error('原订阅必须是 HTTP 或 HTTPS URL');if(u.length>8192)throw Error('原订阅 URL 过长');return u}
function src(){return String($persistentStore.read(KS)||'').trim()}
var LOG_AGE=3*24*60*60*1000,LOG_LIMIT=80,LOG_BYTES=26000;
function utf8ByteLength(text){
  var length=0;
  for(var i=0;i<text.length;i++){
    var point=text.codePointAt(i);
    length+=point<=0x7f?1:point<=0x7ff?2:point<=0xffff?3:4;
    if(point>0xffff)i++;
  }
  return length;
}

function readLogs(record){
  try{
    var stored=$persistentStore.read(KL)||'[]',rows;
    try{rows=JSON.parse(stored)}catch(_){}
    var cutoff=Date.now()-LOG_AGE;
    rows=Array.isArray(rows)?rows.filter(function(row){return row&&Date.parse(row.time)>=cutoff}):[];
    rows.forEach(function(row){
      // v3.4.2 could store an unrecognized URI scheme as a protocol.
      if(!row.attempts&&Array.isArray(row.issues))row.issues.forEach(function(issue){
        issue.protocol=knownProtocol(issue.protocol);
      });
    });
    if(record)rows.push(record);
    rows=rows.slice(-LOG_LIMIT);
    var data=JSON.stringify(rows);
    while(utf8ByteLength(data)>LOG_BYTES){
      rows.shift();
      data=JSON.stringify(rows);
    }
    if(data!==stored)$persistentStore.write(data,KL);
    return rows;
  }catch(_){return[]}
}

// Log details contain generated metadata and safe errors only.
function logEvent(action,mode,details){
  var level=/error|failed/.test(action)?'error':action==='cache_used'?'warning':'info';
  readLogs(Object.assign({time:new Date().toISOString(),action:action,level:level,mode:mode},details));
}
function errorType(e){var msg=String(e&&e.message||'');if(/HTTP \d{3}/.test(msg))return'http_status';if(/网络错误/.test(msg))return'network';if(/尚未配置/.test(msg))return'not_configured';if(/返回空内容/.test(msg))return'empty_response';if(e&&Array.isArray(e.errors))return'conversion';return'format'}
function httpStatus(e){var m=String(e&&e.message||'').match(/HTTP ([1-5]\d\d)/);return m?Number(m[1]):undefined}

function save(r){
$persistentStore.write(r.output,KO);
$persistentStore.write(JSON.stringify({time:new Date().toISOString(),total:r.total,ss:r.ss,anytls:r.anytls,vless:r.vless,
 other:r.other,ignored:r.ignored,failed:r.failed,skipped:r.skipped,skippedIssues:r.skippedIssues,
 sourceFormat:r.sourceFormat,sourceUA:r.sourceUA}),KT);
$persistentStore.write('',KF);
}
function persistFailure(e){var errors=e&&Array.isArray(e.errors)?e.errors:[],summary=errors.length?errors[0].reason:safeReason(e);$persistentStore.write(JSON.stringify({time:new Date().toISOString(),failed:errors.length||1,issues:errors.slice(0,100),summary:summary}),KF)}
function state(){
var s={},f={};
try{s=JSON.parse($persistentStore.read(KT)||'{}')}catch(_){}
try{f=JSON.parse($persistentStore.read(KF)||'{}')}catch(_){}
var c=$persistentStore.read(KO),u=src(),failed=Number(f.failed||0),skipped=Number(s.skipped||0);
return{ok:true,has_cache:!!c,source_configured:!!u,source_format:s.sourceFormat||null,source_ua:s.sourceUA||null,
time:s.time||null,total:Number(s.total||0),ss:Number(s.ss||0),anytls:Number(s.anytls||0),
vless:Number(s.vless||0),other:Number(s.other||0),ignored:Number(s.ignored||0),
failed:failed,last_attempt_failed:failed>0,last_error_time:f.time||null,
compatibility:compatMode(),conversion_mode:conversionMode(),
issues:Array.isArray(f.issues)?f.issues:[],stale_cache:failed>0&&!!c,
skipped:skipped,skipped_issues:Array.isArray(s.skippedIssues)?s.skippedIssues:[],partial:skipped>0&&failed===0};
}
function pathOf(u){var p=String(u||'').replace(/^https?:\/\/[^/]+/i,'');return p.split('?')[0]||'/'}
function JR(o,s){return{response:{status:s||200,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'},body:JSON.stringify(o)}}}
function TR(b,s,x){var h={'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'};if(x)Object.keys(x).forEach(function(k){h[k]=x[k]});return{response:{status:s||200,headers:h,body:String(b||'')}}}
function HR(b){return{response:{status:200,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'},body:b}}}
function refresh(cb,mode){
  var start=Date.now(), url=src(), tag=mode==='policy'?'policy':'manual';
  var agents=['FlClash/0.8.93','Shadowrocket/2.2.80','v2rayN/7.13.0',''];
  var attempts=[], best, failure;
  function fail(e){
    if(url||tag==='manual')persistFailure(e);
    var issues=e.errors||[];
    logEvent('refresh_error',tag,{elapsed:Date.now()-start,failed:issues.length||1,issues:issues.slice(0,40),
      issue_type:errorType(e),http_status:httpStatus(e),error:e.message,attempts:attempts});
    cb(e);
  }
  function attempt(index){
    if(index===agents.length){
      if(!best)return fail(failure);
      save(best);
      logEvent('refresh_ok',tag,{elapsed:Date.now()-start,total:best.total,protocols:best.protocols,
        source_ua:best.sourceUA,source_format:best.sourceFormat,attempts:attempts});
      return cb(null,best);
    }
    var ua=agents[index], started=Date.now();
    // Four serial requests have a 24-second budget within the module's 30 seconds.
    var request={url:url,timeout:6,'auto-cookie':false};
    if(ua)request.headers={'User-Agent':ua};
    $httpClient.get(request,function(e,res,data){
      var body=String(data||''), status=Number(res&&res.status);
      var detail={ua:ua||'default',http_status:Number.isInteger(status)&&status>=100&&status<=599?status:null,
        bytes:utf8ByteLength(body),format:'unknown'};
      try{
        detail.format=kind(body);
        if(e)throw subscriptionError('原订阅请求失败：网络错误');
        if(detail.http_status>=400)throw subscriptionError('原订阅请求失败：HTTP '+detail.http_status);
        if(!body)throw subscriptionError('原订阅返回空内容');
        var converted=convertText(body,detail.format);
        detail.total=converted.total;
        detail.protocols=converted.protocols;
        if(!best||converted.total>best.total){
          converted.sourceUA=detail.ua;
          best=converted;
        }
      }catch(ex){
        ex=safeError(ex);
        detail.error=ex.message;
        if(!failure||(!failure.errors&&ex.errors))failure=ex;
      }
      detail.elapsed=Date.now()-started;
      attempts.push(detail);
      attempt(index+1);
    });
  }
  if(!url)return fail(subscriptionError('尚未配置原订阅'));
  attempt(0);
}
function page(cb){$httpClient.get({url:UI,timeout:10,'auto-cookie':false},function(e,res,data){if(!e&&data&&(!res||!res.status||res.status<400)){$persistentStore.write(data,KU);return cb(data)}var c=$persistentStore.read(KU);cb(c||'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Subscription Studio</title><body style="font-family:-apple-system;padding:24px"><h2>Subscription Studio</h2><p>前端资源加载失败，请检查 GitHub Raw 连接后刷新。</p></body>')})}
function handle(){var p=pathOf($request&&$request.url),m=String($request&&$request.method||'GET').toUpperCase();if(p==='/'||p==='/index.html')return page(function(h){$done(HR(h))});
var head=$request.headers||{},origin=String(head.Origin||head.origin||''),site=String(head['Sec-Fetch-Site']||head['sec-fetch-site']||'');if((p==='/api/source'||p==='/api/convert'||p==='/api/logs'||p==='/api/settings')&&m!=='GET'){if((origin&&origin.toLowerCase()!=='http://surge-converter.test')||site==='cross-site')return $done(JR({ok:false,error:'跨站请求已拒绝'},403));if((p==='/api/source'||p==='/api/settings')&&(m==='POST'||m==='PUT')&&!/^application\/json(?:;|$)/i.test(String(head['Content-Type']||head['content-type']||'')))return $done(JR({ok:false,error:'Content-Type 必须为 application/json'},415))}
if(p==='/api/source'){if(m==='GET'){var u=src();return $done(JR({ok:true,configured:!!u,summary:u?maskSourceUrl(u):''}))}if(m==='POST'||m==='PUT'){try{var nu=parseSourceBody($request&&$request.body);$persistentStore.write(nu,KS);logEvent('source_saved','settings');return $done(JR({ok:true,configured:true,summary:maskSourceUrl(nu)}))}catch(e){logEvent('source_error','settings');return $done(JR({ok:false,error:String(e.message||e)},400))}}if(m==='DELETE'){$persistentStore.write('',KS);logEvent('source_removed','settings');return $done(JR({ok:true,configured:false,summary:''}))}return $done(JR({ok:false,error:'Method Not Allowed'},405))}
if(p==='/api/settings'){
if(m==='GET')return $done(JR({ok:true,compatibility:compatMode(),conversion_mode:conversionMode()}));
if(m==='POST'){
var opt={};try{opt=JSON.parse($request.body||'{}')}catch(e){return $done(JR({ok:false,error:'设置格式错误'},400))}
if(!opt||typeof opt!=='object'||Array.isArray(opt))return $done(JR({ok:false,error:'设置格式错误'},400));
var changeCompat=Object.prototype.hasOwnProperty.call(opt,'compatibility'),changeMode=Object.prototype.hasOwnProperty.call(opt,'conversion_mode');
if(!changeCompat&&!changeMode)return $done(JR({ok:false,error:'没有有效设置'},400));
if(changeCompat&&['6.0','6.1'].indexOf(opt.compatibility)===-1)return $done(JR({ok:false,error:'不支持的兼容版本'},400));
if(changeMode&&['strict','skip-fingerprint'].indexOf(opt.conversion_mode)===-1)return $done(JR({ok:false,error:'不支持的转换策略'},400));
if(changeCompat){$persistentStore.write(opt.compatibility,KC);logEvent('compatibility_changed','settings')}
if(changeMode){$persistentStore.write(opt.conversion_mode,KM);logEvent('conversion_mode_changed','settings')}
return $done(JR({ok:true,compatibility:compatMode(),conversion_mode:conversionMode()}))
}
return $done(JR({ok:false,error:'Method Not Allowed'},405))
}
if(p==='/api/status')return m==='GET'?$done(JR(state())):$done(JR({ok:false,error:'Method Not Allowed'},405));
if(p==='/api/output'){if(m!=='GET')return $done(JR({ok:false,error:'Method Not Allowed'},405));var c=$persistentStore.read(KO);return $done(c?TR(c):TR('暂无转换缓存',404))}
if(p==='/api/logs'){if(m==='GET'){var logs=readLogs();return $done(JR({ok:true,entries:logs,total:logs.length,limit:LOG_LIMIT}))}if(m==='DELETE'){$persistentStore.write('[]',KL);return $done(JR({ok:true,entries:[],total:0,limit:LOG_LIMIT}))}return $done(JR({ok:false,error:'Method Not Allowed'},405))}
if(p==='/api/convert'){if(m!=='POST')return $done(JR({ok:false,error:'Method Not Allowed'},405));return refresh(function(e){if(e){var st=state();st.ok=false;st.error=String(e.message||e);st.stale_cache=st.has_cache;return $done(JR(st,502))}$done(JR(state()))},'manual')}
if(p==='/subscription'){
  if(m!=='GET')return $done(JR({ok:false,error:'Method Not Allowed'},405));
  return refresh(function(e,r){
    if(!e)return $done(TR(r.output,200,{'X-Surge-Subscription-Studio':'3.4.3'}));
    var cached=$persistentStore.read(KO),type=errorType(e),missing=type==='not_configured';
    if(cached){
      logEvent('cache_used','policy',{issue_type:type});
      var headers={'X-Surge-Subscription-Stale':'1'};
      if(missing)headers['X-Surge-Source-Missing']='1';
      return $done(TR(cached,200,headers));
    }
    return $done(missing?TR('尚未配置原订阅，请先打开 http://surge-converter.test/ 完成设置。',503)
      :TR('原订阅更新失败，且没有可用缓存。',502));
  },'policy');
}
return $done(TR('Not Found',404))}
function generic(){var a=String(typeof $argument!=='undefined'?($argument||''):'').trim();if(a==='__OPEN_WEB__')$notification.post('Subscription Studio','','点击打开本机订阅管理页面',{action:'open-url',url:'http://surge-converter.test/'});else if(a==='__COPY_CACHE__'){var c=$persistentStore.read(KO);c?$notification.post('Subscription Studio','','点击复制当前节点',{action:'clipboard',text:c}):$notification.post('Subscription Studio','','当前没有转换缓存')}else $notification.post('Subscription Studio','','请打开 http://surge-converter.test/ 完成设置');$done()}
if(typeof module!=='undefined'&&module.exports)module.exports={convertText:convertText,decodeSubscription:decodeSubscription,detectSubscriptionKind:kind,parseSS:parseSS,parseAnyTLS:parseAnyTLS,maskSourceUrl:maskSourceUrl,parseVLESS:parseVLESS,parseTrojan:parseTrojan,parseHY2:parseHY2,parseTUIC:parseTUIC,parseVMess:parseVMess,parseSourceBody:parseSourceBody,requestPath:pathOf,readLogs:readLogs,normalizedFP:normalizedFP};else if(typeof $request!=='undefined')handle();else generic();
})();
