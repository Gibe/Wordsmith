import { UmbTiptapToolbarElementApiBase as e } from "@umbraco-cms/backoffice/tiptap";
import { r } from "./grammar-checker.tiptap-runner-CaBK_ky3.js";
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
//# sourceMappingURL=grammar-checker.tiptap-toolbar-api-tTJYZmli.js.map
