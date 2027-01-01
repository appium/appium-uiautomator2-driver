---
title: Class Chain Locator Strategy
---

The UiAutomator2 driver supports element lookup using the [class chain locator strategy](../reference/locator-strategies.md#class-chain).
It is inspired by the class chain strategy of the XCUITest driver, and is a simplified and much
faster alternative of [XPath](../reference/locator-strategies.md#xpath).

Class chains can be used to find elements using their own properties, as well as those of other
elements, such as parents, siblings and/or children. The strategy aims to fit the majority of
usecases where an XPath would otherwise be the only option.

The strategy can be referenced using the name `-android class chain`.

!!! tip

    Use [predicate string](./android-predicate.md) locators for elements that can be identified
    only by their own attributes. Class chain is the right choice when the element can be found
    only in relation to other elements, like its parent, descendants or siblings.

## General Syntax

The syntax of the Android class chain aims to match its XCUITest driver counterpart, which itself
is a layer over Apple's [`XCUIElementQuery`](https://developer.apple.com/documentation/xctest/xcuielementquery)
lookup calls with some additional features, taking a form similar to a standard XPath. However,
unlike XPaths, class chains do not require retrieving the full application page source, resulting
in greater performance.

The general syntax rules are as follows:

* A class chain selector consists of one or more _steps_, separated by a forward slash (`/`)
* Each step matches against the children of all elements found in the previous step
* Each step must specify the type of element to match against
* Each step can optionally narrow down the selection using a positional index and/or predicate
  (using [the predicate string selector syntax](./android-predicate.md#general-syntax))
* Each step can optionally begin with an axis indicator to specify traversal across ancestors or
  siblings, as opposed to children

Here are a few simple examples with their equivalent XPaths:

|Class chain|XPath equivalent|
|---|---|
|`android.widget.Button`|`/*/android.widget.Button`|
|`**/android.widget.Button`|`//android.widget.Button`|
|``**/android.widget.Button[`text == 'hello'`]``|`//android.widget.Button[@text = 'hello']`|
|``**/android.widget.Button[2]``|`(//android.widget.Button)[2]`|

## Step Basics

Every step must specify the type of element to match against. This type must match the full name of
the Android element class (the [`class`](../reference/element-attributes.md#class) attribute), e.g.
`android.widget.Button`.

It is also possible to match against any element type using the asterisk (`*`).

## Children and Descendants

Multiple steps can be separated by `/`. Each next step matches against the _direct children_ of all
elements matched by the previous step. It is also possible to match all _descendants_ instead, by
using the `**/` step (equivalent to `//` in XPath).

Unlike XPath, the first step in a class chain _cannot_ match the window root element (`hierarchy`),
but is _relative to it_ instead, thereby only matching against its children or descendants.
Available root elements depend on the [`enableMultiWindows`](../reference/settings.md#enablemultiwindows)
and [`enableTopmostWindowFromActivePackage`](../reference/settings.md#enabletopmostwindowfromactivepackage)
settings.

Invisible elements are skipped, unless the [`allowInvisibleElements`](../reference/settings.md#allowinvisibleelements)
setting is enabled, or the class of the element is included in the
[`alwaysTraversableViewClasses`](../reference/settings.md#alwaystraversableviewclasses) setting.

Toast messages are not searched. The page source adds them to the end of the tree as synthetic
elements built from the toast notifications, they are not part of the accessibility tree that
a class chain walks, whereas XPath looks them up in the page source.

|Class chain|XPath equivalent|
|---|---|
|`android.view.View/android.widget.Button`|`/*/android.view.View/android.widget.Button`|
|`**/android.widget.Button`|`//android.widget.Button`|
|`**/android.view.View/**/android.widget.TextView`|`//android.view.View//android.widget.TextView`|
|`**/android.view.View/*/android.widget.TextView`|`//android.view.View/*/android.widget.TextView`|

## Positions

A position index can be optionally specified after the element type, in order to select a single
element among the resulting matches. The position must be enclosed in square brackets.

Position values must be integers written with ASCII digits. They begin at `1` (and cannot be `0`),
while negative values can also be used to count from the end of the list.

Avoid using positions in intermediate steps, as this decreases lookup performance.

!!! warning

    Unlike XPath, class chain positions match against _the entire preceding chain_, not just the
    previous step. XPath equivalents to such class chains must therefore be enclosed in round
    brackets.

|Class chain|XPath equivalent|
|---|---|
|`**/android.view.View[2]`|`(//android.view.View)[2]`|
|`**/android.view.View[-1]`|`(//android.view.View)[last()]`|
|`**/android.view.View/android.widget.Button[2]`|`(//android.view.View/android.widget.Button)[2]`|
|`android.view.View[2]/*[-2]`|`/*/android.view.View[2]/*[last() - 1]`|

## Predicates

Predicates can be optionally specified after the element type (but _before_ the position), in
order to further narrow down the selection. They follow the same syntax as
[the predicate string selector](./android-predicate.md#general-syntax). Both single and compound
predicates are supported, and multiple predicates can also be specified one after another.

Like positions, each predicate must also be enclosed in square brackets, but additionally require a
second pair of enclosing symbols within the brackets, which can be either backticks (`` ` ``) or
dollar signs (`$`):

- ``[`predicate`]`` - the predicate is applied to the matched elements themselves, similar to the
  XCTest [`matchingPredicate:`](https://developer.apple.com/documentation/xctest/xcuielementquery/1500471-matchingpredicate?language=objc)
  selector
- `[$predicate$]` - the predicate is applied to all _descendants_ of the matched elements, similar
  to the XCTest [`containingPredicate:`](https://developer.apple.com/documentation/xctest/xcuielementquery/1500956-containingpredicate?language=objc)
  selector. An element is selected if at least one of its descendants satisfies the predicate.

If the predicate itself uses backticks or dollar signs, they must be escaped by doubling, but this
is only required for the symbols that match the enclosing pair, e.g. `text == 'a$b'` can be used
verbatim as a matching predicate (``[`text == 'a$b'`]``), but requires escaping in order to work as
a containing predicate (`[$text == 'a$$b'$]`).

A predicate must not be empty, and its text is never used as a format string, so it must not
contain format specifiers like `%@`.

|Class chain|XPath equivalent|
|---|---|
|``**/android.widget.Button[`text == 'OK'`]``|`//android.widget.Button[@text='OK']`|
|``**/*[`text == 'OK' AND hint CONTAINS 'done'`]``|`//*[@text='OK' and contains(@hint, 'done')]`|
|``**/*[`text == 'OK'`][`hint CONTAINS 'done'`]``|`//*[@text='OK' and contains(@hint, 'done')]`|
|``**/android.widget.Button[$text == 'OK'$]``|`//android.widget.Button[.//*[@text='OK']]`|
|``**/*[`content-desc BEGINSWITH 'A'`][-1]``|`(//*[starts-with(@content-desc, 'A')])[last()]`|

## Axis Indicators

An axis indicator can be optionally specified _before_ the element type in order to change the
direction of the matcher. These indicators are equivalent to XPath axes:

|Axis indicator|Selects|XPath equivalent|
|---|---|---|
|None|Children or descendants|None/`child::` or `descendant::`|
|`..`[^parent]|Direct parent|`..` or `parent::*`|
|`^`|Ancestors|`ancestor::`|
|`>`|Following siblings|`following-sibling::`|
|`<`|Preceding siblings|`preceding-sibling::`|
|`~`|All siblings|Union of `following-sibling::` and `preceding-sibling::`|

When using an axis indicator, all element types, predicates and positions can still be used. The
only exception is `..`, which has neither a type nor a position, but may have predicates.

An axis indicator may follow any step (except for `**/`), and may also start the chain, in which
case it is relative to the element the search is made from, for example, when querying an element
within another element.

|<div style="width:22em">Class chain</div>|XPath equivalent|
|---|---|
|``**/*[`text == 'A'`]/../android.view.View``|`//*[@text='A']/../android.view.View`|
|``**/*[`text == 'A'`]/..[`hint == 'B'`]``|`//*[@text='A']/parent::*[@hint='B']`|
|``**/*[`text == 'A'`]/^android.view.View``|`//*[@text='A']/ancestor::android.view.View`|
|``**/*[`text == 'A'`]/<*[`hint == 'B'`]``|`//*[@text='A']/preceding-sibling::*[@hint='B']`|
|``**/*[`text == 'A'`]/>*[`hint == 'B'`]``|`//*[@text='A']/following-sibling::*[@hint='B']`|
|``**/*[`text == 'A'`]/~*[`hint == 'B'`]``|`//*[@text='A']/preceding-sibling::*[@hint='B'] | //*[@text='A']/following-sibling::*[@hint='B']`|

If using axis indicators with positions, the positional order takes the axis into account, the same
way as for XPaths:

* Indices begin from the nearest element for `^` (ancestor) and `<` (preceding sibling)
* Indices follow the document order for `>` (following sibling) and `~` (all siblings)
* Negative indices start from the opposite end

Since class chain positions match against the entire preceding chain (see [Positions](#positions)),
if a search using an axis indicator returns multiple results, any added position applies to the
full merged and deduplicated set of these results.

|Class chain|XPath equivalent|
|---|---|
|`^android.widget.TextView[1]`|`ancestor::android.widget.TextView[1]`|
|`^*[-1]`|`ancestor::*[last()]`|
|`<android.view.View[1]`|`preceding-sibling::android.view.View[1]`|
|`>android.view.View[-1]`|`following-sibling::android.view.View[last()]`|

## Performance

A class chain reads the accessibility tree lazily and only once per lookup. The children of a node
are fetched only when the search gets to them, and a lookup of a single element stops at the first
match, unless the last step has a negative position. Reading the accessibility nodes dominates the
time for all the strategies, so the numbers depend on the device and the screen, and are only
good for comparing the strategies.

In measurements on an API 36 emulator, on a screen of the Settings app with about 70 elements,
the median times were about:

|Lookup|Class chain|UiSelector|XPath|
|---|---|---|---|
|a single element by its text|10 ms|10 ms|22 ms|
|a single element by its resource id|6 ms|5 ms|22 ms|
|all 19 elements of a class|19 ms|36 ms|22 ms|
|all 9 elements with a resource id|20 ms|27 ms|23 ms|

So looking up a single element is about as fast as with [`-android uiautomator`](../reference/locator-strategies.md#uiautomator),
and the lookups of multiple elements are faster than with both alternatives.

## Migrating from XPath

To migrate existing XPath locators to `-android class chain`, you can use the third-party
[xpath-to-android-class-chain](https://github.com/domovou69/xpath-to-android-class-chain) converter.
It needs no installation:

```bash
npx xpath-to-android-class-chain ./tests                  # show the changes, write nothing
npx xpath-to-android-class-chain ./tests --write          # save only the exact conversions
npx xpath-to-android-class-chain ./tests --write --loose  # also save the close ones, see their warnings
```

Locators it cannot convert are left unchanged and reported with the reason.

[^parent]: The element type is omitted for this axis, same as for its XPath equivalent
