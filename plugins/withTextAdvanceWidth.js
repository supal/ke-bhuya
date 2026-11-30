/**
 * Android 15+ makes TextView break lines by glyph bounds (useBoundsForWidth)
 * for apps that target SDK 35 or later, while React Native measures text by
 * advance widths. Bangla vowel signs reach past their advance, so a label
 * measured to fit on one line can wrap when drawn, and the wrapped word is
 * clipped away ("শহীদ মিনার" shows as "শহীদ"). Giving every TextView a base
 * style that turns useBoundsForWidth off makes drawing match measuring again.
 */
const { AndroidConfig, withAndroidStyles } = require('expo/config-plugins');

const STYLE_NAME = 'AdvanceWidthTextView';

module.exports = function withTextAdvanceWidth(config) {
  return withAndroidStyles(config, (cfg) => {
    let styles = cfg.modResults;
    styles = AndroidConfig.Styles.assignStylesValue(styles, {
      add: true,
      parent: { name: STYLE_NAME, parent: '@android:style/Widget.TextView' },
      name: 'android:useBoundsForWidth',
      value: 'false',
      targetApi: '35',
    });
    styles = AndroidConfig.Styles.assignStylesValue(styles, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'android:textViewStyle',
      value: `@style/${STYLE_NAME}`,
    });
    cfg.modResults = styles;
    return cfg;
  });
};
