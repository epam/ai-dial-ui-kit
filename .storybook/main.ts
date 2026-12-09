import type { StorybookConfig } from '@storybook/react-vite';
import { mergeConfig, type PluginOption } from 'vite';
import svgr from 'vite-plugin-svgr';

/** Name `vite-plugin-dts` registers its Vite plugin under. */
const DECLARATIONS_PLUGIN_NAME = 'unplugin-dts';

/*
 * Storybook builds with the library's own `vite.config.ts`, plugins and all,
 * so `vite-plugin-dts` would emit declaration files into `storybook-static`.
 * The site needs none of them, and the plugin's `beforeWriteFile` hook maps
 * every declaration back to its source through `dist`, so under Storybook's
 * output directory it cannot find a single source and fails the build.
 */
const withoutDeclarations = (plugins: PluginOption[] = []): PluginOption[] =>
  plugins.flatMap((plugin) => {
    if (Array.isArray(plugin)) return withoutDeclarations(plugin);
    if (plugin && 'name' in plugin && plugin.name === DECLARATIONS_PLUGIN_NAME)
      return [];
    return [plugin];
  });

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    '@chromatic-com/storybook',
    '@storybook/addon-docs',
    '@storybook/addon-a11y',
    '@storybook/addon-vitest',
    'storybook-addon-pseudo-states',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  async viteFinal(config) {
    // `mergeConfig` concatenates plugin arrays, so the filtering happens first.
    return mergeConfig(
      { ...config, plugins: withoutDeclarations(config.plugins) },
      {
        plugins: [svgr()],
        resolve: {
          alias: {
            '@': '/src',
          },
        },
      },
    );
  },
};
export default config;
