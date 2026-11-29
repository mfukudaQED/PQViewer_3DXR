// Register existing Main controls without starting analysis or creating state.
import {definePlugin} from "../../src/sdk/index.js";
export const plugin=definePlugin({activate(ctx){
  const binding=globalThis.pqcaMainPluginBindings?.["interface"];
  if(!binding)return;
  for(const schema of binding.parameters())ctx.parameters.register("pqviewer.interface."+schema.key,schema);
}});
export const activate=plugin.activate;
