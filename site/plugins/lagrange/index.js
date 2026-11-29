// Bind the existing Main-owned Lagrange implementation; no duplicate state.
import {definePlugin} from "../../src/sdk/index.js";
export const plugin=definePlugin({
  activate(ctx){
    const binding=globalThis.pqcaMainPluginBindings?.["lagrange"];
    if(!binding)return;
    for(const schema of binding.parameters())ctx.parameters.register("pqviewer.lagrange."+schema.key,schema);
  }
});
export const activate=plugin.activate;
