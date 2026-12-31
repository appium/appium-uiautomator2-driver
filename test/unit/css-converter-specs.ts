import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {errors} from 'appium/driver.js';

import {cssToNativeLocator, CLASS_CHAIN_STRATEGY, PREDICATE_STRATEGY} from '../../lib/css/index.js';

describe('css-converter.js', function () {
  describe('simple cases', function () {
    const predicateCases: Array<[string, string]> = [
      ['android.widget.TextView', "class == 'android.widget.TextView'"],
      ['TextView', "(class == 'TextView' OR class ENDSWITH '.TextView')"],
      ['.TextView', "(class == 'TextView' OR class ENDSWITH '.TextView')"],
      ['SpinnerItem', "(class == 'SpinnerItem' OR class ENDSWITH '.SpinnerItem')"],
      ['.widget.TextView', "(class == 'widget.TextView' OR class ENDSWITH '.widget.TextView')"],
      ['.android.widget.TextView', "(class == 'android.widget.TextView' OR class ENDSWITH '.android.widget.TextView')"],
      [
        '.android.widget.TextView[text=foo]',
        "(class == 'android.widget.TextView' OR class ENDSWITH '.android.widget.TextView') AND text == 'foo'",
      ],
      ['*', 'TRUEPREDICATE'],
      ['*[checkable=true]', 'checkable == true'],
      ['*[checkable=false]', 'checkable == false'],
      ['*[checkable]', 'checkable == true'],
      ['*:checked', 'checked == true'],
      ['*[checked]', 'checked == true'],
      [
        'TextView[description="Some description"]',
        "(class == 'TextView' OR class ENDSWITH '.TextView') AND content-desc == 'Some description'",
      ],
      ['*[description]', "content-desc != nil AND content-desc != ''"],
      ['*[resource-id]', "resource-id != nil AND resource-id != ''"],
      ['*[description=""]', "content-desc == ''"],
      ['*[description^=blah]', "content-desc BEGINSWITH[c] 'blah'"],
      ['*[description$=bar]', "content-desc ENDSWITH 'bar'"],
      ['*[description*=bar]', "content-desc CONTAINS[c] 'bar'"],
      ['*[text*=bar]', "text CONTAINS[c] 'bar'"],
      ['*[package-name="com.example"]', "package == 'com.example'"],
      ['#identifier[description=foo]', "resource-id == 'android:id/identifier' AND content-desc == 'foo'"],
      ['*[id=foo]', "resource-id == 'android:id/foo'"],
      ['*[id="com.example:id/foo"]', "resource-id == 'com.example:id/foo'"],
      ['*[resource-id$=submit]', "resource-id ENDSWITH 'submit'"],
      ['*[resource-id^=checkout]', "resource-id BEGINSWITH 'checkout'"],
      ['*[resource-id*=out_sub]', "resource-id CONTAINS 'out_sub'"],
      ['*[description$="hello [ ^ $ . | ? * + ( ) world"]', "content-desc ENDSWITH 'hello [ ^ $ . | ? * + ( ) world'"],
      ['*[text="a\\\\b"]', "text == 'a\\\\b'"],
      ['*[text="a`b"]', "text == 'a`b'"],
      ['TextView:iNdEx(4)', "(class == 'TextView' OR class ENDSWITH '.TextView') AND index == 4"],
      ['*:long-clickable', 'long-clickable == true'],
      ['*[lOnG-cLiCkAbLe]', 'long-clickable == true'],
      ['*:nth-child(3)', 'index == 3'],
      ['*[index="03"]', 'index == 3'],
      ['*[index="9007199254740991"]', 'index == 9007199254740991'],
      ['*[clickable=true], *[clickable=false]', 'clickable == true'],
      ['*[text~="Save As"]', 'FALSEPREDICATE'],
      ['*[text~=""]', 'FALSEPREDICATE'],
      [
        '*[text~="Save\u00a0As"]',
        `text MATCHES '(?s)(.*[ \\\\t\\\\r\\\\n\\\\f])?Save\u00a0As([ \\\\t\\\\r\\\\n\\\\f].*)?'`,
      ],
      [
        '*[description~="word"]',
        "content-desc MATCHES '(?s)(.*[ \\\\t\\\\r\\\\n\\\\f])?word([ \\\\t\\\\r\\\\n\\\\f].*)?'",
      ],
      // regex metacharacters of the word are escaped before the backslashes are escaped by the quoting
      ['*[text~="$9.99"]', "text MATCHES '(?s)(.*[ \\\\t\\\\r\\\\n\\\\f])?\\\\$9\\\\.99([ \\\\t\\\\r\\\\n\\\\f].*)?'"],
      ['*[text="Don\'t allow"]', "text == 'Don\\'t allow'"],
      ['*[class-name="android.widget.Button"]', "class == 'android.widget.Button'"],
    ];
    const classChainCases: Array<[string, string]> = [
      ['*:instance(3)', '**/*[4]'],
      // the largest instance whose 1-based position is still exact
      ['*:instance(9007199254740990)', '**/*[9007199254740991]'],
      ['*[clickable=true]:instance(0)', '**/*[`clickable == true`][1]'],
      [
        'android.widget.TextView[checkable] android.widget.WidgetView[focusable]:nth-child(1)',
        '**/android.widget.TextView[`checkable == true`]/**/android.widget.WidgetView[`focusable == true AND index == 1`]',
      ],
      ['* *[clickable=true][focused]', '**/*/**/*[`clickable == true AND focused == true`]'],
      ['android.widget.ListView android.widget.TextView', '**/android.widget.ListView/**/android.widget.TextView'],
      ['android.widget.ListView > android.widget.TextView', '**/android.widget.ListView/android.widget.TextView'],
      [
        'ListView > TextView:instance(1)',
        "**/*[`(class == 'ListView' OR class ENDSWITH '.ListView')`]/*[`(class == 'TextView' OR class ENDSWITH '.TextView')`][2]",
      ],
      [
        'android.widget.FrameLayout#content > .widget.Button[text^=OK]',
        "**/android.widget.FrameLayout[`resource-id == 'android:id/content'`]/*[`(class == 'widget.Button' OR class ENDSWITH '.widget.Button') AND text BEGINSWITH[c] 'OK'`]",
      ],
      // backticks delimit the predicate of a class chain step, so they are doubled there
      ['*[text="Don\'t `Save`"]:instance(0)', "**/*[`text == 'Don\\'t ``Save``'`][1]"],
    ];
    for (const [strategy, cases] of [
      [PREDICATE_STRATEGY, predicateCases],
      [CLASS_CHAIN_STRATEGY, classChainCases],
    ] as const) {
      for (const [cssSelector, selector] of cases) {
        it(`should convert '${cssSelector}' to '${selector}' (${strategy})`, async function () {
          assert.deepStrictEqual(await cssToNativeLocator(cssSelector), {strategy, selector});
        });
      }
    }
  });
  describe('app package', function () {
    const appPackage = 'com.example.shop';
    const cases: Array<[string, string, string]> = [
      ['#submit', PREDICATE_STRATEGY, "resource-id == 'com.example.shop:id/submit'"],
      ['*[id=submit]:instance(0)', CLASS_CHAIN_STRATEGY, "**/*[`resource-id == 'com.example.shop:id/submit'`][1]"],
      ['*[id="com.android.settings:id/title"]', PREDICATE_STRATEGY, "resource-id == 'com.android.settings:id/title'"],
      // prefix matches are not qualified with the app package
      ['*[resource-id^="btn_"]', PREDICATE_STRATEGY, "resource-id BEGINSWITH 'btn_'"],
    ];
    for (const [cssSelector, strategy, selector] of cases) {
      it(`should convert '${cssSelector}' to '${selector}' with the '${appPackage}' app package`, async function () {
        assert.deepStrictEqual(await cssToNativeLocator(cssSelector, appPackage), {strategy, selector});
      });
    }

    const unqualifiedCases: Array<[string, string, string]> = [
      ['#submit', PREDICATE_STRATEGY, "resource-id == 'submit'"],
      ['*[id=submit]', PREDICATE_STRATEGY, "resource-id == 'submit'"],
      ['#list > *[id=submit]', CLASS_CHAIN_STRATEGY, "**/*[`resource-id == 'list'`]/*[`resource-id == 'submit'`]"],
      ['*[id="com.android.settings:id/title"]', PREDICATE_STRATEGY, "resource-id == 'com.android.settings:id/title'"],
    ];
    for (const [cssSelector, strategy, selector] of unqualifiedCases) {
      it(`should convert '${cssSelector}' to '${selector}' if the id autocompletion is disabled`, async function () {
        assert.deepStrictEqual(await cssToNativeLocator(cssSelector, appPackage, true), {strategy, selector});
      });
    }
  });
  describe('unsupported css', function () {
    const testCases: Array<[string, string]> = [
      ['*[checked="ItS ChEcKeD"]', 'Unsupported'],
      ['*[foo="bar"]', 'Unsupported'],
      ['*:checked("ischecked")', 'Unsupported'],
      ['p ~ a', 'Unsupported'],
      ['*::before', 'Unsupported'],
      [`This isn't valid[ css`, 'Invalid'],
      ['*[text="OK"', 'Invalid'],
      // index and instance only equal a whole number, a negative position would count from the end
      ['TextView:instance(-2)', 'Invalid'],
      ['TextView:instance(-1)', 'Invalid'],
      ['TextView:instance(1.5)', 'Invalid'],
      ['TextView:instance(abc)', 'Invalid'],
      ['TextView:index(-1)', 'Invalid'],
      ['*[index]', 'Invalid'],
      ['*[index*="3"]', 'Invalid'],
      ['*[instance*="1"]', 'Invalid'],
      // a larger value would be rounded
      ['*[index="9007199254740992"]', 'Invalid'],
      ['*[index="9007199254740993"]', 'Invalid'],
      ['TextView:instance(9007199254740991)', 'Invalid'],
    ];
    for (const [cssSelector, kind] of testCases) {
      it(`should reject '${cssSelector}' as '${kind} CSS selector'`, async function () {
        await assert.rejects(cssToNativeLocator(cssSelector), (err: Error) => {
          assert.ok(err instanceof errors.InvalidSelectorError);
          assert.equal(err.message, `${kind} CSS selector '${cssSelector}'`);
          return true;
        });
      });
    }
    const reasons: Array<[string, string]> = [
      [
        '*[index]',
        "'index' must be a whole number from 0 to 9007199254740991, compared with '='. no value is given instead",
      ],
      ['*[index*="3"]', "compared with '='. '3' is given with '*=' instead"],
    ];
    for (const [cssSelector, reason] of reasons) {
      it(`should say why '${cssSelector}' is rejected`, async function () {
        await assert.rejects(cssToNativeLocator(cssSelector), (err: Error) => {
          assert.ok(err.cause instanceof Error);
          assert.ok(err.cause.message.includes(reason), err.cause.message);
          return true;
        });
      });
    }
  });
});
