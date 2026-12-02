/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "dfe6f053c51489386f3d63b328422d2d"
  }, {
    "url": "pwa-512x512.png",
    "revision": "1df7cdb2d8f8b72cebae1b9a649a1482"
  }, {
    "url": "pwa-192x192.png",
    "revision": "52a2b822a53974ab9c4fa7160d522bc0"
  }, {
    "url": "index.html",
    "revision": "0210b36d4e41618a77d439a97ae6f635"
  }, {
    "url": "icon.svg",
    "revision": "2b3f16584a8f5bd145f6197df8a0379e"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f4468a6a6cbe7bdf50291407841553ff"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-hEQi0VE6.css",
    "revision": null
  }, {
    "url": "assets/index-bio-nLPE.js",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261202-193218_c4bfa415.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261202-192718_7582f4ca.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261202-192321_598892ee.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261202-192051_a81dbf54.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261202-175805_a0992f46.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261202-171928_a55561c8.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261202-151743_337bb66b.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_20261202-151733_9e2e907d.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "f4468a6a6cbe7bdf50291407841553ff"
  }, {
    "url": "icon.svg",
    "revision": "2b3f16584a8f5bd145f6197df8a0379e"
  }, {
    "url": "pwa-192x192.png",
    "revision": "52a2b822a53974ab9c4fa7160d522bc0"
  }, {
    "url": "pwa-512x512.png",
    "revision": "1df7cdb2d8f8b72cebae1b9a649a1482"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "dfe6f053c51489386f3d63b328422d2d"
  }, {
    "url": "manifest.webmanifest",
    "revision": "bf3f0fc6288ce1b91218d08663834a9b"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-stylesheets",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-webfonts",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 20,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
