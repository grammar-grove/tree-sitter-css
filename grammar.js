/**
 * @file CSS grammar for tree-sitter
 * @author Max Brunsfeld <maxbrunsfeld@gmail.com>
 * @author Amaan Qureshi <contact@amaanq.com>
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

export default grammar({
  name: "css",

  // `<!--` and `-->` are ignored in a stylesheet (CSS Syntax, CDO and CDC tokens).
  extras: ($) => [/\s/, $.comment, $.js_comment, $._cdo_cdc],

  externals: ($) => [
    $._descendant_operator,
    $._pseudo_class_selector_colon,
    $.__error_recovery,
    // Never emitted; lets the scanner distinguish declarations from selector-only contexts.
    $.__declaration_colon,
  ],

  inline: ($) => [$._top_level_item, $._block_item],

  rules: {
    stylesheet: ($) => seq(repeat($._top_level_item), optional(alias($.last_declaration, $.declaration))),

    _top_level_item: ($) =>
      choice(
        $.declaration,
        $.rule_set,
        $.import_statement,
        $.media_statement,
        $.charset_statement,
        $.namespace_statement,
        $.keyframes_statement,
        $.supports_statement,
        $.scope_statement,
        $.at_rule,
        alias($._worded_at_rule, $.at_rule),
      ),

    // `@theme default inline reference { }`. Only at the top level: in a block, several words are a PostCSS statement.
    _worded_at_rule: ($) =>
      seq($.at_keyword, alias($.identifier, $.keyword_query), repeat1(alias($.identifier, $.keyword_query)), $.block),

    // Statements

    import_statement: ($) =>
      seq("@import", $._value, repeat(choice($.call_expression, $.supports_clause)), sep(",", $._query), ";"),

    // The `supports()` condition of an `@import`.
    supports_clause: ($) =>
      seq(
        "supports",
        token.immediate("("),
        choice($._query, seq(alias($.identifier, $.feature_name), ":", repeat1($._value))),
        ")",
      ),

    media_statement: ($) => seq("@media", sep1(",", $._query), $.block),

    charset_statement: ($) => seq("@charset", $._value, ";"),

    namespace_statement: ($) =>
      seq("@namespace", optional(alias($.identifier, $.namespace_name)), choice($.string_value, $.url_expression), ";"),

    keyframes_statement: ($) =>
      seq(
        choice("@keyframes", alias(/@[-a-z]+keyframes/, $.at_keyword)),
        choice(alias($.identifier, $.keyframes_name), alias($.string_value, $.keyframes_name)),
        $.keyframe_block_list,
      ),

    keyframe_block_list: ($) => seq("{", repeat($.keyframe_block), "}"),

    keyframe_block: ($) => seq(sep1(",", choice($.from, $.to, $.integer_value, $.float_value)), $.block),

    from: (_) => "from",
    to: (_) => "to",

    supports_statement: ($) => seq("@supports", $._query, $.block),

    scope_statement: ($) =>
      seq("@scope", optional(seq("(", $._selector, ")", optional(seq("to", "(", $._selector, ")")))), $.block),

    postcss_statement: ($) => prec(-1, seq($.at_keyword, repeat(choice($._value, $.important_value)), ";")),

    at_rule: ($) =>
      choice(
        seq(
          alias("@layer", $.at_keyword),
          sep(",", alias(choice($.identifier, $._dotted_name), $.keyword_query)),
          choice(";", $.block),
        ),
        seq(
          alias("@page", $.at_keyword),
          optional(alias($.identifier, $.keyword_query)),
          optional(seq(alias($._pseudo_class_selector_colon, ":"), $.class_name)),
          $.block,
        ),
        seq(
          alias("@container", $.at_keyword),
          optional(alias($.identifier, $.keyword_query)),
          sep1(",", $._query),
          $.block,
        ),
        seq(
          alias("@font-feature-values", $.at_keyword),
          choice(repeat1(alias($.identifier, $.keyword_query)), $.string_value),
          $.block,
        ),
        // `@function --name(--a <type>: default) returns <type> { … }`
        seq(
          alias("@function", $.at_keyword),
          alias($.identifier, $.function_name),
          token.immediate("("),
          sep(",", $.parameter),
          ")",
          optional(seq("returns", $._type_value)),
          $.block,
        ),
        seq($.at_keyword, sep(",", $._prelude), choice(";", $.block)),
        seq(
          alias("@custom-variant", $.at_keyword),
          alias($.identifier, $.keyword_query),
          choice(seq("(", $.selectors, ")", ";"), $.block),
        ),
      ),

    // The prelude of an unknown at-rule: `url-prefix()`, `default inline reference`, `not inline("a")`.
    _prelude: ($) =>
      choice($._query, $.string_value, $.call_expression, $.url_expression, alias($._negated_call, $.unary_query)),

    _negated_call: ($) => seq("not", $.call_expression),

    // A parameter of a `@function`.
    parameter: ($) =>
      seq(alias($.identifier, $.plain_value), optional($._type_value), optional(seq(":", repeat1($._value)))),

    // `<length>` or `type(<length> | <percentage>)`.
    _type_value: ($) => choice(alias($._syntax_component, $.plain_value), $.call_expression),

    // Rule sets

    rule_set: ($) => seq($.selectors, $.block),

    selectors: ($) => sep1(",", $._selector),

    block: ($) => seq("{", repeat($._block_item), optional(alias($.last_declaration, $.declaration)), "}"),

    _block_item: ($) =>
      choice(
        $.declaration,
        $.rule_set,
        $.import_statement,
        $.media_statement,
        $.charset_statement,
        $.namespace_statement,
        $.keyframes_statement,
        $.supports_statement,
        $.scope_statement,
        $.postcss_statement,
        $.at_rule,
      ),

    // The `<!--` and `-->` that once hid a stylesheet from browsers without CSS.
    _cdo_cdc: (_) => token(prec(1, choice("<!--", "-->"))),

    // Selectors

    _selector: ($) =>
      choice(
        $.universal_selector,
        alias($.identifier, $.tag_name),
        $.class_selector,
        $.nesting_selector,
        $.pseudo_class_selector,
        $.pseudo_element_selector,
        $.id_selector,
        $.attribute_selector,
        $.string_value,
        $.child_selector,
        $.descendant_selector,
        $.sibling_selector,
        $.adjacent_sibling_selector,
        $.namespace_selector,
      ),

    nesting_selector: (_) => "&",

    universal_selector: (_) => "*",

    class_selector: ($) => prec(1, seq(optional($._selector), ".", $.class_name)),

    pseudo_class_selector: ($) =>
      seq(
        optional($._selector),
        alias($._pseudo_class_selector_colon, ":"),
        choice(
          // Either a specific pseudo-class that can only accept a selector…
          seq(
            alias(choice("has", "not", "is", "where", "host", "host-context"), $.class_name),
            alias($.pseudo_class_with_selector_arguments, $.arguments),
          ),

          // …or an `nth-child` or `nth-last-child` selector (which can
          // optionally accept a selector)…
          $._nth_child_pseudo_class_selector,

          // …or any other pseudo-class (for which we'll allow a more diverse set
          // of arguments).
          seq($.class_name, optional(alias($.pseudo_class_arguments, $.arguments))),

          // …or a standalone `host` pseudo-class (as `:host` doesn't require arguments).
          alias("host", $.class_name),
        ),
      ),

    // Only `nth-child`/`nth-last-child`, not `nth-of-type`/`nth-last-of-type`,
    // allows an optional filtering selector as a parameter.
    _nth_child_pseudo_class_selector: ($) =>
      seq(
        alias(choice("nth-child", "nth-last-child"), $.class_name),
        alias($.pseudo_class_nth_child_arguments, $.arguments),
      ),

    pseudo_element_selector: ($) =>
      seq(
        optional($._selector),
        "::",
        alias($.identifier, $.tag_name),
        optional(alias($.pseudo_element_arguments, $.arguments)),
      ),

    id_selector: ($) =>
      seq(optional($._selector), "#", choice(alias($.identifier, $.id_name), alias($._escaped_name, $.id_name))),

    attribute_selector: ($) =>
      seq(
        optional($._selector),
        token(prec(1, "[")),
        alias(choice($.identifier, $._escaped_name, $.namespace_selector), $.attribute_name),
        optional(seq(choice("=", "~=", "^=", "|=", "*=", "$="), $._value, optional($.attribute_flag))),
        "]",
      ),

    attribute_flag: (_) => choice("i", "I", "s", "S"),

    child_selector: ($) => prec.left(seq(optional($._selector), ">", $._selector)),

    descendant_selector: ($) => prec.left(seq($._selector, $._descendant_operator, $._selector)),

    sibling_selector: ($) => prec.left(seq(optional($._selector), "~", $._selector)),

    adjacent_sibling_selector: ($) => prec.left(seq(optional($._selector), "+", $._selector)),

    namespace_selector: ($) => prec.left(seq(optional($._selector), "|", $._selector)),

    pseudo_class_arguments: ($) => seq(token.immediate("("), sep(",", choice($._selector, repeat1($._value))), ")"),

    pseudo_class_with_selector_arguments: ($) => seq(token.immediate("("), sep(",", $._selector), ")"),

    pseudo_class_nth_child_arguments: ($) =>
      prec(
        -1,
        seq(
          token.immediate("("),
          choice(
            alias("even", $.plain_value),
            alias("odd", $.plain_value),
            $.integer_value,
            alias($._nth_functional_notation, $.plain_value),
          ),
          optional(seq("of", $._selector)),
          ")",
        ),
      ),

    // An+B notation for `nth-child`/`nth-last-child`.
    _nth_functional_notation: (_) => /[+-]?\d*[nN](\s*[+-]\s*\d+)?/,

    pseudo_element_arguments: ($) => seq(token.immediate("("), sep(",", choice($._selector, repeat1($._value))), ")"),

    // Declarations

    _property_name: ($) =>
      seq(
        alias(optional($.universal_selector), $.css_hack_star),
        choice(alias($.identifier, $.property_name), alias($._escaped_name, $.property_name)),
      ),

    declaration: ($) =>
      seq(
        $._property_name,
        choice(":", $.__declaration_colon),
        // A custom property may have an empty value: `--x: ;`.
        // A custom property may also hold a block: `--mixin: { a: b; };`.
        optional(choice(seq($._value, repeat(seq(optional(","), $._value)), optional($.important)), $.block)),
        prec.left(2, seq(";", repeat(";"))),
      ),

    last_declaration: ($) =>
      prec(
        1,
        seq(
          $._property_name,
          choice(":", $.__declaration_colon),
          choice(seq($._value, repeat(seq(optional(","), $._value)), optional($.important)), $.block),
          repeat(";"),
        ),
      ),

    // `!important` is matched case-insensitively.
    important: (_) => seq("!", token(prec(1, /[iI][mM][pP][oO][rR][tT][aA][nN][tT]/))),

    // Media queries

    _query: ($) =>
      choice(
        alias($.identifier, $.keyword_query),
        $.feature_query,
        $.binary_query,
        $.unary_query,
        $.selector_query,
        $.parenthesized_query,
        $.range_query,
        $.function_query,
      ),

    // Media Queries 4 range syntax: `(width > 400px)`, `(400px <= width < 900px)`.
    range_query: ($) =>
      seq(
        "(",
        $._range_operand,
        $.range_operator,
        $._range_operand,
        optional(seq($.range_operator, $._range_operand)),
        ")",
      ),

    // Not `_value`: a `plain_value` may hold a `:`, which would swallow the `name:` of a feature query.
    _range_operand: ($) =>
      choice(
        alias($.identifier, $.feature_name),
        $.integer_value,
        $.float_value,
        $.call_expression,
        alias($._ratio, $.binary_expression),
      ),

    // A ratio such as `16/9`, only between two numbers so that `value / feature` stays an error.
    _ratio: ($) => seq(choice($.integer_value, $.float_value), "/", choice($.integer_value, $.float_value)),

    range_operator: (_) => choice("<", "<=", ">", ">=", "="),

    // `style()` and `scroll-state()` container queries.
    function_query: ($) =>
      seq(
        alias(choice("style", "scroll-state"), $.function_name),
        token.immediate("("),
        choice($._query, seq(alias($.identifier, $.feature_name), ":", repeat1($._value))),
        ")",
      ),

    feature_query: ($) => seq("(", alias($.identifier, $.feature_name), ":", repeat1($._value), ")"),

    parenthesized_query: ($) => seq("(", $._query, ")"),

    binary_query: ($) => prec.left(seq($._query, choice("and", "or"), $._query)),

    unary_query: ($) => prec(1, seq(choice("not", "only"), $._query)),

    selector_query: ($) => seq("selector", "(", $._selector, ")"),

    // Property Values

    _value: ($) =>
      prec(
        -1,
        choice(
          alias($.identifier, $.plain_value),
          $.plain_value,
          $.color_value,
          $.integer_value,
          $.float_value,
          $.string_value,
          $.grid_value,
          $.binary_expression,
          $.parenthesized_value,
          $.call_expression,
          $.if_expression,
          $.url_expression,
          $.important,
          alias($._syntax_component, $.plain_value),
        ),
      ),

    // A syntax component such as `<length>`, as in `attr(data-w type(<length>))`.
    _syntax_component: (_) => token(/<[a-zA-Z-]+>[+#]?/),

    parenthesized_value: ($) => seq("(", $._value, ")"),

    // The optional `\9` or `\0` suffix is the old Internet Explorer hack.
    color_value: (_) => seq("#", token.immediate(/[0-9a-fA-F]{3,8}(\\[09])?/)),

    string_value: ($) =>
      choice(
        seq("'", repeat(choice(alias($._single_quoted, $.string_content), $.escape_sequence)), "'"),
        seq('"', repeat(choice(alias($._double_quoted, $.string_content), $.escape_sequence)), '"'),
      ),

    // Immediate and preferred over the extras, so that `"<!--"` keeps its content.
    _single_quoted: (_) => token.immediate(prec(1, /[^\\'\n]+/)),
    _double_quoted: (_) => token.immediate(prec(1, /[^\\"\n]+/)),

    escape_sequence: (_) => token(seq("\\", choice(/[0-9a-fA-F]{1,6}\s?/, /[^0-9a-fA-F\n\r]/, /\r?\n/))),

    integer_value: ($) => seq(token(seq(optional(choice("+", "-")), /\d+/)), optional($.unit), optional($._ie_hack)),

    float_value: ($) =>
      seq(
        token(
          seq(
            optional(choice("+", "-")),
            /\d*/,
            choice(seq(".", /\d+/), seq(/[eE]/, optional("-"), /\d+/), seq(".", /\d+/, /[eE]/, optional("-"), /\d+/)),
          ),
        ),
        optional($.unit),
        optional($._ie_hack),
      ),

    // The `\9` and `\0` suffixes that only old Internet Explorer reads.
    _ie_hack: (_) => token.immediate(/\\(0\/?|9)/),

    // A unit keeps the hack written after it: `1px\9` is a number, not a number and a word.
    unit: (_) => token.immediate(/[a-zA-Z%]+(\\(0\/?|9))?/),

    grid_value: ($) => seq("[", $._value, repeat(seq(optional(","), $._value)), "]"),

    call_expression: ($) =>
      seq(
        choice(
          alias($.identifier, $.function_name),
          // `progid:DXImageTransform.Microsoft.gradient(…)`, the old Internet Explorer filter.
          alias(token(prec(1, /progid:[a-zA-Z0-9.]+/)), $.function_name),
        ),
        $.arguments,
      ),

    // `if(style(--x: y): 1px; else: 2px)`. The `(` is part of the token, so that `if` alone stays a name.
    if_expression: ($) => seq(alias(token(prec(1, /[iI][fF]\(/)), "if("), sep1(";", $.if_branch), optional(";"), ")"),

    // The `else` condition is an ordinary `keyword_query`.
    if_branch: ($) =>
      seq(choice($._query, alias($._if_test, $.function_query)), ":", repeat1($._value), optional($.important)),

    // The `media()` and `supports()` tests, which only `if()` has.
    _if_test: ($) =>
      seq(
        alias(choice("media", "supports"), $.function_name),
        token.immediate("("),
        choice(
          $._query,
          seq(alias($.identifier, $.feature_name), ":", repeat1($._value)),
          // A range without its own parentheses: `media(width >= 600px)`.
          seq($._range_operand, $.range_operator, $._range_operand),
        ),
        ")",
      ),

    binary_expression: ($) => prec.left(seq($._value, choice("+", "-", "*", "/"), $._value)),

    arguments: ($) => seq(token.immediate("("), sep(choice(",", ";"), repeat1($._value)), ")"),

    // The `(` is part of the token, so that `url` alone stays an ordinary name, as in `[type=url]`.
    url_expression: ($) =>
      seq(
        alias(token(prec(1, /[uU][rR][lL]\(/)), "url("),
        field("value", choice($.plain_url, $.plain_value, $.string_value)),
        ")",
      ),

    // An identifier holding at least one escape, such as `data\:x` or `--a\.b`.
    _escaped_name: (_) =>
      token(
        seq(
          optional(choice("-", /(--|-?[a-zA-Z_\xA0-\u{10FFFF}])[a-zA-Z0-9-_\xA0-\u{10FFFF}]*/u)),
          /\\([0-9a-fA-F]{1,6}[ \t]?|[^0-9a-fA-F\n\r])/,
          repeat(choice(/[a-zA-Z0-9-_\xA0-\u{10FFFF}]/u, /\\([0-9a-fA-F]{1,6}[ \t]?|[^0-9a-fA-F\n\r])/)),
        ),
      ),

    _dotted_name: (_) =>
      token(
        /-?[a-zA-Z_\xA0-\u{10FFFF}][a-zA-Z0-9-_\xA0-\u{10FFFF}]*(\.-?[a-zA-Z_\xA0-\u{10FFFF}][a-zA-Z0-9-_\xA0-\u{10FFFF}]*)+/u,
      ),

    class_name: ($) =>
      seq(
        choice($.identifier, $.escape_sequence),
        repeat(choice(alias(/[a-zA-Z0-9-_\xA0-\u{10FFFF}]+/u, $.identifier), $.escape_sequence)),
      ),

    identifier: (_) => /(--|-?[a-zA-Z_\xA0-\u{10FFFF}])[a-zA-Z0-9-_\xA0-\u{10FFFF}]*/u,

    at_keyword: (_) => /@[a-zA-Z-_]+/,

    js_comment: (_) => token(prec(-1, seq("//", /.*/))),

    comment: (_) => token(seq("/*", /[^*]*\*+([^/*][^*]*\*+)*/, "/")),

    plain_value: (_) =>
      token(
        seq(
          repeat(
            choice(
              /[-_]/,
              /\/[^\*\s,;!{}()\[\]]/, // Slash not followed by a '*' (which would be a comment)
            ),
          ),
          /[a-zA-Z]/,
          repeat(
            choice(
              /[^/\s,;!{}()\[\]]/, // Not a slash, not a delimiter character
              /\/[^\*\s,;!{}()\[\]]/, // Slash not followed by a '*' (which would be a comment)
            ),
          ),
        ),
      ),

    plain_url: (_) =>
      token(
        // Regex derived from https://www.w3.org/TR/CSS2/grammar.html
        // TODO: add support for non-ASCII characters also allowed by the specs
        /([!#$%&*-~]|\\[^\r\n\f0-9a-f])+/,
      ),

    important_value: (_) => token(seq("!", /[a-zA-Z]/, repeat(/[a-zA-Z0-9-_]/))),
  },
});

/**
 * Creates a rule to optionally match one or more of the rules separated by `separator`
 *
 * @param {RuleOrLiteral} separator
 *
 * @param {RuleOrLiteral} rule
 *
 * @returns {ChoiceRule}
 */
function sep(separator, rule) {
  return optional(sep1(separator, rule));
}

/**
 * Creates a rule to match one or more of the rules separated by `separator`
 *
 * @param {RuleOrLiteral} separator
 *
 * @param {RuleOrLiteral} rule
 *
 * @returns {SeqRule}
 */
function sep1(separator, rule) {
  return seq(rule, repeat(seq(separator, rule)));
}
