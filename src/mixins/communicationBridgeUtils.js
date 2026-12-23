/**
 * This source file is part of the Swift.org open source project
 *
 * Copyright (c) 2021 Apple Inc. and the Swift project authors
 * Licensed under Apache License v2.0 with Runtime Library Exception
 *
 * See https://swift.org/LICENSE.txt for license information
 * See https://swift.org/CONTRIBUTORS.txt for Swift project authors
*/

export default {
  data() {
    return { routeContentUpdates: new WeakMap() };
  },
  watch: {
    $route: {
      flush: 'sync',
      handler(route) {
        const update = this.routeContentUpdates.get(route);
        this.routeContentUpdates.delete(route);
        if (update) update();
      },
    },
  },
  inject: {
    performanceMetricsEnabled: {
      default: false,
    },
    isTargetIDE: {
      default: false,
    },
  },
  methods: {
    // The router updates $route after it commits the URL. Keep a pending
    // update tied to that exact navigation so canceled updates are discarded.
    updateContentAfterNavigation(route, update) {
      this.routeContentUpdates.set(route, update);
    },
    // This function should be called every time a view's main content has been rendered and patched
    // onto the DOM.
    newContentMounted() {
      let time;

      if (this.performanceMetricsEnabled) {
        // Round the number to an integer, because the browser sometimes returns a float that
        // has too many decimals for the clients' native number types.
        time = Math.round(window.performance.now());
        if (!window.renderedTimes) {
          window.renderedTimes = [];
        }
        window.renderedTimes.push(time);
      }

      // Send the 'rendered' message when Vue has patched the DOM with the latest data.
      this.$bridge.send({
        type: 'rendered',
        data: {
          time,
        },
      });
    },
    /**
     * @param {Object} data
     */
    handleContentUpdateFromBridge(data) {
      this.topicData = data;
    },
  },
};
