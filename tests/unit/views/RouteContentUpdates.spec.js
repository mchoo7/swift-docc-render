/**
 * This source file is part of the Swift.org open source project
 *
 * Copyright (c) 2026 Apple Inc. and the Swift project authors
 * Licensed under Apache License v2.0 with Runtime Library Exception
 *
 * See https://swift.org/LICENSE.txt for license information
 * See https://swift.org/CONTRIBUTORS.txt for Swift project authors
*/

import { mount } from '@vue/test-utils';
import { createRouter, createWebHistory, RouterView } from 'vue-router';
import { h, nextTick } from 'vue';
import DocumentationTopic from 'docc-render/views/DocumentationTopic.vue';
import Topic from 'docc-render/views/Topic.vue';
import TutorialsOverview from 'docc-render/views/TutorialsOverview.vue';
import { fetchData, fetchDataForRouteEnter } from 'docc-render/utils/data';

vi.mock('docc-render/utils/data', { spy: true });

describe('route content updates', () => {
  it.each([DocumentationTopic, Topic, TutorialsOverview])(
    '$name renders updated content after the URL commits',
    async (view) => {
      const initialURL = window.location.href;
      const initialPath = '/docs/old';
      const nextPath = '/docs/new';
      window.history.replaceState(null, '', initialPath);
      const history = createWebHistory();
      // Keep the view's guards and watchers while isolating its rendered output.
      const component = {
        ...view,
        render() {
          return h('main', this.topicData?.identifier.url);
        },
      };
      const router = createRouter({
        history,
        routes: [{ path: '/docs/:id', component }],
      });
      const rendered = [];
      fetchData.mockRejectedValue(new Error('No index for this fixture'));
      fetchDataForRouteEnter.mockImplementation(async ({ path }) => ({
        identifier: { url: path, interfaceLanguage: 'swift' },
        metadata: { title: path },
      }));
      const wrapper = mount(RouterView, {
        global: {
          plugins: [router],
          provide: { isTargetIDE: true },
          mocks: {
            $bridge: {
              on: vi.fn(),
              off: vi.fn(),
              send({ type }) {
                if (type === 'rendered') {
                  rendered.push([window.location.pathname, wrapper.text()]);
                }
              },
            },
          },
        },
      });

      try {
        await router.isReady();
        await nextTick();
        expect(wrapper.text()).toBe(initialPath);
        rendered.length = 0;

        const allowNavigation = router.beforeResolve(() => false);
        await router.push(nextPath);
        await nextTick();
        allowNavigation();
        expect(wrapper.text()).toBe(initialPath);
        expect(rendered).toEqual([]);

        await router.push(nextPath);
        await nextTick();
        expect(rendered).toEqual([[nextPath, nextPath]]);
      } finally {
        wrapper.unmount();
        history.destroy();
        window.history.replaceState(null, '', initialURL);
      }
    },
  );
});
