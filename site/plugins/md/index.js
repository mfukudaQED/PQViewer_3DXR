// Bind the existing Main-owned OpenMX MD implementation; no duplicate state.
import {definePlugin} from "../../src/sdk/index.js";
export const plugin=definePlugin({
  activate(ctx){
    const binding=globalThis.pqcaMainPluginBindings?.["md"];
    if(!binding)return;
    for(const schema of binding.parameters())ctx.parameters.register("pqviewer.md."+schema.key,schema);
    ctx.resources.own(binding.mountDraw());
  }
});
export const activate=plugin.activate;
