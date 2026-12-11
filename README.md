# wire-lang.org

The website of [Wire](https://github.com/wire-lang/wire): a fully static site built with [Astro](https://astro.build) and [Bun](https://bun.sh). The pages outside the docs (the homepage, the playground, What Wire rejects, and the comparison) are in `src/pages/` with the layout `src/layouts/Site.astro`. The docs under `/docs/` are [Starlight](https://starlight.astro.build).

## Commands

```sh
bun install          # once
bun run wasm         # put the playground's compiler in public/wire.wasm (see Playground)
bun run dev          # local server with reload
bun run build        # check the pages, then build the static site in dist/
bun run preview      # serve dist/
bun run check        # Biome, then the page checks (the build runs this first)
bun run format       # apply Biome's formatting and safe fixes
bun scripts/og.ts    # render public/og.png, the link preview image, with a real wire check run (needs Chrome)
bun scripts/icon.ts  # render public/apple-touch-icon.png from the favicon
```

[Biome](https://biomejs.dev) lints and formats the TypeScript, CSS, JSON and `.astro` files (`biome.json`). Its full support for `.astro` templates is on, so it sees what a template uses. It does not read MDX.

## What the build needs

- `wire`, at the version in `package.json` (`"wire": { "version": ... }`). The build runs it on every snippet, and fails if `wire version` prints another version. Set `WIRE` to use an executable that is not on `PATH`.
- A checkout of the compiler repository with the release's tag, at `../wire` or in `WIRE_REPO`. The standard library reference and the changelog are read from it at tag `vVERSION` with `git show`, so the checkout's working tree does not matter.
- [Pono](https://github.com/stanford-centaur/pono), Yosys, `nextpnr-ice40` and `icepack` on `PATH`, all from [OSS CAD Suite](https://github.com/YosysHQ/oss-cad-suite-build): Pono for the `wire formal` examples, the others for the iCE40 flow in the docs.
- `public/wire.wasm`, from `bun run wasm`. The playground page fails the build without it, or when it reports another version.

A stable Wire release updates the site by itself. wire's release workflow sends this repository a `wire-release` event, and `.github/workflows/deploy.yml` builds the site against the new version. If the build passes, it commits the new version to `main` and deploys. A snippet whose output changed is rebuilt. If a snippet no longer ends as its page says (it fails where it should pass, or reports another error), the build fails and the site stays on the version it has. Fix the pages, set the version in `package.json` and push.

By hand: `bun scripts/set-wire-version.ts X.Y.Z`, then `bun run wasm`, then build.

## Snippets

Wire code on a page is never inline in the page. It is in `snippets/PAGE/`, and the page shows it with `src/components/Snippet.astro`, which runs `wire` on it while the site builds:

```mdx
<Snippet file="home/avg.wire" run="check" error="TypeMismatch" />
<Snippet file="home/counter.wire" run="verilog --out -" outputOnly outputLang="verilog" />
<Snippet file="home/cdc_fixed.wire" lines="7" untitled />
```

- A `.wire` file is always compiled. Without `run`, it must pass `wire check`.
- `run` is a `wire` command. The page shows it with its real output. A file gets `--file NAME`, and a directory is a spool and the working directory. Either runs in a scratch copy.
- `fails` or `error="Kind"` says the run must fail. Otherwise it must succeed.
- `src/components/Session.astro` runs a shell session, such as `wire new` then `wire sim`, in a scratch directory.

`bun run check` fails on a fenced `wire` block in a page, since nothing would compile it.

Claims about other tools, such as what Verilator or Icarus Verilog report on the Verilog of What Wire rejects, are not run at build time. The page names the versions they were checked with.

## Playground

`/play/` runs `wire`, compiled to `wasm32-wasip1`, in a Web Worker, with [browser_wasi_shim](https://github.com/bjorn3/browser_wasi_shim) giving it a file system that holds only `main.wire`. `bun run wasm` downloads the release's `wire.wasm` and checks it against the release's `SHA256SUMS`. A release from before wire published one is built from the compiler checkout instead, with `cargo build --target wasm32-wasip1 --profile dist` (add the target with `rustup target add wasm32-wasip1`). Either way it checks that the result reports the documented version. `public/wire.wasm` and `public/wire.json` are not kept in git.

The examples in the playground's menu are files in `snippets/play/`, listed in `src/pages/play.astro`. The build runs each one with the native `wire`.

## Docs

Each docs page is an MDX file in `src/content/docs/docs/`, served at `/docs/NAME/`, and the sidebar in `astro.config.mjs` lists them, so a new page needs a line there. The reference pages are generated from the release:

- `/docs/reference/cli/COMMAND/` from `wire COMMAND --help` (`src/pages/docs/reference/cli/`),
- `/docs/reference/std/MODULE/` from the doc comments in `std/` (`src/pages/docs/reference/std/`, parsed by `src/lib/reference.ts`),
- `/docs/changelog/` from `CHANGELOG.md`.

`src/styles/docs.css` gives Starlight the site's accent, and `src/components/DocsTitle.astro` replaces its header title: the icon and Wire, back to the homepage, then a link to the start of the docs. Wire code is highlighted by `src/lib/wire.tmLanguage.json`.
