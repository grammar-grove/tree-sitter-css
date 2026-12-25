# tree-sitter-css

[![CI](https://github.com/grammar-grove/tree-sitter-css/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-css/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for CSS, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from the [grammar-orchard](https://codeberg.org/grammar-orchard) fork of
[tree-sitter/tree-sitter-css](https://github.com/tree-sitter/tree-sitter-css). Upstream changes are merged in by hand; the
[polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Known limitations

These leave `ERROR` nodes:

- Tailwind's space-separated at-rule preludes at the top level, such as `@theme default inline reference { }`.
- A custom property whose value is a block, `--mixin: { }`.

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## License

[MIT](LICENSE), with the upstream authors' copyright retained.

## Credits

Derived from [tree-sitter-css](https://github.com/tree-sitter/tree-sitter-css) and
[grammar-orchard](https://codeberg.org/grammar-orchard/tree-sitter-css-orchard). Authors: Amaan Qureshi, Max Brunsfeld, Antonin Delpeuch, Andrew Dupont, Benny Powers, Jen-Chieh Shen, Michel Lind, Raymond Ha, Ryan Tsao, rockerBOO, wetneb, Calum Smith, Ravi Sankar, Spencer, David Michael, James Garbutt.
This repository starts with fresh history.
