# dsh-theme-kit

[中文说明](./README.zh.md)

Pick any accent color for the DeepSeek Harness (DSH) Web GUI.

Theme packs replace the whole look of the interface. **dsh-theme-kit** keeps the
built-in light and dark design and changes one thing well: the accent color.
Choose any color and both palettes are derived from it automatically.

## Features

- **Swatch board** with 12 common colors, applied in one click.
- **Native color picker** for anything else.
- **Hex field** that accepts `#RGB` and `#RRGGBB` values.
- **Automatic light and dark palettes.** The accent you pick drives primary and
  send buttons, links, focus rings, selected borders, toast actions, document
  selection, the update badge and the active sidebar item, in both appearances.
- **Follows Appearance.** It works with the light, dark and system modes under
  Settings → General → Appearance instead of replacing them.
- **Stored in your profile.** The choice survives restarts and applies to every
  window that opens the GUI.
- **Easy to undo.** Turn the plugin off to get the default blue accents back.

## Install

A release has not been published to npm yet. Until then, install this folder
locally: open **Plugins → Add plugin** and select the repository folder.

Once the first release is published:

```sh
dsh plugin add @hitangjun/dsh-theme-kit
```

## Use

1. Open **Settings → General → Accent color**.
2. Click a swatch, open the color palette, or type a hex value. The interface
   re-tints as you go.
3. Switch **Settings → General → Appearance** to check the result in light and
   dark mode.

## How it works

The accent is a Host Config field named `accent`, so it is saved in the profile.
The client module turns that one value into 52 design-token overrides and hands
them to `ctx.theme.overrideTokens` as a single layer on top of the built-in
palettes. Nothing else in the interface is rewritten, so the plugin stays small
and keeps working when the appearance mode changes.

## Limitations

- Only surfaces that the design tokens drive are re-tinted.
- There is no contrast guard yet. White labels on a very light accent can be
  hard to read.
- Token names depend on the DSH version. This release was checked against the
  Harness build shipped in December 2026 (Electron 44.7.0, Node 24.21.0).
- Fonts, backgrounds and density are not configurable yet. See the
  [roadmap](./ROADMAP.md).

## Development

The plugin has no dependencies and no build step. It needs Node 24 or newer.

```sh
npm test
```

The tests load `client.js` the same way the DSH browser module system does and
check the derived palettes, the settings row, the locale tables and the npm
tarball contents.

To try a local change, install the folder through **Plugins → Add plugin**.

### Release

1. Update `CHANGELOG.md` and the `version` field in `package.json`.
2. Push a tag such as `v1.2.0`.
3. The release workflow runs the tests, verifies that the tag matches the
   package version, publishes the package to npm and attaches the `.tgz` to a
   GitHub Release. It needs an `NPM_TOKEN` secret with publish permission.

## Roadmap

Accent color is the first step. Later releases add fonts, spacing, backgrounds,
shareable color schemes and an open theme format. The week-by-week plan is in
[ROADMAP.md](./ROADMAP.md). New releases come out weekly; a week without a
change ships nothing.

## License

[MIT](./LICENSE)
