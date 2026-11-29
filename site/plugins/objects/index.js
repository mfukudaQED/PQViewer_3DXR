// Bind the existing Main-owned Objects implementation; no duplicate state.
import {definePlugin} from "../../src/sdk/index.js";
export const plugin=definePlugin({
  activate(ctx){
    const binding=globalThis.pqcaMainPluginBindings?.["objects"];
    if(!binding)return;
    for(const schema of binding.parameters())ctx.parameters.register("pqviewer.objects."+schema.key,schema);
  }
});
export const activate=plugin.activate;
