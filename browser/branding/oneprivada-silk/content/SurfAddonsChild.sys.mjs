/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const LABEL = /^\s*(Add to Firefox|Download Firefox and get the extension)\s*$/;

/**
 * Names Surf on the add-on site's install button.
 */
export class SurfAddonsChild extends JSWindowActorChild {
  handleEvent() {
    const win = this.contentWindow;
    const { document } = win;
    const rename = root => {
      const walker = document.createTreeWalker(root, win.NodeFilter.SHOW_TEXT);
      for (let node = walker.currentNode; node; node = walker.nextNode()) {
        if (LABEL.test(node.nodeValue)) {
          node.nodeValue = "Add to Surf";
        }
      }
    };
    rename(document.body);
    new win.MutationObserver(records => {
      for (const record of records) {
        if (record.type == "characterData") {
          rename(record.target);
        } else {
          record.addedNodes.forEach(rename);
        }
      }
    }).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }
}
