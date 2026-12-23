# blutwurst

[![Language: Blood](https://img.shields.io/badge/language-Blood-b91c1c?style=flat)](https://github.com/anomalyco/blood)
[![KDL v2](https://img.shields.io/badge/KDL-v2-blue?style=flat)](https://kdl.dev)
[![License: MIT](https://img.shields.io/badge/license-MIT-green?style=flat)](LICENSE)

KDL v2 parser and serializer written in [Blood](https://github.com/anomalyco/blood), ported from
[`@bgotink/kdl`](https://github.com/bgotink/kdl) 0.4.1.
Pure Blood: no capabilities, no FFI, no dependencies.

## Links

- [Blood](https://github.com/anomalyco/blood) – the language this package is written in
- [fnumatic/blutwurst](https://github.com/fnumatic/blutwurst) – this repository
- [KDL](https://kdl.dev) – the document language specification
- [`@bgotink/kdl`](https://github.com/bgotink/kdl) – upstream JavaScript implementation

## Using it in another project

Add the package as a Git dependency (after publishing this repository with a tag):

```blood
deps: [Dep { name: "kdl", source: .Git { url: "https://github.com/fnumatic/blutwurst", tag: "v0.1.0" } }]
```

Inside a shared workspace, a local dependency works too:

```blood
deps: [Dep { name: "kdl", source: .Path { path: "../blutwurst" } }]
```

A `.Path` dependency needs a `workspace.blood` at the common ancestor of both packages.
Run `blood pkg lock` after editing dependencies, then use `kdl.parse`, `kdl.to_kdl`, and the
types below.

## API

```blood
namespace kdl

pub fn parse(text: str) -> Document fails { Error }
pub fn to_kdl(doc: Document) -> str
pub fn dump(doc: Document) -> str           // canonical single-line dump for differential tests
pub fn write_value(v: Value) -> str         // one value incl. type annotation, KDL syntax
pub fn is_bare_ident(s: str) -> bool

pub struct Document { pub nodes: Vec<Node> }
pub struct Node {
    pub tag: Option<str>
    pub name: str
    pub args: Vec<Value>
    pub props: Vec<Entry>
    pub children: Option<Vec<Node>>
}
pub struct Entry { pub name: str, pub tag: Option<str>, pub value: Value }
pub struct Value { pub tag: Option<str>, pub kind: ValueKind }
pub enum ValueKind { Null, Bool(bool), Int(i64), Float(f64), String(str) }
pub struct Error { pub kind: ErrorKind, pub message: str, pub line: u64, pub col: u64, pub offset: u64 }
```

`Entry.tag` is reserved (always `.None`): in KDL v2 a type annotation sits on the property value
(`key=(t)value`), never on the key. The annotation of a property value lives in `Entry.value.tag`.

## What is ported

- KDL v2 document grammar: nodes, arguments, properties, children, `;` and newline terminators, BOM.
- Identifiers, quoted strings, raw strings (`#"..."#` to any hash count), multiline strings with
  indentation trimming and escaped-newline continuation, raw multiline strings.
- Escapes `\n \r \t \\ \" \b \f \s \u{...}` and `\u{...}` scalar validation.
- Numbers: decimal, `0x`, `0o`, `0b`, `_` separators, floats with fraction/exponent, signs.
- Keywords `#true #false #null #inf #-inf #nan`; case-sensitive, wrong case rejected.
- Bare identifiers as string values (matches the library), keyword-like or number-like identifiers rejected.
- Type annotations on nodes, arguments and property values.
- `//` line comments, nested `/* */` block comments, slashdash `/-` on nodes, entries and children blocks.
- Error diagnostics with kind, message, 1-based line/column and byte offset.
- Serializer `to_kdl` (canonical formatting) and `write_value`.

## Not ported

- KDL v1 compatibility mode (`v1-compat`).
- Query language (`query`, `parse-query`).
- JSON embedding helpers (`json`).
- Whitespace/comment preservation on the model (`leading`, `trailing`, `format`, `clear-format`).
- Source locations per node/entry (only error positions are tracked).

## Limits

- `Int` is `i64`; literals outside `i64` are rejected. The JS library uses IEEE-754 doubles.
- `Float` is `f64`. Serialization uses Blood's shortest round-trip formatter and appends `.0` when the
  result has no decimal point or exponent.
- Recursion depth capped at 128 for nested nodes/children (`ErrorKind.DepthLimit`).

## Requirements and tests

Tested with Blood 0.0.19 on x86_64 Linux. Blood is pre-alpha software; see the
[Blood repository](https://github.com/anomalyco/blood) for supported platforms and installation.
Install Blood, then run:

```sh
blood check && blood test
```

`blood test` runs:

- `kdl_tests.blood`: hand-written tests for args, props, children, comments, slashdash, strings,
  multiline escapes, numbers, keywords, type annotations and error kinds.
- `diff_tests.blood`: generated differential corpus of 31 valid documents compared dump-for-dump
  against `@bgotink/kdl` 0.4.1, each also round-tripped through `to_kdl`, plus 13 invalid documents
  that must be rejected.

Differential tools live in `tools/differential/`. To regenerate `diff_tests.blood`, install
`@bgotink/kdl@0.4.1` where Node can resolve it and run:

```sh
node tools/differential/gen.mjs
```

If the package lives elsewhere, point `KDL_ORACLE` at its entry file:

```sh
KDL_ORACLE=/path/to/node_modules/@bgotink/kdl/index.js node tools/differential/gen.mjs
```

## License

MIT. See [LICENSE](LICENSE) for this project and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the upstream `@bgotink/kdl` license.

## Name

*Blutwurst* is the German name for blood sausage, a traditional cooked sausage made with blood. The project keeps the Blood language name and borrows the German speciality as its title. Similar sausages go by different names elsewhere:

| Region | Name |
|---|---|
| Germany | Blutwurst, Rotwurst, Schwarzwurst |
| Austria, Bavaria | Blunzn / Blunzen |
| Switzerland | Rotwurst |
| United Kingdom, Ireland | black pudding |
| France | boudin noir |
| Spain, Latin America | morcilla |
| Portugal | morcela |
| Netherlands | bloedworst |
| Poland | kaszanka |
