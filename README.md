# Open Mono S

Open Mono S is a custom cut of [OpenMono](https://github.com/anomalyco/openmono),
a monospace family for code and terminals by Anomaly. It has no ligatures,
and its only zero is the tall-slashed zero of OpenMono Kinky.

This repository is a fork of
[anomalyco/openmono](https://github.com/anomalyco/openmono). It adds one
script, [`script/build-custom.sh`](script/build-custom.sh), that builds Open
Mono S from the compiled OpenMono fonts in [`fonts/`](fonts/). Everything else
comes from the original repository. For the styles, the alternates, OpenMono
Nerd, OpenMono Kinky, the website and the releases, see the
[original repository](https://github.com/anomalyco/openmono) and
[openmono.com](https://openmono.com).

- [What changes](#what-changes)
- [Build](#build)
- [Install](#install)
- [Use in a terminal or an editor](#use-in-a-terminal-or-an-editor)
- [How the script works](#how-the-script-works)
- [Credits](#credits)
- [License](#license)

## What changes

| | OpenMono | Open Mono S |
|-|-|-|
| Ligatures | 55 code ligatures in `calt` | None. `->` and `!=` stay as typed |
| Zero | Zero with a dot, tall slash with `cv01` | Zero with a tall slash, always |
| Other alternates | `cv02` to `cv04` | `cv02` to `cv04`, the same |

The zero is the same shape as the zero of OpenMono Kinky, point for point.
So are the superscript, subscript and old-style zeros, and the zero in every
other character made from it, such as `⅒`.

Everything else is the same as OpenMono: the cells and widths, every
character, the accents and other marks, fractions and the per-language
forms. The punctuation pairs that OpenMono moves closer, such as `//` and
`??`, stay plain, because that spacing is part of the ligature feature.

The script builds two families. Each has its own name, so it installs next
to the released fonts:

| Family | Built from | Styles | For |
|-|-|-|-|
| `Open Mono S` | OpenMono | 90: 9 weights × 5 widths, upright and italic | Editors and the web. The default |
| `Open Mono S Nerd` | OpenMono Nerd | 4: Regular, Bold, Italic, Bold Italic | Terminals. Every character is one cell wide, with the Nerd Fonts icons |

## Build

You need [uv](https://docs.astral.sh/uv/) or Python 3.11 or later. The
script runs with fontTools 4.69.1 and Brotli 1.2.1. With uv, `uvx` runs it.
Without uv, the script makes a virtual environment in `script/.venv` the
first time and reuses it.

From the root of the repository:

```sh
# Open Mono S, 90 styles, into dist/OpenMonoS
script/build-custom.sh

# Open Mono S Nerd, 4 styles, into dist/OpenMonoSNerd
script/build-custom.sh --base nerd
```

Each build writes TTF files to `ttf/` and WOFF2 files to `woff2/` in its
output folder. It builds the styles in parallel.

| Option | What it does |
|-|-|
| `--base openmono` or `--base nerd` | The family to build from. `openmono` is the default |
| `--name "<name>"` | The family name. The default is `Open Mono S` from `openmono` and `Open Mono S Nerd` from `nerd`. The file names use the name without spaces |
| `--out <folder>` | The output folder. The default is `dist/<name without spaces>` |
| `--style <style>` | Build only this style, such as `Regular` or `CondensedLightItalic`. Repeat it for more styles |
| `--no-woff2` | Write TTF files only |
| `--latin-only` | Keep only the Latin letters of Western and Central European languages. Drops other alphabets (Greek, Cyrillic, Armenian), Vietnamese, rare and phonetic Latin letters, and the optional letters `cv02` to `cv04`. Digits, punctuation, symbols, marks and icons stay, and so does the ohm sign `Ω`. The files are about a quarter of the size |
| `--no-zero-check` | Build without checking the zero against OpenMono Kinky |

For example, the regular and bold styles of the condensed width, as TTF
only:

```sh
script/build-custom.sh --style Condensed --style CondensedBold --no-woff2
```

To give the Nerd build the plain name, pass `--name`:

```sh
script/build-custom.sh --base nerd --name "Open Mono S"
```

It installs as `Open Mono S` and writes to `dist/OpenMonoS`, with the icons
and the one-cell symbols of OpenMono Nerd. Install only one of the two
builds under that name, because two families with the same name clash in
the font list. Building one replaces the other in `dist/OpenMonoS`.

To build with Western Latin letters only, and keep it next to the full build, pass
`--latin-only` with its own name:

```sh
script/build-custom.sh --latin-only --name "Open Mono S Latin"
```

Without `--name`, it installs as `Open Mono S` and replaces the full build
in `dist/OpenMonoS`. Text in Greek, Cyrillic or Armenian then shows in your
system's fallback font, and so does text in Vietnamese or with rare Latin
letters such as `ƒ`, `ǅ` or `ɐ`. Latin Extended-A stays, so Polish, Czech,
Turkish, Hungarian, the Baltic languages and the rest of Central Europe
work, and so does Romanian (`Ș`, `Ț`) and the capital `ẞ`.

A style name is the part of the OpenMono file name after `OpenMono-`. The
[original README](https://github.com/anomalyco/openmono#styles) has the
table of all 90.

Each build replaces its output folder, so the folder holds exactly the
styles of the last build. If any style fails a check, the build stops and
leaves the output folder as it was. If the output folder exists, the
build deletes it and everything in it, including files it did not write.
It refuses only a folder that holds the repository or your home folder.

## Install

Build first. Then install the files in `ttf/`.

### macOS

```sh
cp dist/OpenMonoS/ttf/*.ttf ~/Library/Fonts/
```

Or open the files in Font Book and click **Install**.

### Linux

```sh
mkdir -p ~/.local/share/fonts/OpenMonoS
cp dist/OpenMonoS/ttf/*.ttf ~/.local/share/fonts/OpenMonoS/
fc-cache -f
```

### Windows

Select the files in `ttf`, right-click them, then click **Install**.

For Open Mono S Nerd, use `dist/OpenMonoSNerd/ttf` in place of
`dist/OpenMonoS/ttf`.

## Use in a terminal or an editor

In a terminal, use `Open Mono S Nerd` (build it with `--base nerd`):

| Terminal | Setting |
|-|-|
| Ghostty | `font-family = Open Mono S Nerd` |
| WezTerm | `config.font = wezterm.font("Open Mono S Nerd")` |
| kitty | `font_family Open Mono S Nerd` |
| Alacritty | `[font.normal]` `family = "Open Mono S Nerd"` |
| iTerm2 | Settings > Profiles > Text > Font |

In an editor, use `Open Mono S`. In VS Code's `settings.json`:

```jsonc
{
  "editor.fontFamily": "Open Mono S",
  "terminal.integrated.fontFamily": "Open Mono S Nerd"
}
```

There are no ligatures to turn off. To turn on an alternate letter, set
`cv02`, `cv03` or `cv04` as you would for OpenMono. See
[Alternates](https://github.com/anomalyco/openmono#alternates) in the
original README.

## How the script works

[`script/build_custom.py`](script/build_custom.py) does the work, and
[`script/build-custom.sh`](script/build-custom.sh) runs it with the pinned
fontTools and Brotli. For each style, it:

1. Gives the zero and every glyph made from it the outline and width of its
   `cv01` form, the tall-slashed zero.
2. Drops `cv01`, `calt`, `dlig` and Iosevka's per-language ligature sets,
   with every glyph that only they reach.
3. With `--latin-only`, drops the letters of every script but Latin, the
   Latin letters outside ASCII, Latin-1 and Latin Extended-A (Vietnamese,
   rare and phonetic letters), and the optional letters `cv02` to `cv04`,
   with every glyph that only they reach. It keeps the ohm sign, and clears
   the code pages of the dropped languages so the system does not pick the
   font for them.
4. Renames the family, and replaces the description with one that says
   what changed.
5. Checks the result before it writes any file:
   - The font has the same characters, at the same widths. With
     `--latin-only`, it has exactly the characters it means to keep.
   - No dropped feature is left, and every other feature is still there.
   - Every mark still attaches to its letter as before.
   - The zero matches the zero of the same style of OpenMono Kinky, from
     `fonts/OpenMonoKinky/ttf`, in outline and width.

## Credits

- [OpenMono](https://github.com/anomalyco/openmono), OpenMono Nerd and
  OpenMono Kinky by [Anomaly](https://anoma.ly). Open Mono S is built
  from their fonts and is not made or endorsed by Anomaly.
- [Iosevka](https://github.com/be5invis/Iosevka) by Belleve Invis, which
  OpenMono is built on.
- [Nerd Fonts](https://www.nerdfonts.com) by Ryan L McIntyre, for the icons
  in OpenMono Nerd. Each icon set has its own license:
  [`fonts/OpenMonoNerd/NERD-FONTS.md`](fonts/OpenMonoNerd/NERD-FONTS.md)
  lists them.

## License

Open Mono S is a Modified Version of OpenMono under the
[SIL Open Font License 1.1](OFL.txt), the same license as OpenMono.
[`OFL.txt`](OFL.txt) has the copyright notices and the license text.

You can use the fonts for anything, including commercial work. You can
change them and share your changes under the same license. You cannot sell
the fonts on their own.
