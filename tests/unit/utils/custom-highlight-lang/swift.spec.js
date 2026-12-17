/**
 * This source file is part of the Swift.org open source project
 *
 * Copyright (c) 2021 Apple Inc. and the Swift project authors
 * Licensed under Apache License v2.0 with Runtime Library Exception
 *
 * See https://swift.org/LICENSE.txt for license information
 * See https://swift.org/CONTRIBUTORS.txt for Swift project authors
*/

import hljs from 'highlight.js/lib/core';
import swift from 'docc-render/utils/custom-highlight-lang/swift';

describe('swift', () => {
  let highlighter;
  let language;

  beforeEach(() => {
    highlighter = hljs.newInstance();
    language = swift(highlighter);
    highlighter.registerLanguage('swift', () => language);
  });

  it('recognizes the `distributed` keyword', () => {
    expect(language.keywords.keyword.includes('distributed')).toBe(true);
  });

  it('highlights the type name in a class declaration', () => {
    const { value } = highlighter.highlight('class Foobar {}', { language: 'swift' });
    expect(value).toContain('<span class="hljs-keyword">class</span>');
    expect(value).toContain('<span class="hljs-title class_">Foobar</span>');
  });
});
