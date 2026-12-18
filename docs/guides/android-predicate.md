---
title: Predicate Locator Strategy
---

The UiAutomator2 driver supports element lookup using the [predicate string locator strategy](../reference/locator-strategies.md#predicate-string).
It is inspired by the predicate string strategy of the XCUITest driver and is much faster than
XPath.

Predicate strings can be used to find elements only using one or more of their _own_ properties.
Properties of _other_ elements (parents/siblings/children) cannot be used in such selectors - if
those are required, prefer using the [Class Chain locator strategy](./android-class-chain.md) instead.

The strategy can be referenced using the name `-android predicate string`.

!!! info "Availability"

    This strategy is available since driver version 10.2.0 (UiAutomator2 server 11.6.0).
    Older versions reject such locators as an unsupported locator strategy.

## General Syntax

The syntax of a predicate string selector is based on the syntax defined in Apple's [Predicate Programming Guide](https://developer.apple.com/library/archive/documentation/Cocoa/Conceptual/Predicates/AdditionalChapters/Introduction.html),
though the driver aims to only support a subset of the full syntax.

A single predicate string must therefore consist of three parts:

* Left-hand expression: typically one of the supported [element attributes](../reference/element-attributes.md)
* Right-hand expression: typically one or more possible values for an element attribute
* Operator: how to compare the expressions, e.g., equality, regex match, inclusion, etc.

The order of the two expressions can also be swapped, and multiple predicate strings can also be
combined into a compound predicate.

Here are a few simple examples with their equivalent XPaths:

|Predicate string|XPath equivalent|
|---|---|
|`enabled == true`|`//*[@enabled = 'true']`|
|`text CONTAINS 'yolo'`|`//*[contains(@text, 'yolo')]`|
|`enabled == true AND text CONTAINS 'yolo'`|`//*[@enabled = 'true' and contains(@text, 'yolo')]`|

## Expression Rules

### Supported Element Attributes

Out of the available [element attributes](../reference/element-attributes.md), only those with a
plain value can be used in predicate string expressions. This excludes the following attributes:

* [`bounds`](../reference/element-attributes.md#bounds)
    * Individual numeric parts can be used via `bounds.left`, `bounds.top`, `bounds.right`,
      `bounds.bottom`, `bounds.width` and `bounds.height`
* [`collection-info`](../reference/element-attributes.md#collection-info) and [`collection-item-info`](../reference/element-attributes.md#collection-item-info)
* [`contentSize`](../reference/element-attributes.md#contentsize)
* [`extras`](../reference/element-attributes.md#extras)

All other attributes can be specified either using their default name or alias, and those
attributes excluded from the page source can be used without explicitly including them.

### Value Syntax

The driver supports multiple value types in predicate string expressions:

|<div style="width:7em">Type of value</div> |Description|
|---|---|
|Null|`NULL` or `NIL` (case-insensitive)|
|Boolean|`FALSE`, `NO`, or `0` for a logical false; `TRUE`, `YES`, or `1` for a logical true (case-insensitive)|
|Number|Decimal numbers can be standard integer, fixed-point notation, or floating point notation with exponential (e.g. `1`, `27`, `2.71828`, `19.75`, `9.2e-5`). Hexadecimal numbers are supported only in sets of 2 if escaped with `\x`/`\X` (e.g. `\xAB`), or in sets of 4 if escaped with `\u`/`\U` (e.g. `\uABCD`). Binary and octal numbers are not supported|
|String|Must be wrapped in single or double quotes. Both quote types are equivalent, e.g. (`"text"` is the same as `'text'`), however, they do not terminate each other  (e.g. `"a'b'c"` is equivalent to a space-separated concatenation of `a, 'b', c`)|
|Array|Items must be comma-separated and wrapped with curly braces (e.g. `{ 'comma', 'separated', 'literal', 'array' }`)|

## Operator Rules

The driver supports multiple categories of predicate operators.

### Basic Comparisons

* `=` , `==` - the left-hand and right-hand expressions are equal

* `!=` , `<>` - the left-hand and right-hand expressions are not equal

* `>` - the left-hand expression is greater than the right-hand expression

* `<` - the left-hand expression is lesser than the right-hand expression

* `>=` , `=>` - the left-hand expression is greater than or equal to the right-hand expression

* `<=` , `=<` - the left-hand expression is lesser than or equal to the right-hand expression

* `BETWEEN` - the left-hand expression is between, or equal to either of, the values specified in
  the right-hand expression. The right-hand expression must be an array consisting of two items -
  the upper and lower bound (e.g. `1 BETWEEN { 0 , 33 }`).

### String Comparisons

String comparisons are by default case and diacritic sensitive, but this can be changed using a
postfix. The postfix must include both square braces, and contain the `c` character to specify
case insensitivity, and/or the `d` character to specify diacritic insensitivity:

|Default|Case insensitive|Diacritic insensitive|Fully insensitive|
|---|---|---|---|
|`text LIKE '*bar'`|`text LIKE[c] '*bar'`|`text LIKE[d] '*bar'`|`text LIKE[cd] '*bar'`|

The following string comparison operators are supported:

* `BEGINSWITH` - the left-hand expression begins with the right-hand expression:

    === "Predicate String"

        ```
        text BEGINSWITH 'android:'
        ```

    === "XPath"

        ```
        //*[starts-with(@text, 'android:')]
        ```

* `CONTAINS` - the left-hand expression contains the right-hand expression:

    === "Predicate String"

        ```
        content-desc CONTAINS 'opera'
        ```

    === "XPath"

        ```
        //*[contains(@content-desc, 'opera')]
        ```

* `ENDSWITH` - the left-hand expression ends with the right-hand expression:

    === "Predicate String"

        ```
        content-desc ENDSWITH 'opera'
        ```

    === "XPath"

        ```
        //*[ends-with(@content-desc, 'opera')]
        ```

* `LIKE` - the left hand expression equals the right-hand expression using a limited
  regex-style comparison - `?` and `*` are allowed as wildcard characters, where `?` matches 1
  character and `*` matches 0 or more characters:

    === "Predicate String"

        ```
        content-desc LIKE '*Total: $*'
        ```

    === "XPath"

        ```
        //*[matches(@content-desc, '.*Total: \$.*')]
        ```

* `MATCHES` - the left hand expression equals the right hand expression, which must match a
  [Java regular expression](https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/util/regex/Pattern.html):

    === "Predicate String"

        ```
        text MATCHES '.*of [1-9]'
        ```

    === "XPath"

        ```
        //*[matches(@text, '.*of [1-9]')]
        ```

### Aggregate Operations

* `IN` - equivalent to an SQL `IN` operation, the left-hand side must appear in the collection
  specified by the right-hand side (e.g. `name IN { 'Ben', 'Melissa', 'Matthew' }`).
  The collection may be an array, set, or dictionary (for a dictionary, its values are used).

## Compound Predicate Rules

Compound predicates are created by combining two or more predicates using one of the following
operators:

* `AND` or `&&` - logical AND

* `OR` or `||` - logical OR

* `NOT` or `!` - logical NOT

The following keywords can also be used to substitute any predicate:

* `TRUEPREDICATE` - a predicate that always evaluates to `TRUE`

* `FALSEPREDICATE` - a predicate that always evaluates to `FALSE`

## Reserved Keywords

The following keywords are reserved:

`AND, OR, IN, NOT, ALL, ANY, SOME, NONE, LIKE, CASEINSENSITIVE, CI, MATCHES, CONTAINS, BEGINSWITH,
ENDSWITH, BETWEEN, NULL, NIL, SELF, TRUE, YES, FALSE, NO, FIRST, LAST, SIZE, ANYKEY, SUBQUERY,
CAST, TRUEPREDICATE, FALSEPREDICATE`

In order to use any of these keywords as a user identifier, they must be escaped using a hash
(`#`), e.g. `#CONTAINS`.
