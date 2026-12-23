/**
 * This source file is part of the Swift.org open source project
 *
 * Copyright (c) 2026 Apple Inc. and the Swift project authors
 * Licensed under Apache License v2.0 with Runtime Library Exception
 *
 * See https://swift.org/LICENSE.txt for license information
 * See https://swift.org/CONTRIBUTORS.txt for Swift project authors
*/

import { createMemoryHistory, createRouter } from 'vue-router';
import { config, mount } from '@vue/test-utils';
import LinkableHeading from 'docc-render/components/ContentNode/LinkableHeading.vue';
import LocaleSelector from 'docc-render/components/LocaleSelector.vue';
import OnThisPageNav from 'docc-render/components/OnThisPageNav.vue';
import SuggestLang from 'docc-render/components/SuggestLang.vue';
import MobileDropdown from 'docc-render/components/Tutorial/NavigationBar/MobileDropdown.vue';
import SectionIntro from 'docc-render/components/Tutorial/SectionIntro.vue';
import TutorialsNavigationLink
  from 'docc-render/components/TutorialsOverview/TutorialsNavigationLink.vue';
import { defaultLocale } from 'theme/lang/index';
import { addPrefixedRoutes } from 'docc-render/utils/route-utils';
import { fallbackRoutes, pagesRoutes } from 'docc-render/routes';
import FetchError from 'docc-render/errors/FetchError';
import SwiftDocCRenderRouter from 'docc-render/setup-utils/SwiftDocCRenderRouter';
import { saveScrollOnReload } from 'docc-render/utils/router-utils';

const stub = { render: () => null };

// Same route table as the default `createRouterInstance`, with stubbed views so
// navigating doesn't trigger their data fetching guards.
const createTestRouter = () => createRouter({
  history: createMemoryHistory(),
  routes: [
    ...addPrefixedRoutes(pagesRoutes),
    ...fallbackRoutes,
  ].map(route => ({ ...route, component: stub })),
});

it('renders the server-error route at the failed URL', async () => {
  const history = createMemoryHistory('/docs');
  const path = '/documentation/example%2Fsymbol/';
  const url = `${path}?context=example&tag=one&tag=two#overview`;
  const router = SwiftDocCRenderRouter({
    history,
    routes: [
      {
        ...pagesRoutes.find(route => route.name === 'documentation-topic'),
        component: stub,
        beforeEnter(to) {
          throw new FetchError(to);
        },
      },
      ...fallbackRoutes.map(route => ({ ...route, component: stub })),
    ],
    scrollBehavior: () => false,
  });
  try {
    expect(router.resolve(path).name).toBe('documentation-topic');
    expect(router.resolve('/missing').name).toBe('not-found');
    const redirected = new Promise((resolve) => {
      const remove = router.afterEach((to) => {
        if (to.name === 'server-error') {
          remove();
          resolve(to);
        }
      });
    });
    await expect(router.push(url)).rejects.toBeInstanceOf(FetchError);
    await expect(redirected).resolves.toMatchObject({ fullPath: url });
    expect(history.location).toBe(url);
  } finally {
    window.removeEventListener('unload', saveScrollOnReload);
  }
});

describe('in-page links', () => {
  const documentationPath = '/documentation/swiftui/view';
  const overviewPath = '/tutorials/swiftui';
  const tutorialPath = `${overviewPath}/creating-and-combining-views`;
  const routerLinkStub = config.global.stubs['router-link'];

  beforeEach(() => {
    delete config.global.stubs['router-link'];
  });

  afterEach(() => {
    config.global.stubs['router-link'] = routerLinkStub;
  });

  it.each([
    {
      component: LinkableHeading,
      path: documentationPath,
      selector: 'a.header-anchor',
      options: { props: { anchor: 'overview' }, slots: { default: 'Overview' } },
    },
    {
      component: OnThisPageNav,
      path: documentationPath,
      selector: 'a.base-link',
      options: {
        provide: {
          store: {
            state: { onThisPageSections: [{ anchor: 'overview', title: 'Overview', level: 2 }] },
            setCurrentPageSection: vi.fn(),
          },
        },
      },
    },
    {
      component: SectionIntro,
      path: tutorialPath,
      selector: '.eyebrow a',
      options: {
        props: {
          sectionAnchor: 'overview',
          sectionNumber: 1,
          content: [],
          media: '',
          title: 'Overview',
        },
        stubs: { ContentNode: true },
      },
    },
    {
      component: TutorialsNavigationLink,
      path: overviewPath,
      selector: 'a.tutorials-navigation-link',
      options: { slots: { default: 'Overview' } },
    },
    {
      component: MobileDropdown,
      path: tutorialPath,
      selector: 'a.section',
      options: {
        props: {
          currentOption: 'Overview',
          options: [{ reference: 'chapter', projects: [{ reference: 'tutorial' }] }],
          sections: [{ title: 'Overview', path: '#overview' }],
        },
        provide: {
          store: {
            state: {
              references: {
                chapter: { url: overviewPath, title: 'Chapter' },
                tutorial: { url: tutorialPath, title: 'Tutorial' },
              },
            },
          },
        },
      },
    },
  ])('$component.name links to a section without marking it as the current page', async ({
    component, path, selector, options,
  }) => {
    const router = createTestRouter();
    await router.push(`${path}?context=foo`);
    const wrapper = mount(component, {
      ...options,
      global: {
        plugins: [router],
      },
    });
    try {
      const link = wrapper.get(selector);
      expect(link.attributes('href')).toBe(`${path}?context=foo#overview`);
      expect(link.classes()).toContain('router-link-exact-active');
      expect(link.attributes('aria-current')).toBeUndefined();
      if (component === MobileDropdown) {
        expect(wrapper.get('a.tutorial').attributes('aria-current')).toBe('page');
      }
    } finally {
      wrapper.unmount();
    }
  });
});

describe('routes', () => {
  let router;

  const localeHrefs = (slug) => {
    const context = {
      $router: router,
      $route: router.currentRoute.value,
      preferredLocale: slug,
    };
    return [
      LocaleSelector.methods.hrefForLocale.call(context, slug),
      SuggestLang.computed.preferredLocaleHref(context),
    ];
  };

  beforeEach(() => {
    router = createTestRouter();
  });

  it.each([
    ['/documentation', 'documentation-topic-locale', {}],
    ['/documentation/swiftui/view', 'documentation-topic-locale', {
      pathMatch: ['swiftui', 'view'],
    }],
    ['/ja-JP/documentation/swiftui', 'documentation-topic-locale', {
      locale: 'ja-JP', pathMatch: ['swiftui'],
    }],
    ['/tutorials/swiftui', 'tutorials-overview-locale', { id: 'swiftui' }],
    ['/tutorials/swiftui/creating-and-combining-views', 'topic-locale', {
      id: 'swiftui',
      pathMatch: ['creating-and-combining-views'],
    }],
    ['/not/a/page', 'not-found', { pathMatch: ['not', 'a', 'page'] }],
  ])('matches %s', (path, name, params) => {
    expect(router.resolve(path)).toMatchObject({ name, params });
  });

  it.each([
    ['/documentation', '/ja-JP/documentation'],
    ['/documentation/swiftui', '/ja-JP/documentation/swiftui'],
    ['/documentation/swiftui/view', '/ja-JP/documentation/swiftui/view'],
    [
      '/tutorials/swiftui/creating-and-combining-views',
      '/ja-JP/tutorials/swiftui/creating-and-combining-views',
    ],
  ])('links %s to its localized version without encoding slashes', async (path, expected) => {
    await router.push(path);
    expect(localeHrefs('ja-JP')).toEqual([expected, expected]);
  });

  it.each([
    ['/ja-JP/documentation', '/documentation'],
    ['/ja-JP/documentation/swiftui/view', '/documentation/swiftui/view'],
    [
      '/ja-JP/tutorials/swiftui/creating-and-combining-views',
      '/tutorials/swiftui/creating-and-combining-views',
    ],
  ])('links %s back to the default locale version', async (path, expected) => {
    await router.push(path);
    expect(localeHrefs(defaultLocale)).toEqual([expected, expected]);
  });

  it('switches between non-default locales', async () => {
    await router.push('/ja-JP/documentation/swiftui/view');
    expect(localeHrefs('zh-CN')).toEqual([
      '/zh-CN/documentation/swiftui/view',
      '/zh-CN/documentation/swiftui/view',
    ]);
  });

  it('keeps the query when linking to another locale', async () => {
    await router.push('/documentation/swiftui/view?language=objc');
    expect(localeHrefs('ja-JP')).toEqual([
      '/ja-JP/documentation/swiftui/view?language=objc',
      '/ja-JP/documentation/swiftui/view?language=objc',
    ]);
  });
});
