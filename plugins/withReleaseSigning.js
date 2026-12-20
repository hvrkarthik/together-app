/**
 * Expo config plugin: sign release builds with an upload key read from the
 * environment instead of the debug keystore that `expo prebuild` generates.
 *
 *   TOGETHER_KEYSTORE_FILE      absolute path to the .jks / .keystore
 *   TOGETHER_KEYSTORE_PASSWORD  keystore password
 *   TOGETHER_KEY_ALIAS          key alias
 *   TOGETHER_KEY_PASSWORD       key password (defaults to the keystore password)
 *
 * When the variables are absent the build falls back to the debug key, so local
 * test builds keep working. Never commit a keystore or its passwords.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const MARK = '// together:release-signing';

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let src = cfg.modResults.contents;
    if (src.includes(MARK)) return cfg;

    src = src.replace(
      /signingConfigs \{\s*debug \{/,
      `signingConfigs {
        ${MARK}
        release {
            def ksFile = System.getenv('TOGETHER_KEYSTORE_FILE')
            if (ksFile) {
                storeFile file(ksFile)
                storePassword System.getenv('TOGETHER_KEYSTORE_PASSWORD')
                keyAlias System.getenv('TOGETHER_KEY_ALIAS')
                keyPassword System.getenv('TOGETHER_KEY_PASSWORD') ?: System.getenv('TOGETHER_KEYSTORE_PASSWORD')
            }
        }
        debug {`
    );

    src = src.replace(
      /(release \{\s*(?:\/\/[^\n]*\n\s*)*)signingConfig signingConfigs\.debug/,
      `$1signingConfig System.getenv('TOGETHER_KEYSTORE_FILE') ? signingConfigs.release : signingConfigs.debug`
    );

    cfg.modResults.contents = src;
    return cfg;
  });
};
