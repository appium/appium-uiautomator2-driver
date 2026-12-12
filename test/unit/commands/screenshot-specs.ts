import assert from 'node:assert/strict';
import {describe, it} from 'node:test';

import {parseSurfaceFlingerDisplays} from '../../../lib/commands/screenshot.js';

describe('Screenshot - parseSurfaceFlingerDisplays', function () {
  describe('physical displays', function () {
    it('should parse physical display with HWC display ID 0 (default)', function () {
      const output = 'Display 4619827259835644672 (HWC display 0): port=0 pnpId=GGL displayName="EMU_display_0"';
      const result = parseSurfaceFlingerDisplays(output);

      assert.ok('4619827259835644672' in result);
      assert.strictEqual(result['4619827259835644672'].id, '4619827259835644672');
      assert.strictEqual(result['4619827259835644672'].isDefault, true);
      assert.strictEqual(result['4619827259835644672'].name, 'EMU_display_0');
    });

    it('should parse physical display with non-default HWC display ID', function () {
      const output = 'Display 4619827259835644672 (HWC display 1): port=0 pnpId=GGL displayName="External Display"';
      const result = parseSurfaceFlingerDisplays(output);

      assert.ok('4619827259835644672' in result);
      assert.strictEqual(result['4619827259835644672'].id, '4619827259835644672');
      assert.strictEqual(result['4619827259835644672'].isDefault, false);
      assert.strictEqual(result['4619827259835644672'].name, 'External Display');
    });

    it('should parse physical display with HWC display ID 2', function () {
      const output = 'Display 4619827259835644672 (HWC display 2): port=1 pnpId=HDMI displayName="HDMI Display"';
      const result = parseSurfaceFlingerDisplays(output);

      assert.ok('4619827259835644672' in result);
      assert.strictEqual(result['4619827259835644672'].id, '4619827259835644672');
      assert.strictEqual(result['4619827259835644672'].isDefault, false);
      assert.strictEqual(result['4619827259835644672'].name, 'HDMI Display');
    });
  });

  describe('physical displays without identification data', function () {
    // SurfaceFlinger prints port, pnpId and displayName only when the display reports a valid EDID.
    // Otherwise the line ends with the reason, as on a Pixel 2 with Android 11:
    it('should parse a display that has no identification data', function () {
      const output = 'Display 0 (HWC display 0): no identification data';
      const result = parseSurfaceFlingerDisplays(output);

      assert.deepStrictEqual(result, {'0': {id: '0', isDefault: true, name: undefined}});
    });

    it('should parse each wording SurfaceFlinger uses for missing or unusable identification data', function () {
      const output = `Display 0 (HWC display 0): no display identification data
Display 1 (HWC display 1): empty display identification data
Display 2 (HWC display 2): unknown format for display identification data
Display 3 (HWC display 3): unknown identification data: 0 ff
Display 4 (HWC display 4): invalid EDID`;
      const result = parseSurfaceFlingerDisplays(output);

      assert.deepStrictEqual(Object.keys(result), ['0', '1', '2', '3', '4']);
      assert.strictEqual(result['0'].isDefault, true);
      for (const id of ['1', '2', '3', '4']) {
        assert.strictEqual(result[id].isDefault, false);
        assert.strictEqual(result[id].name, undefined);
      }
    });

    it('should parse a display without identification data next to one with a name', function () {
      const output = `Display 0 (HWC display 0): no display identification data
Display 4619827259835644673 (HWC display 1): port=1 pnpId=HDMI displayName="External Display"`;
      const result = parseSurfaceFlingerDisplays(output);

      assert.deepStrictEqual(result['0'], {id: '0', isDefault: true, name: undefined});
      assert.strictEqual(result['4619827259835644673'].name, 'External Display');
      assert.strictEqual(result['4619827259835644673'].isDefault, false);
    });
  });

  describe('virtual displays', function () {
    it('should parse virtual display with displayName', function () {
      const output =
        'Display 11529215049243506835 (Virtual display): displayName="Emulator 2D Display" uniqueId="virtual:com.android.emulator.multidisplay:1234562"';
      const result = parseSurfaceFlingerDisplays(output);

      assert.ok('11529215049243506835' in result);
      assert.strictEqual(result['11529215049243506835'].id, '11529215049243506835');
      assert.strictEqual(result['11529215049243506835'].isDefault, false); // Virtual displays are never default
      assert.strictEqual(result['11529215049243506835'].name, 'Emulator 2D Display');
    });

    it('should parse virtual display with different uniqueId format', function () {
      const output =
        'Display 11529215049243506835 (Virtual display): displayName="Virtual Screen" uniqueId="virtual:test:789"';
      const result = parseSurfaceFlingerDisplays(output);

      assert.ok('11529215049243506835' in result);
      assert.strictEqual(result['11529215049243506835'].id, '11529215049243506835');
      assert.strictEqual(result['11529215049243506835'].isDefault, false);
      assert.strictEqual(result['11529215049243506835'].name, 'Virtual Screen');
    });
  });

  describe('multiple displays', function () {
    it('should parse multiple physical displays with correct default detection', function () {
      const output = `Display 4619827259835644672 (HWC display 0): port=0 pnpId=GGL displayName="First Display"
Display 4619827259835644673 (HWC display 1): port=1 pnpId=HDMI displayName="Second Display"`;
      const result = parseSurfaceFlingerDisplays(output);

      assert.ok('4619827259835644672' in result);
      assert.ok('4619827259835644673' in result);
      assert.strictEqual(result['4619827259835644672'].isDefault, true);
      assert.strictEqual(result['4619827259835644673'].isDefault, false);
    });

    it('should parse mixed physical and virtual displays', function () {
      const output = `Display 4619827259835644672 (HWC display 0): port=0 pnpId=GGL displayName="Physical Display"
Display 11529215049243506835 (Virtual display): displayName="Emulator 2D Display" uniqueId="virtual:com.android.emulator.multidisplay:1234562"`;
      const result = parseSurfaceFlingerDisplays(output);

      assert.ok('4619827259835644672' in result);
      assert.ok('11529215049243506835' in result);
      assert.strictEqual(result['4619827259835644672'].id, '4619827259835644672');
      assert.strictEqual(result['4619827259835644672'].isDefault, true);
      assert.strictEqual(result['4619827259835644672'].name, 'Physical Display');
      assert.strictEqual(result['11529215049243506835'].id, '11529215049243506835');
      assert.strictEqual(result['11529215049243506835'].isDefault, false);
      assert.strictEqual(result['11529215049243506835'].name, 'Emulator 2D Display');
    });

    it('should handle multiple virtual displays', function () {
      const output = `Display 11529215049243506835 (Virtual display): displayName="Virtual 1" uniqueId="virtual:test:1"
Display 11529215049243506836 (Virtual display): displayName="Virtual 2" uniqueId="virtual:test:2"`;
      const result = parseSurfaceFlingerDisplays(output);

      assert.ok('11529215049243506835' in result);
      assert.ok('11529215049243506836' in result);
      assert.strictEqual(result['11529215049243506835'].isDefault, false);
      assert.strictEqual(result['11529215049243506836'].isDefault, false);
    });
  });

  describe('edge cases', function () {
    it('should handle empty input', function () {
      const result = parseSurfaceFlingerDisplays('');
      assert.deepStrictEqual(result, {});
    });

    it('should handle input with no displays', function () {
      const result = parseSurfaceFlingerDisplays('Some other text\nMore text');
      assert.deepStrictEqual(result, {});
    });

    it('should handle displayName with special characters', function () {
      const output =
        'Display 4619827259835644672 (HWC display 0): port=0 pnpId=GGL displayName="Display with spaces & symbols!@#"';
      const result = parseSurfaceFlingerDisplays(output);

      assert.strictEqual(result['4619827259835644672'].name, 'Display with spaces & symbols!@#');
    });

    it('should handle displayName at different positions in the line', function () {
      const output = 'Display 4619827259835644672 (HWC display 0): displayName="Early Name" port=0 pnpId=GGL';
      const result = parseSurfaceFlingerDisplays(output);

      assert.strictEqual(result['4619827259835644672'].name, 'Early Name');
    });

    it('should handle multiple properties after displayName', function () {
      const output =
        'Display 4619827259835644672 (HWC display 0): port=0 pnpId=GGL displayName="My Display" extraProp="value" anotherProp=123';
      const result = parseSurfaceFlingerDisplays(output);

      assert.strictEqual(result['4619827259835644672'].name, 'My Display');
    });
  });
});
