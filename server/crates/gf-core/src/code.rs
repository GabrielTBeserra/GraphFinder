//! Lightweight source-code parsing for indexing.
//!
//! This is an AST-lite parser: it extracts imports and common symbol boundaries
//! without executing or compiling the target repository.

use crate::markdown::content_hash;
use regex::Regex;
use std::sync::OnceLock;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CodeSymbol {
    pub name: String,
    pub kind: String,
    pub start_line: usize,
    pub end_line: usize,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedCode {
    pub language: String,
    pub imports: Vec<String>,
    pub symbols: Vec<CodeSymbol>,
    pub content_hash: String,
}

pub fn detect_language(path: &str) -> Option<&'static str> {
    let ext = path.rsplit('.').next()?.to_ascii_lowercase();
    match ext.as_str() {
        "rs" => Some("rust"),
        "ts" | "tsx" | "mts" | "cts" => Some("typescript"),
        "js" | "jsx" | "mjs" | "cjs" => Some("javascript"),
        "vue" => Some("vue"),
        "svelte" => Some("svelte"),
        "py" | "pyi" | "pyw" => Some("python"),
        "go" => Some("go"),
        "c" => Some("c"),
        "h" | "hh" | "hpp" | "hxx" | "h++" | "cpp" | "cc" | "cxx" | "c++"
        | "mm" | "inl" | "ipp" | "tpp" => Some("cpp"),
        "m" => Some("objc"),
        "java" => Some("java"),
        "kt" | "kts" => Some("kotlin"),
        "scala" | "sc" => Some("scala"),
        "groovy" | "gvy" | "gradle" => Some("groovy"),
        "cs" => Some("csharp"),
        "fs" | "fsx" | "fsi" => Some("fsharp"),
        "php" | "phtml" | "php5" => Some("php"),
        "rb" | "rbw" | "rake" | "gemspec" => Some("ruby"),
        "swift" => Some("swift"),
        "dart" => Some("dart"),
        "ex" | "exs" => Some("elixir"),
        "erl" | "hrl" => Some("erlang"),
        "hs" | "lhs" => Some("haskell"),
        "clj" | "cljs" | "cljc" | "edn" => Some("clojure"),
        "ml" | "mli" => Some("ocaml"),
        "lua" => Some("lua"),
        "pl" | "pm" => Some("perl"),
        "r" => Some("r"),
        "jl" => Some("julia"),
        "sh" | "bash" | "zsh" | "fish" | "ksh" => Some("shell"),
        "ps1" | "psm1" | "psd1" => Some("powershell"),
        "sql" => Some("sql"),
        "tf" | "tfvars" => Some("terraform"),
        "zig" => Some("zig"),
        "nim" | "nims" => Some("nim"),
        "sol" => Some("solidity"),
        "proto" => Some("proto"),
        "graphql" | "gql" => Some("graphql"),
        "gd" => Some("gdscript"),
        "asm" | "s" | "nasm" => Some("asm"),
        "css" | "scss" | "sass" | "less" => Some("css"),
        "html" | "htm" | "xhtml" => Some("html"),
        "xml" | "xsl" | "xslt" | "svg" => Some("xml"),
        "yml" | "yaml" => Some("yaml"),
        "toml" => Some("toml"),
        "json" | "jsonc" | "json5" => Some("json"),
        "ini" | "cfg" | "conf" | "properties" => Some("config"),
        "dockerfile" | "containerfile" => Some("dockerfile"),
        "makefile" | "mk" | "mak" => Some("makefile"),
        "cmake" => Some("cmake"),
        _ => None,
    }
}

pub fn parse_code(path: &str, content: &str) -> Option<ParsedCode> {
    let language = detect_language(path)?.to_string();
    let is_js_like = matches!(
        language.as_str(),
        "typescript" | "javascript" | "vue" | "svelte"
    );
    let line_based_imports = !is_js_like && language != "go";
    let mut imports = if is_js_like {
        parse_js_module_imports(content)
    } else if language == "go" {
        parse_go_imports(content)
    } else {
        Vec::new()
    };
    let mut symbols = Vec::new();

    for (index, line) in content.lines().enumerate() {
        let line_no = index + 1;
        let trimmed = line.trim();
        if line_based_imports {
            if let Some(import) = parse_import(&language, trimmed) {
                imports.push(import);
            }
        }
        if let Some((kind, name)) = parse_symbol(&language, trimmed) {
            symbols.push(CodeSymbol {
                name,
                kind,
                start_line: line_no,
                end_line: line_no,
            });
        }
    }

    for i in 0..symbols.len() {
        let next_start = symbols.get(i + 1).map(|s| s.start_line);
        symbols[i].end_line = next_start
            .map(|line| line.saturating_sub(1).max(symbols[i].start_line))
            .unwrap_or_else(|| content.lines().count().max(symbols[i].start_line));
    }

    imports.sort();
    imports.dedup();
    Some(ParsedCode {
        language,
        imports,
        symbols,
        content_hash: content_hash(content),
    })
}

fn js_import_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"(?m)^\s*import\s+(?:type\s+)?(?:[^;]*?\sfrom\s*)?["']([^"']+)["']"#)
            .expect("valid javascript import regex")
    })
}

fn js_require_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"require\(\s*["']([^"']+)["']\s*\)"#).expect("valid javascript require regex")
    })
}

fn parse_js_module_imports(content: &str) -> Vec<String> {
    js_import_pattern()
        .captures_iter(content)
        .chain(js_require_pattern().captures_iter(content))
        .filter_map(|capture| capture.get(1).map(|module| module.as_str().to_string()))
        .collect()
}

fn go_import_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"(?m)^\s*import\s+\(([^)]*)\)|^\s*import\s+(?:[\w.]+\s+)?"([^"]+)""#)
            .expect("valid go import regex")
    })
}

fn quoted_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| Regex::new(r#"["']([^"']+)["']"#).expect("valid quoted regex"))
}

fn parse_go_imports(content: &str) -> Vec<String> {
    let mut out = Vec::new();
    for caps in go_import_pattern().captures_iter(content) {
        if let Some(block) = caps.get(1) {
            for q in quoted_pattern().captures_iter(block.as_str()) {
                out.push(q[1].to_string());
            }
        } else if let Some(single) = caps.get(2) {
            out.push(single.as_str().to_string());
        }
    }
    out
}

fn lua_require_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"require\s*(?:\(\s*)?["']([^"']+)["']"#).expect("valid lua require regex")
    })
}

fn r_library_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^(?:library|require)\s*\(\s*["']?([\w.]+)"#).expect("valid r library regex")
    })
}

fn erlang_import_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"-(?:include|include_lib)\s*\(\s*"([^"]+)""#)
            .expect("valid erlang include regex")
    })
}

fn css_import_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"@import\s+(?:url\s*\(\s*)?["']([^"']+)["']|@use\s+["']([^"']+)["']"#)
            .expect("valid css import regex")
    })
}

fn docker_import_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"(?im)^\s*(?:FROM\s+([^\s]+)|COPY\s+--from=([^\s]+))"#)
            .expect("valid dockerfile import regex")
    })
}

fn parse_import(language: &str, line: &str) -> Option<String> {
    match language {
        "rust" => line
            .strip_prefix("use ")
            .or_else(|| line.strip_prefix("mod "))
            .map(|v| v.trim_end_matches(';').trim().to_string()),
        "python" if line.starts_with("import ") || line.starts_with("from ") => {
            Some(line.to_string())
        }
        "go" if line.starts_with("import ") => Some(
            line.trim_start_matches("import ")
                .trim_matches('"')
                .to_string(),
        ),
        "c" | "cpp" | "objc" if line.starts_with("#include") => Some(
            line.trim_start_matches("#include")
                .trim()
                .trim_matches(['<', '>', '"'])
                .to_string(),
        ),
        "java" | "kotlin" | "scala" | "groovy" | "swift" | "dart" | "solidity"
        | "haskell" | "nim" | "julia" | "proto" if line.starts_with("import ") => Some(
            line.trim_start_matches("import ")
                .trim_start_matches("static ")
                .trim_start_matches("qualified ")
                .trim()
                .trim_end_matches(';')
                .to_string(),
        ),
        "csharp" | "fsharp" | "ocaml"
            if line.starts_with("using ") || line.starts_with("open ") =>
        {
            let rest = line
                .trim_start_matches("using ")
                .trim_start_matches("open ")
                .trim_end_matches(';')
                .trim();
            if rest.contains(['=', '(']) {
                None
            } else {
                Some(rest.to_string())
            }
        }
        "php" if line.starts_with("use ") => Some(
            line.trim_start_matches("use ")
                .split(['(', ';'])
                .next()
                .unwrap_or("")
                .trim()
                .to_string(),
        ),
        "ruby" if line.starts_with("require") || line.starts_with("include ")
            || line.starts_with("extend ") =>
        {
            line.split_whitespace()
                .nth(1)
                .map(|v| v.trim_matches('"').trim_matches('\'').to_string())
        }
        "elixir" | "perl" if line.starts_with("use ") || line.starts_with("import ")
            || line.starts_with("alias ") || line.starts_with("require ") =>
        {
            line.split_whitespace()
                .nth(1)
                .map(|v| v.trim_end_matches([',', ';']).to_string())
        }
        "lua" => lua_require_pattern()
            .captures(line)
            .map(|c| c[1].to_string()),
        "r" => r_library_pattern()
            .captures(line)
            .map(|c| c[1].to_string()),
        "shell" | "powershell"
            if line.starts_with("source ")
                || line.starts_with(". ")
                || line.starts_with("Import-Module")
                || line.starts_with("using module") =>
        {
            line.split_whitespace()
                .nth(1)
                .map(|v| v.trim_matches('"').trim_matches('\'').to_string())
        }
        "zig" if line.contains("@import") => quoted_pattern()
            .captures(line)
            .map(|c| c[1].to_string()),
        "gdscript" if line.starts_with("extends ") || line.contains("preload(")
            || line.contains("load(") =>
        {
            quoted_pattern()
                .captures(line)
                .map(|c| c[1].to_string())
                .or_else(|| line.split_whitespace().nth(1).map(|v| v.to_string()))
        }
        "erlang" => erlang_import_pattern()
            .captures(line)
            .map(|c| c[1].to_string()),
        "clojure" if line.starts_with("(:require") || line.starts_with("(require")
            || line.starts_with("(import") || line.starts_with("(use") =>
        {
            line.split_whitespace()
                .nth(1)
                .map(|v| v.trim_matches(|c| "()[]'\"".contains(c)).to_string())
        }
        "css" => css_import_pattern().captures(line).and_then(|c| {
            c.get(1)
                .or_else(|| c.get(2))
                .map(|m| m.as_str().to_string())
        }),
        "dockerfile" => docker_import_pattern().captures(line).and_then(|c| {
            c.get(1)
                .or_else(|| c.get(2))
                .map(|m| m.as_str().to_string())
        }),
        "asm" if line.starts_with("%include") || line.starts_with(".include") => {
            line.split_whitespace()
                .nth(1)
                .map(|v| v.trim_matches('"').to_string())
        }
        "makefile" if line.starts_with("include ") || line.starts_with("-include ") => {
            line.split_whitespace().nth(1).map(|v| v.to_string())
        }
        "cmake" if line.starts_with("include(") || line.starts_with("find_package(")
            || line.starts_with("add_subdirectory(") =>
        {
            quoted_pattern()
                .captures(line)
                .map(|c| c[1].to_string())
                .or_else(|| {
                    line.split(['(', ')'])
                        .nth(1)
                        .map(|v| v.trim().to_string())
                })
        }
        _ => None,
    }
    .filter(|v| !v.is_empty())
}

fn parse_symbol(language: &str, line: &str) -> Option<(String, String)> {
    match language {
        "rust" => rust_symbol(line),
        "typescript" | "javascript" | "vue" | "svelte" => js_symbol(line),
        "python" => python_symbol(line),
        "go" => go_symbol(line),
        "c" | "cpp" => cpp_symbol(line),
        "objc" => objc_symbol(line).or_else(|| cpp_symbol(line)),
        "java" | "groovy" => jvm_symbol(line),
        "kotlin" => kotlin_symbol(line),
        "scala" => scala_symbol(line),
        "csharp" => csharp_symbol(line),
        "php" => php_symbol(line),
        "ruby" => ruby_symbol(line),
        "swift" => swift_symbol(line),
        "dart" => dart_symbol(line),
        "elixir" => elixir_symbol(line),
        "erlang" => erlang_symbol(line),
        "haskell" => haskell_symbol(line),
        "clojure" => clojure_symbol(line),
        "fsharp" => fsharp_symbol(line),
        "ocaml" => ocaml_symbol(line),
        "lua" => lua_symbol(line),
        "perl" => perl_symbol(line),
        "r" => r_symbol(line),
        "julia" => julia_symbol(line),
        "shell" => shell_symbol(line),
        "powershell" => powershell_symbol(line),
        "sql" => sql_symbol(line),
        "terraform" => terraform_symbol(line),
        "proto" => proto_symbol(line),
        "graphql" => graphql_symbol(line),
        "zig" => zig_symbol(line),
        "nim" => nim_symbol(line),
        "solidity" => solidity_symbol(line),
        "gdscript" => gdscript_symbol(line),
        "asm" => asm_symbol(line),
        "makefile" => makefile_symbol(line),
        "dockerfile" => dockerfile_symbol(line),
        "css" => css_symbol(line),
        "cmake" => cmake_symbol(line),
        _ => None,
    }
}

fn rust_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("pub fn ", "function"),
        ("fn ", "function"),
        ("pub struct ", "struct"),
        ("struct ", "struct"),
        ("pub enum ", "enum"),
        ("enum ", "enum"),
        ("impl ", "impl"),
        ("pub trait ", "trait"),
        ("trait ", "trait"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split(['(', '<', ' ', '{']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

fn js_symbol(line: &str) -> Option<(String, String)> {
    let line = line
        .strip_prefix("export default ")
        .or_else(|| line.strip_prefix("export "))
        .unwrap_or(line);
    for (prefix, kind) in [
        ("async function ", "function"),
        ("function ", "function"),
        ("class ", "class"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split(['(', ' ', '{']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    for prefix in ["const ", "let ", "var "] {
        if let Some(rest) = line.strip_prefix(prefix) {
            if rest.contains("=>") {
                let name = rest.split('=').next()?.trim();
                if !name.is_empty() {
                    return Some(("function".into(), name.into()));
                }
            }
        }
    }
    None
}

fn python_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("def ", "function"),
        ("async def ", "function"),
        ("class ", "class"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split(['(', ':', ' ']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

fn go_symbol(line: &str) -> Option<(String, String)> {
    if let Some(rest) = line.strip_prefix("func ") {
        let rest = rest.trim_start_matches('(').trim_start();
        let name = rest.split(['(', ' ']).next()?.trim();
        if !name.is_empty() {
            return Some(("function".into(), name.into()));
        }
    }
    if let Some(rest) = line.strip_prefix("type ") {
        let mut parts = rest.split_whitespace();
        if let (Some(name), Some(kind)) = (parts.next(), parts.next()) {
            return Some((kind.into(), name.into()));
        }
    }
    None
}

fn cpp_function_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(
            r#"^(?:template\s*<[^>]*>\s*)?(?:[\w:<>,&*\[\]~]+\s+)*([~\w]+(?:::[~\w]+)*)\s*\("#,
        )
        .expect("valid cpp function regex")
    })
}

fn cpp_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("class ", "class"),
        ("struct ", "struct"),
        ("enum class ", "enum"),
        ("enum ", "enum"),
        ("namespace ", "namespace"),
        ("union ", "union"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest
                .trim_start_matches("class ")
                .split([' ', ':', '{', '<', '=', '(', ';'])
                .next()?
                .trim();
            if !name.is_empty() && name != "{" && name != "=" {
                return Some((kind.into(), name.into()));
            }
        }
    }
    typed_method_symbol(line)
}

const METHOD_NAME_BLACKLIST: &[&str] = &[
    "if", "for", "while", "switch", "return", "catch", "sizeof", "static_assert",
    "do", "else", "case", "new", "delete", "throw", "typedef", "using", "alignof",
    "synchronized", "assert", "with", "yield", "await", "unless", "until", "operator",
];

const MODIFIER_WORDS: &[&str] = &[
    "public", "private", "protected", "internal", "fileprivate", "package", "open",
    "static", "final", "abstract", "sealed", "override", "virtual", "extern",
    "inline", "synchronized", "native", "strictfp", "transient", "volatile",
    "async", "unsafe", "partial", "readonly", "mutating", "nonmutating", "lazy",
    "weak", "unowned", "required", "convenience", "indirect", "data", "value",
    "companion", "tailrec", "operator", "infix", "suspend", "external", "expect",
    "actual", "const", "constexpr", "friend", "explicit", "new", "implicit",
    "default", "factory", "covariant", "late", "export", "declare", "noinline",
    "crossinline", "mutable",
];

fn strip_modifiers(mut line: &str) -> &str {
    loop {
        let word = line.split_whitespace().next().unwrap_or("");
        if word.starts_with('@') || MODIFIER_WORDS.contains(&word) {
            line = line[word.len()..].trim_start();
        } else {
            return line;
        }
    }
}

fn first_decl_name(rest: &str) -> Option<String> {
    let mut idents = rest
        .split(|c: char| !(c.is_alphanumeric() || c == '_' || c == '~' || c == '.' || c == ':'))
        .filter(|token| !token.is_empty());
    let first = idents.next()?;
    if first.len() > 2
        && first
            .chars()
            .all(|c| c.is_ascii_uppercase() || c == '_' || c.is_ascii_digit())
    {
        if let Some(second) = idents.next() {
            return Some(second.to_string());
        }
    }
    Some(first.to_string())
}

fn decl_prefix_symbol(line: &str, prefixes: &[(&str, &str)]) -> Option<(String, String)> {
    for (prefix, kind) in prefixes {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = first_decl_name(rest)?;
            if !name.is_empty() && name != "{" && name != "=" {
                return Some(((*kind).to_string(), name));
            }
        }
    }
    None
}

fn typed_method_symbol(line: &str) -> Option<(String, String)> {
    let caps = cpp_function_pattern().captures(line)?;
    let name = caps.get(1)?.as_str().rsplit("::").next()?.trim();
    if !name.is_empty() && !METHOD_NAME_BLACKLIST.contains(&name) {
        return Some(("function".into(), name.into()));
    }
    None
}

fn objc_symbol(line: &str) -> Option<(String, String)> {
    decl_prefix_symbol(
        line,
        &[
            ("@interface ", "class"),
            ("@implementation ", "impl"),
            ("@protocol ", "protocol"),
        ],
    )
}

fn jvm_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    decl_prefix_symbol(
        stripped,
        &[
            ("@interface ", "interface"),
            ("class ", "class"),
            ("interface ", "interface"),
            ("enum class ", "enum"),
            ("enum ", "enum"),
            ("record ", "record"),
            ("object ", "object"),
            ("trait ", "trait"),
            ("struct ", "struct"),
        ],
    )
    .or_else(|| typed_method_symbol(stripped))
}

fn kotlin_fun_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^fun\s+(?:<[^>]*>\s*)?(?:[\w:<>?,]+\.)?([~\w]+)\s*\("#)
            .expect("valid kotlin fun regex")
    })
}

fn kotlin_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    if let Some(caps) = kotlin_fun_pattern().captures(stripped) {
        return Some(("function".into(), caps[1].to_string()));
    }
    decl_prefix_symbol(
        stripped,
        &[
            ("class ", "class"),
            ("interface ", "interface"),
            ("object ", "object"),
            ("enum class ", "enum"),
            ("enum ", "enum"),
            ("annotation class ", "interface"),
            ("typealias ", "type"),
        ],
    )
    .or_else(|| typed_method_symbol(stripped))
}

fn scala_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    if let Some(rest) = stripped.strip_prefix("def ") {
        let name = rest.split(['(', '[', ' ', ':']).next()?.trim();
        if !name.is_empty() {
            return Some(("function".into(), name.into()));
        }
    }
    decl_prefix_symbol(
        stripped,
        &[
            ("class ", "class"),
            ("object ", "object"),
            ("trait ", "trait"),
            ("enum ", "enum"),
            ("case class ", "class"),
            ("case object ", "object"),
        ],
    )
    .or_else(|| typed_method_symbol(stripped))
}

fn csharp_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    decl_prefix_symbol(
        stripped,
        &[
            ("class ", "class"),
            ("interface ", "interface"),
            ("struct ", "struct"),
            ("enum ", "enum"),
            ("record ", "record"),
            ("record struct ", "record"),
            ("namespace ", "namespace"),
        ],
    )
    .or_else(|| typed_method_symbol(stripped))
}

fn php_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    if let Some(rest) = stripped.strip_prefix("function ") {
        let name = rest.trim_start_matches('&').split(['(', ' ']).next()?.trim();
        if !name.is_empty() {
            return Some(("function".into(), name.into()));
        }
    }
    decl_prefix_symbol(
        stripped,
        &[
            ("class ", "class"),
            ("interface ", "interface"),
            ("trait ", "trait"),
            ("enum ", "enum"),
        ],
    )
}

fn ruby_symbol(line: &str) -> Option<(String, String)> {
    if let Some(rest) = line.strip_prefix("def ") {
        let name = rest.split([' ', '(', ';']).next()?.trim();
        if !name.is_empty() {
            return Some(("function".into(), name.into()));
        }
    }
    decl_prefix_symbol(
        line,
        &[("class ", "class"), ("module ", "module")],
    )
    .or_else(|| {
        for prefix in ["attr_accessor ", "attr_reader ", "attr_writer "] {
            if let Some(rest) = line.strip_prefix(prefix) {
                let name = rest.trim_start_matches(':').split([',', ' ']).next()?.trim();
                if !name.is_empty() {
                    return Some(("property".into(), name.into()));
                }
            }
        }
        None
    })
}

fn swift_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    if let Some(rest) = stripped.strip_prefix("func ") {
        let name = rest.split(['(', '<', ' ']).next()?.trim();
        if !name.is_empty() {
            return Some(("function".into(), name.into()));
        }
    }
    if stripped.starts_with("init(") || stripped.starts_with("init?(") {
        return Some(("function".into(), "init".into()));
    }
    decl_prefix_symbol(
        stripped,
        &[
            ("class func ", "function"),
            ("class ", "class"),
            ("struct ", "struct"),
            ("enum ", "enum"),
            ("protocol ", "protocol"),
            ("extension ", "extension"),
            ("actor ", "actor"),
            ("typealias ", "type"),
        ],
    )
}

fn dart_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    decl_prefix_symbol(
        stripped,
        &[
            ("class ", "class"),
            ("mixin class ", "mixin"),
            ("mixin ", "mixin"),
            ("enum ", "enum"),
            ("extension ", "extension"),
            ("typedef ", "type"),
        ],
    )
    .or_else(|| typed_method_symbol(stripped))
}

fn elixir_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("defmodule ", "module"),
        ("defprotocol ", "protocol"),
        ("defimpl ", "impl"),
        ("defmacrop ", "macro"),
        ("defmacro ", "macro"),
        ("defguardp ", "guard"),
        ("defguard ", "guard"),
        ("defdelegate ", "function"),
        ("defexception ", "exception"),
        ("defstruct ", "struct"),
        ("defoverridable ", "function"),
        ("defp ", "function"),
        ("def ", "function"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split([' ', '(', ',']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

fn erlang_attribute_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^-(module|record|behaviour|behavior|define)\s*\(\s*'?([a-zA-Z][\w@]*)"#)
            .expect("valid erlang attribute regex")
    })
}

fn erlang_function_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^([a-z][\w@]*)\s*\("#).expect("valid erlang function regex")
    })
}

fn erlang_symbol(line: &str) -> Option<(String, String)> {
    if let Some(caps) = erlang_attribute_pattern().captures(line) {
        return Some((caps[1].to_string(), caps[2].to_string()));
    }
    erlang_function_pattern()
        .captures(line)
        .and_then(|c| {
            let name = c[1].to_string();
            if METHOD_NAME_BLACKLIST.contains(&name.as_str()) || name == "fun" {
                None
            } else {
                Some(("function".into(), name))
            }
        })
}

fn haskell_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("module ", "module"),
        ("data ", "type"),
        ("newtype ", "type"),
        ("type ", "type"),
        ("class ", "class"),
        ("instance ", "instance"),
        ("pattern ", "pattern"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split([' ', ':', '=', '{', '(']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    if let Some(caps) = haskell_sig_pattern().captures(line) {
        return Some(("function".into(), caps[1].to_string()));
    }
    None
}

fn haskell_sig_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^([a-z][\w']*)\s*::"#).expect("valid haskell signature regex")
    })
}

fn clojure_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("(defn- ", "function"),
        ("(defn ", "function"),
        ("(defmacro ", "macro"),
        ("(defmulti ", "function"),
        ("(defmethod ", "function"),
        ("(defrecord ", "record"),
        ("(defprotocol ", "protocol"),
        ("(deftype ", "type"),
        ("(defonce ", "binding"),
        ("(def ", "binding"),
        ("(ns ", "module"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split_whitespace().next()?.trim_matches(|c| "()[]{}\"".contains(c));
            if !name.is_empty() {
                return Some((kind.into(), name.to_string()));
            }
        }
    }
    None
}

fn fsharp_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("module ", "module"),
        ("namespace ", "namespace"),
        ("type ", "type"),
        ("interface ", "interface"),
        ("exception ", "exception"),
        ("let ", "function"),
        ("member ", "function"),
        ("abstract ", "function"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest
                .split([' ', '(', '=', ':', '<'])
                .next()?
                .trim();
            if !name.is_empty() && name != "rec" {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

fn ocaml_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("module ", "module"),
        ("type ", "type"),
        ("let ", "function"),
        ("class ", "class"),
        ("exception ", "exception"),
        ("method ", "function"),
        ("external ", "function"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split([' ', '(', '=', ':']).next()?.trim();
            if !name.is_empty() && name != "rec" && name != "type" {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

fn lua_function_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(
            r#"^(?:local\s+)?function\s+([\w.:]+)|^([\w.]+)\s*=\s*function|^(?:local\s+)?([\w.]+)\s*=\s*function"#,
        )
        .expect("valid lua function regex")
    })
}

fn lua_symbol(line: &str) -> Option<(String, String)> {
    let caps = lua_function_pattern().captures(line)?;
    for idx in 1..=3 {
        if let Some(m) = caps.get(idx) {
            let name = m.as_str().rsplit(['.', ':']).next()?.to_string();
            if !name.is_empty() {
                return Some(("function".into(), name));
            }
        }
    }
    None
}

fn perl_symbol(line: &str) -> Option<(String, String)> {
    decl_prefix_symbol(
        line,
        &[("sub ", "function"), ("package ", "package")],
    )
}

fn r_function_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^([\w.]+)\s*(?:<-|=)\s*function"#).expect("valid r function regex")
    })
}

fn r_symbol(line: &str) -> Option<(String, String)> {
    r_function_pattern()
        .captures(line)
        .map(|c| ("function".into(), c[1].to_string()))
}

fn julia_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    for (prefix, kind) in [
        ("function ", "function"),
        ("struct ", "struct"),
        ("abstract type ", "type"),
        ("primitive type ", "type"),
        ("module ", "module"),
        ("baremodule ", "module"),
        ("macro ", "macro"),
    ] {
        if let Some(rest) = stripped.strip_prefix(prefix) {
            let name = rest.split(['(', ' ', '{', '<']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    if let Some(caps) = julia_short_fn_pattern().captures(stripped) {
        let name = caps[1].to_string();
        if !METHOD_NAME_BLACKLIST.contains(&name.as_str()) {
            return Some(("function".into(), name));
        }
    }
    None
}

fn julia_short_fn_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^([a-zA-Z_][\w.!]*)\s*\([^=;]*\)\s*="#).expect("valid julia fn regex")
    })
}

fn shell_function_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^([a-zA-Z_][\w.-]*)\s*\(\s*\)"#).expect("valid shell function regex")
    })
}

fn shell_symbol(line: &str) -> Option<(String, String)> {
    if let Some(rest) = line.strip_prefix("function ") {
        let name = rest
            .split([' ', '(', '{'])
            .next()?
            .trim();
        if !name.is_empty() {
            return Some(("function".into(), name.into()));
        }
    }
    if let Some(caps) = shell_function_pattern().captures(line) {
        return Some(("function".into(), caps[1].to_string()));
    }
    if let Some(rest) = line.strip_prefix("alias ") {
        let name = rest.split('=').next()?.trim();
        if !name.is_empty() {
            return Some(("alias".into(), name.into()));
        }
    }
    None
}

fn powershell_symbol(line: &str) -> Option<(String, String)> {
    decl_prefix_symbol(
        line,
        &[
            ("function ", "function"),
            ("class ", "class"),
            ("enum ", "enum"),
            ("workflow ", "function"),
            ("filter ", "function"),
        ],
    )
}

fn sql_symbol_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(
            r#"(?i)^create\s+(?:or\s+replace\s+)?(?:global\s+|local\s+|temp(?:orary)?\s+|unique\s+|materialized\s+|external\s+)*(table|view|materialized\s+view|function|procedure|trigger|index|type|schema|sequence|database)\s+(?:if\s+not\s+exists\s+)?([\w."`$]+)"#,
        )
        .expect("valid sql create regex")
    })
}

fn sql_symbol(line: &str) -> Option<(String, String)> {
    let caps = sql_symbol_pattern().captures(line)?;
    let kind = caps[1].to_ascii_lowercase();
    let name = caps[2].trim_matches(['"', '`']).to_string();
    if name.is_empty() {
        None
    } else {
        Some((kind, name))
    }
}

fn terraform_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(
            r#"^(resource|data|module|variable|output|provider|locals)\b\s*(?:"([^"]+)")?(?:\s+"([^"]+)")?"#,
        )
        .expect("valid terraform regex")
    })
}

fn terraform_symbol(line: &str) -> Option<(String, String)> {
    let caps = terraform_pattern().captures(line)?;
    let kind = caps[1].to_string();
    let name = match (caps.get(2), caps.get(3)) {
        (Some(a), Some(b)) => format!("{}.{}", a.as_str(), b.as_str()),
        (Some(a), None) => a.as_str().to_string(),
        _ => kind.clone(),
    };
    Some((kind, name))
}

fn proto_symbol(line: &str) -> Option<(String, String)> {
    decl_prefix_symbol(
        line,
        &[
            ("message ", "message"),
            ("service ", "service"),
            ("enum ", "enum"),
            ("rpc ", "function"),
            ("package ", "package"),
        ],
    )
}

fn graphql_symbol(line: &str) -> Option<(String, String)> {
    decl_prefix_symbol(
        line,
        &[
            ("type ", "type"),
            ("interface ", "interface"),
            ("input ", "input"),
            ("enum ", "enum"),
            ("union ", "union"),
            ("scalar ", "scalar"),
            ("schema ", "schema"),
            ("fragment ", "fragment"),
            ("query ", "operation"),
            ("mutation ", "operation"),
            ("subscription ", "operation"),
        ],
    )
}

fn zig_fn_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(
            r#"^(?:pub\s+)?(?:export\s+)?(?:extern\s+"[^"]+"\s+)?fn\s+([~\w]+)"#,
        )
        .expect("valid zig fn regex")
    })
}

fn zig_const_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(
            r#"^(?:pub\s+)?const\s+([\w]+)\s*=\s*(struct|enum|union|opaque|error)"#,
        )
        .expect("valid zig const regex")
    })
}

fn zig_symbol(line: &str) -> Option<(String, String)> {
    if let Some(caps) = zig_fn_pattern().captures(line) {
        return Some(("function".into(), caps[1].to_string()));
    }
    if let Some(caps) = zig_const_pattern().captures(line) {
        return Some((caps[2].to_string(), caps[1].to_string()));
    }
    None
}

fn nim_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("proc ", "function"),
        ("func ", "function"),
        ("method ", "function"),
        ("template ", "template"),
        ("macro ", "macro"),
        ("iterator ", "function"),
        ("converter ", "function"),
        ("type ", "type"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split(['(', '[', '*', ' ']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

fn solidity_symbol(line: &str) -> Option<(String, String)> {
    let stripped = strip_modifiers(line);
    for (prefix, kind) in [
        ("contract ", "contract"),
        ("interface ", "interface"),
        ("library ", "library"),
        ("struct ", "struct"),
        ("enum ", "enum"),
        ("function ", "function"),
        ("modifier ", "modifier"),
        ("event ", "event"),
        ("error ", "error"),
        ("constructor", "function"),
    ] {
        if let Some(rest) = stripped.strip_prefix(prefix) {
            let name = rest.split(['(', ' ', '{']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
            if prefix == "constructor" {
                return Some(("function".into(), "constructor".into()));
            }
        }
    }
    None
}

fn gdscript_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("class_name ", "class"),
        ("func ", "function"),
        ("signal ", "signal"),
        ("const ", "constant"),
        ("static func ", "function"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split(['(', ' ', '=']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

fn asm_label_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"^([A-Za-z_.$][\w.$]*):"#).expect("valid asm label regex")
    })
}

fn asm_symbol(line: &str) -> Option<(String, String)> {
    asm_label_pattern()
        .captures(line)
        .map(|c| ("label".into(), c[1].to_string()))
}

fn makefile_symbol(line: &str) -> Option<(String, String)> {
    let colon = line.find(':')?;
    if line[colon..].starts_with(":=") || line[colon..].starts_with("::") {
        return None;
    }
    let name = line[..colon].trim();
    if !name.is_empty()
        && name
            .chars()
            .all(|c| c.is_alphanumeric() || matches!(c, '_' | '-' | '.' | '%'))
    {
        return Some(("target".into(), name.into()));
    }
    None
}

fn docker_stage_pattern() -> &'static Regex {
    static PATTERN: OnceLock<Regex> = OnceLock::new();
    PATTERN.get_or_init(|| {
        Regex::new(r#"(?im)^\s*FROM\s+\S+\s+AS\s+([A-Za-z][\w-]*)"#)
            .expect("valid docker stage regex")
    })
}

fn dockerfile_symbol(line: &str) -> Option<(String, String)> {
    docker_stage_pattern()
        .captures(line)
        .map(|c| ("stage".into(), c[1].to_string()))
}

fn css_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("@keyframes ", "animation"),
        ("@-webkit-keyframes ", "animation"),
        ("@mixin ", "mixin"),
        ("@function ", "function"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split([' ', '{']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

fn cmake_symbol(line: &str) -> Option<(String, String)> {
    for (prefix, kind) in [
        ("function(", "function"),
        ("macro(", "macro"),
        ("project(", "project"),
        ("add_executable(", "target"),
        ("add_library(", "target"),
    ] {
        if let Some(rest) = line.strip_prefix(prefix) {
            let name = rest.split([' ', ')']).next()?.trim();
            if !name.is_empty() {
                return Some((kind.into(), name.into()));
            }
        }
    }
    None
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_typescript_imports_and_symbols() {
        let parsed = parse_code(
            "sample.ts",
            include_str!("../../../fixtures/code/sample.ts"),
        )
        .unwrap();
        assert_eq!(parsed.language, "typescript");
        assert_eq!(parsed.imports, vec!["./config", "node:fs/promises"]);
        assert!(parsed
            .symbols
            .iter()
            .any(|s| s.name == "Indexer" && s.kind == "class"));
        assert!(parsed
            .symbols
            .iter()
            .any(|s| s.name == "scanRepository" && s.kind == "function"));
        assert!(parsed.symbols.iter().any(|s| s.name == "helper"));
    }

    #[test]
    fn parses_multiline_typescript_import_specifiers() {
        let parsed = parse_code(
            "sample.ts",
            r#"
import Fastify, {
  type FastifyReply,
  type FastifyRequest,
} from "fastify";
import { helper } from './helper.js';
import "./side-effect";
const legacy = require("legacy-package");
"#,
        )
        .unwrap();
        for expected in ["fastify", "./helper.js", "./side-effect", "legacy-package"] {
            assert!(parsed.imports.iter().any(|import| import == expected));
        }
        assert!(!parsed
            .imports
            .iter()
            .any(|import| import.contains("import ")));
    }

    #[test]
    fn parses_rust_imports_and_symbols() {
        let parsed = parse_code(
            "sample.rs",
            include_str!("../../../fixtures/code/sample.rs"),
        )
        .unwrap();
        assert_eq!(parsed.language, "rust");
        assert!(parsed.imports.iter().any(|i| i.contains("HashMap")));
        assert!(parsed
            .symbols
            .iter()
            .any(|s| s.name == "Indexer" && s.kind == "struct"));
        assert!(parsed
            .symbols
            .iter()
            .any(|s| s.name == "scan" && s.kind == "function"));
        assert!(parsed.symbols.iter().any(|s| s.name == "detect_language"));
    }

    #[test]
    fn parses_cpp_includes_and_symbols() {
        let parsed = parse_code(
            "app.hpp",
            r#"
#pragma once
#include <memory>
#include <quantra/types.hpp>
#include "local_helper.h"

namespace quantra {

class App {
public:
    App();
    ~App();
    std::shared_ptr<IWindow> create_window(const WindowOptions& options = {});
    int run();
    IPCDispatcher& ipc() { return ipc_; }
    const WindowOptions& last_window_options() const { return last_options_; }
};

struct WindowOptions {
    std::string title;
};

} // namespace quantra
"#,
        )
        .unwrap();
        assert_eq!(parsed.language, "cpp");
        for expected in ["memory", "quantra/types.hpp", "local_helper.h"] {
            assert!(
                parsed.imports.iter().any(|import| import == expected),
                "missing include: {expected}"
            );
        }
        for (name, kind) in [
            ("quantra", "namespace"),
            ("App", "class"),
            ("WindowOptions", "struct"),
            ("create_window", "function"),
            ("run", "function"),
            ("ipc", "function"),
            ("last_window_options", "function"),
        ] {
            assert!(
                parsed
                    .symbols
                    .iter()
                    .any(|s| s.name == name && s.kind == kind),
                "missing symbol {kind} {name}"
            );
        }
    }

    #[test]
    fn parses_common_languages() {
        let java = parse_code(
            "App.java",
            r#"
import java.util.List;
public class App {
    public static void main(String[] args) {}
    private int add(int a, int b) { return a + b; }
}
"#,
        )
        .unwrap();
        assert_eq!(java.language, "java");
        assert!(java.imports.iter().any(|i| i.contains("java.util.List")));
        assert!(java.symbols.iter().any(|s| s.name == "App" && s.kind == "class"));
        assert!(java.symbols.iter().any(|s| s.name == "main" && s.kind == "function"));
        assert!(java.symbols.iter().any(|s| s.name == "add"));

        let go = parse_code(
            "main.go",
            r#"
package main
import (
    "fmt"
    "os"
)
func main() {}
"#,
        )
        .unwrap();
        assert!(go.imports.iter().any(|i| i == "fmt"));
        assert!(go.imports.iter().any(|i| i == "os"));

        let cs = parse_code(
            "Svc.cs",
            r#"
using System;
namespace Acme.Core {
    public class Service {
        public void Run() {}
    }
}
"#,
        )
        .unwrap();
        assert!(cs.imports.iter().any(|i| i == "System"));
        assert!(cs.symbols.iter().any(|s| s.name == "Service" && s.kind == "class"));
        assert!(cs.symbols.iter().any(|s| s.name == "Run"));

        let php = parse_code(
            "User.php",
            r#"
<?php
use App\Models\User;
class UserController {
    public function show($id) { return $id; }
}
function helper() {}
"#,
        )
        .unwrap();
        assert!(php.imports.iter().any(|i| i.contains("User")));
        assert!(php.symbols.iter().any(|s| s.name == "show"));
        assert!(php.symbols.iter().any(|s| s.name == "helper"));

        let rb = parse_code(
            "user.rb",
            "require 'json'\nclass User\n  def name\n  end\nend\n",
        )
        .unwrap();
        assert!(rb.imports.iter().any(|i| i == "json"));
        assert!(rb.symbols.iter().any(|s| s.name == "User" && s.kind == "class"));
        assert!(rb.symbols.iter().any(|s| s.name == "name"));

        let tf = parse_code(
            "main.tf",
            "resource \"aws_instance\" \"web\" {\n}\nvariable \"region\" {}\n",
        )
        .unwrap();
        assert!(tf.symbols.iter().any(|s| s.name == "aws_instance.web"));
    }

    #[test]
    fn detects_supported_languages() {
        assert_eq!(detect_language("x.rs"), Some("rust"));
        assert_eq!(detect_language("x.tsx"), Some("typescript"));
        assert_eq!(detect_language("x.py"), Some("python"));
        assert_eq!(detect_language("x.go"), Some("go"));
        assert_eq!(detect_language("x.cpp"), Some("cpp"));
        assert_eq!(detect_language("x.hpp"), Some("cpp"));
        assert_eq!(detect_language("x.c"), Some("c"));
        assert_eq!(detect_language("x.mm"), Some("cpp"));
        assert_eq!(detect_language("x.java"), Some("java"));
        assert_eq!(detect_language("x.kt"), Some("kotlin"));
        assert_eq!(detect_language("x.cs"), Some("csharp"));
        assert_eq!(detect_language("x.php"), Some("php"));
        assert_eq!(detect_language("x.rb"), Some("ruby"));
        assert_eq!(detect_language("x.swift"), Some("swift"));
        assert_eq!(detect_language("x.dart"), Some("dart"));
        assert_eq!(detect_language("x.ex"), Some("elixir"));
        assert_eq!(detect_language("x.hs"), Some("haskell"));
        assert_eq!(detect_language("x.lua"), Some("lua"));
        assert_eq!(detect_language("x.tf"), Some("terraform"));
        assert_eq!(detect_language("Dockerfile"), Some("dockerfile"));
        assert_eq!(detect_language("x.txt"), None);
    }
}
