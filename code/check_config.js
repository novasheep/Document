#!/usr/bin/env node
/**
 * 校验 docs/config/ 下三个配置文件的结构是否合法。
 *
 * 检查内容：
 *   1. 文件能被 JS 引擎解析（语法错误会直接失败）
 *   2. 执行后确实挂上了约定的全局变量
 *   3. 关键字段存在且类型正确
 *   4. 枚举型字段取值在允许范围内
 *
 * 用法：node code/check_config.js
 * 退出码：0 通过；1 有问题。
 */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const CONFIG_DIR = path.join(ROOT, 'docs', 'config');

const problems = [];

function fail(message) {
  problems.push(message);
}

// 在一个干净的上下文里执行配置文件，取出它挂到 window 上的东西
function loadConfig(filename, globalName) {
  const file = path.join(CONFIG_DIR, filename);
  if (!fs.existsSync(file)) {
    fail(`缺少配置文件：docs/config/${filename}`);
    return null;
  }

  const source = fs.readFileSync(file, 'utf8');
  const sandbox = { window: {}, console };
  sandbox.window.window = sandbox.window;

  try {
    vm.runInNewContext(source, sandbox, { filename, timeout: 3000 });
  } catch (e) {
    fail(`docs/config/${filename} 执行失败：${e.message}`);
    return null;
  }

  const value = sandbox.window[globalName];
  if (!value || typeof value !== 'object') {
    fail(`docs/config/${filename} 没有正确设置 window.${globalName}`);
    return null;
  }
  return value;
}

function expectObject(obj, keyPath, requiredKeys) {
  let cur = obj;
  for (const part of keyPath.split('.')) {
    if (!cur || typeof cur !== 'object') {
      fail(`缺少配置段 ${keyPath}`);
      return;
    }
    cur = cur[part];
  }
  if (!cur || typeof cur !== 'object') {
    fail(`配置段 ${keyPath} 不是对象`);
    return;
  }
  for (const key of requiredKeys) {
    if (!(key in cur)) {
      fail(`配置段 ${keyPath} 缺少字段 ${key}`);
    }
  }
}

// ---------- site.config.js ----------
const site = loadConfig('site.config.js', 'DOCUMENT_CONFIG');
if (site) {
  expectObject(site, 'site', ['name', 'language', 'logo']);
  expectObject(site, 'repository', ['owner', 'name', 'branch']);
  expectObject(site, 'theme', ['mode', 'primaryColor']);
  expectObject(site, 'deploy', []);
  expectObject(site, 'i18n', ['defaultLanguage', 'autoDetect']);

  if (site.site && typeof site.site.name !== 'string') {
    fail('site.name 必须是字符串');
  }

  const modes = ['auto', 'light', 'dark'];
  if (site.theme && modes.indexOf(site.theme.mode) === -1) {
    fail(`theme.mode 必须是 ${modes.join(' / ')} 之一，当前为 ${site.theme.mode}`);
  }

  if (site.theme && !/^#[0-9a-fA-F]{3,8}$/.test(String(site.theme.primaryColor))) {
    fail(`theme.primaryColor 不是合法的颜色值：${site.theme.primaryColor}`);
  }

  // 部署地址若填写，必须以 / 结尾
  const baseUrl = site.deploy && site.deploy.baseUrl;
  if (baseUrl && !baseUrl.endsWith('/')) {
    fail(`deploy.baseUrl 必须以 / 结尾，当前为 ${baseUrl}`);
  }

  // 语言必须是站点支持的两种之一
  const langs = ['en', 'zh'];
  if (site.i18n && langs.indexOf(site.i18n.defaultLanguage) === -1) {
    fail(`i18n.defaultLanguage 必须是 ${langs.join(' / ')} 之一`);
  }
}

// ---------- features.config.js ----------
const features = loadConfig('features.config.js', 'DOCUMENT_FEATURES');
if (features) {
  const entries = Object.entries(features);
  if (entries.length === 0) {
    fail('features.config.js 里没有任何开关');
  }
  for (const [key, value] of entries) {
    if (typeof value !== 'boolean') {
      fail(`功能开关 ${key} 必须是 true 或 false，当前为 ${typeof value}`);
    }
  }
}

// ---------- services.config.js ----------
const services = loadConfig('services.config.js', 'DOCUMENT_SERVICES');
if (services) {
  expectObject(services, 'giscus', ['repo', 'repoId', 'categoryId']);
  expectObject(services, 'oauth', ['clientId', 'exchangeUrl']);
  expectObject(services, 'music', ['api', 'localPlaylist']);

  // 这两个是保留字段，缺了不算错，但类型要对
  if (services.music && 'onlineSearch' in services.music &&
      typeof services.music.onlineSearch !== 'boolean') {
    fail('services.music.onlineSearch 必须是布尔值');
  }
  if (services.oauth && 'allowPublicProxy' in services.oauth &&
      typeof services.oauth.allowPublicProxy !== 'boolean') {
    fail('services.oauth.allowPublicProxy 必须是布尔值');
  }
}

// ---------- 功能与服务的联动检查 ----------
if (features && services) {
  if (features.comments === true && !services.giscus.repoId) {
    fail('comments 已开启，但 services.giscus.repoId 为空，评论区会显示占位提示');
  }
  if (features.onlineEditor === true && !services.oauth.clientId &&
      !services.oauth.exchangeUrl) {
    fail('onlineEditor 已开启，但 OAuth 未配置；编辑器会退回令牌方式，这是允许的，'
      + '但请确认你确实要这样');
  }
}

// ---------- 输出 ----------
if (problems.length) {
  console.error(`配置文件检查发现 ${problems.length} 个问题：`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

console.log('配置文件检查通过：site / features / services 结构合法。');
