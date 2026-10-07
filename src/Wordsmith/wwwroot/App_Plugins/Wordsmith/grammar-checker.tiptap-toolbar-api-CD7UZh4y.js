import { UmbTiptapToolbarElementApiBase as e } from "@umbraco-cms/backoffice/tiptap";
import { r } from "./grammar-checker.tiptap-runner-C5NotHtZ.js";
class m extends e {
  async execute(a) {
    await r(a);
  }
  isActive() {
    return !1;
  }
  isDisabled(a) {
    return !a || !a.isEditable;
  }
}
export {
  m as default
};
//# sourceMappingURL=grammar-checker.tiptap-toolbar-api-CD7UZh4y.js.map
