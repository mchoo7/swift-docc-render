/**
 * This source file is part of the Swift.org open source project
 *
 * Copyright (c) 2026 Apple Inc. and the Swift project authors
 * Licensed under Apache License v2.0 with Runtime Library Exception
 *
 * See https://swift.org/LICENSE.txt for license information
 * See https://swift.org/CONTRIBUTORS.txt for Swift project authors
*/

import { Comment, Fragment, Text } from 'vue';

export function hasSlotContent(nodes = []) {
  return nodes.some((node) => {
    // Render functions can leave raw children inside a fragment.
    if (typeof node === 'string') return node.trim().length > 0;
    if (Array.isArray(node)) return hasSlotContent(node);
    if (node == null || typeof node === 'boolean') return false;
    if (node.type === Comment) return false;
    if (node.type === Text) return node.children.trim().length > 0;
    if (node.type === Fragment) return hasSlotContent(node.children);
    return true;
  });
}
