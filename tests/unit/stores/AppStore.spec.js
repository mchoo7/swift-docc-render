/**
 * This source file is part of the Swift.org open source project
 *
 * Copyright (c) 2023 Apple Inc. and the Swift project authors
 * Licensed under Apache License v2.0 with Runtime Library Exception
 *
 * See https://swift.org/LICENSE.txt for license information
 * See https://swift.org/CONTRIBUTORS.txt for Swift project authors
*/

import ColorScheme from 'docc-render/constants/ColorScheme';
import ImageLoadingStrategy from 'docc-render/constants/ImageLoadingStrategy';
import Settings from 'docc-render/utils/settings';

describe('AppStore', () => {
  let AppStore;

  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv('VUE_APP_TARGET', '');
    vi.stubGlobal('matchMedia', vi.fn(query => ({
      matches: query === '(prefers-color-scheme: light)',
    })));
    localStorage.clear();
    ({ default: AppStore } = await import('docc-render/stores/AppStore'));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('has a default state', () => {
    expect(AppStore.state).toEqual({
      imageLoadingStrategy: ImageLoadingStrategy.lazy,
      preferredColorScheme: ColorScheme.auto,
      supportsAutoColorScheme: true,
      systemColorScheme: ColorScheme.light,
      preferredLocale: null,
      availableLocales: [],
    });
  });

  it('defaults to light when automatic color schemes are unavailable', async () => {
    vi.stubGlobal('matchMedia', undefined);
    vi.resetModules();
    const { default: store } = await import('docc-render/stores/AppStore');

    expect(store.state.preferredColorScheme).toBe(ColorScheme.light);
    expect(store.state.supportsAutoColorScheme).toBe(false);
  });

  it('has correct state in IDE mode', () => {
    vi.stubEnv('VUE_APP_TARGET', 'ide');
    AppStore.reset();

    expect(AppStore.state).toEqual({
      imageLoadingStrategy: ImageLoadingStrategy.eager,
      preferredColorScheme: ColorScheme.auto,
      supportsAutoColorScheme: true,
      systemColorScheme: ColorScheme.light,
      preferredLocale: null,
      availableLocales: [],
    });
  });

  describe('setImageLoadingStrategy', () => {
    it('sets the `imageLoadingStrategy` state', () => {
      AppStore.setImageLoadingStrategy(ImageLoadingStrategy.eager);
      expect(AppStore.state.imageLoadingStrategy).toBe(ImageLoadingStrategy.eager);
    });
  });

  describe('setPreferredColorScheme', () => {
    it('sets the `preferredColorScheme` state', () => {
      AppStore.setPreferredColorScheme(ColorScheme.dark);
      expect(AppStore.state.preferredColorScheme).toBe(ColorScheme.dark);
      expect(Settings.preferredColorScheme).toBe(ColorScheme.dark);
    });
  });

  describe('setSystemColorScheme', () => {
    it('sets the `systemColorScheme` state', () => {
      AppStore.setSystemColorScheme(ColorScheme.dark);
      expect(AppStore.state.systemColorScheme).toBe(ColorScheme.dark);
    });
  });

  describe('syncPreferredColorScheme', () => {
    it('sets the `syncPreferredColorScheme` state', () => {
      Settings.preferredColorScheme = ColorScheme.dark;
      AppStore.syncPreferredColorScheme();
      expect(AppStore.state.preferredColorScheme).toBe(ColorScheme.dark);
    });
  });

  it('resets the state while keeping the stored color scheme', () => {
    AppStore.setImageLoadingStrategy(ImageLoadingStrategy.eager);
    AppStore.setPreferredColorScheme(ColorScheme.dark);
    AppStore.setSystemColorScheme(ColorScheme.dark);
    AppStore.syncPreferredColorScheme();
    AppStore.reset();

    expect(AppStore.state).toEqual({
      imageLoadingStrategy: ImageLoadingStrategy.lazy,
      preferredColorScheme: ColorScheme.dark,
      supportsAutoColorScheme: true,
      systemColorScheme: ColorScheme.light,
      preferredLocale: null,
      availableLocales: [],
    });
  });
});
