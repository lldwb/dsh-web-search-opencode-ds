// dsh-web-search-opencode-ds 浏览器半的接线测试：
// 配置表单注册在官方配置槽 `plugins.row.config`（key = <包名>#<行 id>），
// 不再占用只供官方内置设置页使用的 `plugins.item` 槽。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const SOURCE = readFileSync(new URL('../client.js', import.meta.url), 'utf8');
const ROW_KEY = 'dsh-web-search-opencode-ds#web-search-opencode-ds';

/** 用最小 window 夹具执行手写 bundle，取回 ModuleLoader 定义并调用 factory。 */
function loadClientModule() {
  let definition;
  const window = {
    __ModuleLoader__: {
      load(def) {
        definition = def;
      },
    },
  };
  new Function('window', SOURCE)(window);
  assert.ok(definition, 'client.js 必须调用 window.__ModuleLoader__.load');
  assert.equal(definition.id, 'dsh-web-search-opencode-ds');

  class FakeStore {
    constructor(value) {
      this.value = value;
    }
    set(value) {
      this.value = value;
    }
    get() {
      return this.value;
    }
  }
  class FakeFormModel {
    constructor(scope, specs, secrets) {
      this.scope = scope;
      this.specs = specs;
      this.secrets = secrets;
      this.fields = new Map();
    }
    bind(project) {
      this.store = new FakeStore(project());
      return this.store;
    }
    field(name) {
      return this.fields.get(name) ?? { text: '', overridden: false, invalid: false };
    }
    shell() {
      return { available: true, writable: true, dirty: false, invalid: false, saving: false, failed: false };
    }
    actions() {
      return {
        edit() {},
        resetField() {},
        save() {},
        discard() {},
      };
    }
    dispose() {}
  }
  const jsx = (type, props) => ({ type, props });
  const jsxRuntime = { jsx, jsxs: jsx, Fragment: Symbol('Fragment') };
  const P = {
    SettingsFormModel: FakeFormModel,
    settingsTextField: (field) => ({ field }),
    settingsNumberField: (field) => ({ field }),
    SettingsForm: 'SettingsForm',
    SettingsSecretField: 'SettingsSecretField',
    SettingsValueField: 'SettingsValueField',
    Switch: 'Switch',
  };
  const requireStub = (specifier) => {
    if (specifier === 'react/jsx-runtime') return jsxRuntime;
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives') return P;
    throw new Error(`unexpected require: ${specifier}`);
  };
  return definition.factory(requireStub);
}

/** 构造浏览器半 apply 所需的假 ctx，记录槽位注入、注册与效果。 */
function createCtx() {
  const registrations = [];
  const injectNames = [];
  const whileServed = [];
  const effects = [];
  const locales = [];
  const scope = {
    getSnapshot: () => ({
      status: 'ready',
      value: {
        apiKeyEnv: 'OPENCODE_API_KEY',
        baseURL: '',
        model: 'deepseek-v4-pro',
        maxUses: 5,
        overrideOfficial: true,
        goMode: true,
      },
      base: {},
      user: {},
      writable: true,
      revision: 1,
    }),
    subscribe: () => () => {},
    mutate: async () => true,
  };
  const ctx = {
    locale: {
      bind: () => (key) => key,
      register: (ns, dictionaries) => {
        locales.push({ ns, dictionaries });
        return () => {};
      },
    },
    remote: {
      credentials: {
        describe: async (refs) => ({
          ok: true,
          value: Object.fromEntries(refs.map((ref) => [ref, { configured: false, writable: true }])),
        }),
        set: async () => {},
      },
      $on: () => () => {},
    },
    configForms: {
      get: (ns) => {
        assert.equal(ns, 'web-search-opencode-ds');
        return scope;
      },
      whileServed: (names, fn) => {
        whileServed.push(names);
        return fn();
      },
    },
    slots: {
      inject: (name, fn) => {
        injectNames.push(name);
        return fn();
      },
      register: (options, component) => {
        registrations.push({ options, component });
        return () => {};
      },
    },
    effect: (fn) => {
      const dispose = fn();
      effects.push(dispose);
      return () => {};
    },
  };
  return { ctx, registrations, injectNames, whileServed, effects, locales };
}

test('client.js 不再出现 plugins.item，注册为 plugins.row.config 且 key = 包名#行 id', () => {
  assert.equal(SOURCE.includes('plugins.item'), false, '旧 plugins.item 槽位不应残留');
  const mod = loadClientModule();
  assert.equal(mod.ROW_CONFIG_KEY, ROW_KEY);
  assert.equal(mod.SETTINGS_NS, 'web-search-opencode-ds');
  assert.deepEqual(mod.inject, ['slots', 'locale', 'remote', 'remote.credentials', 'configForms']);

  const { ctx, registrations, injectNames, whileServed, effects, locales } = createCtx();
  mod.apply(ctx);

  assert.deepEqual(whileServed, [['web-search-opencode-ds']]);
  assert.deepEqual(injectNames, ['plugins.row.config'], '只向官方行配置槽注册一次');
  assert.equal(registrations.length, 1);
  const { options, component } = registrations[0];
  assert.equal(options.name, 'plugins.row.config');
  assert.equal(options.key, ROW_KEY);
  assert.equal(options.locale, 'settings.webSearchOpenCode');
  assert.equal('id' in options, false, 'keyed 槽位用 key 而非 list 槽位的 id');
  assert.equal('order' in options, false);
  assert.equal('label' in options, false);
  assert.equal(typeof component, 'function');
  assert.equal(locales.length, 1);
  assert.equal(locales[0].ns, 'settings.webSearchOpenCode');

  const face = options.inject();
  assert.ok(face.hooks && face.hooks.webSearchCard, '表单状态 store 仍通过 hooks 注入');
  assert.equal(typeof face.edit, 'function');
  assert.equal(typeof face.resetField, 'function');
  assert.equal(typeof face.save, 'function');
  assert.equal(typeof face.discard, 'function');
  for (const dispose of effects) {
    if (typeof dispose === 'function') dispose();
  }
});

test('WebSearchCard 按 PluginConfigViewProps 的 view 渲染 summary 与 page', () => {
  const mod = loadClientModule();
  const { ctx, registrations, effects } = createCtx();
  mod.apply(ctx);
  const { component } = registrations[0];
  const t = (key) => `copy:${key}`;
  const state = {
    writable: true,
    apiKeyWritable: true,
    apiKeyConfigured: false,
    apiKey: { text: '', overridden: false, invalid: false },
    baseURL: { text: '', overridden: false, invalid: false },
    model: { text: 'deepseek-v4-pro', overridden: false, invalid: false },
    maxUses: { text: '5', overridden: false, invalid: false },
    overrideOfficial: { text: 'true', overridden: false, invalid: false },
    goMode: { text: 'true', overridden: false, invalid: false },
  };
  const baseProps = {
    t,
    useWebSearchCard: (selector) => selector(state),
    edit() {},
    resetField() {},
    save() {},
    discard() {},
  };

  assert.equal(component({ ...baseProps, view: 'summary' }), 'copy:description');

  const page = component({ ...baseProps, view: 'page' });
  assert.equal(page.type, 'SettingsForm');
  assert.equal(page.props.onSave, baseProps.save);
  assert.equal(Array.isArray(page.props.children), true);
  assert.equal(page.props.children.length, 6);
  for (const dispose of effects) {
    if (typeof dispose === 'function') dispose();
  }
});
