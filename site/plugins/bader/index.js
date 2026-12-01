// SPDX-License-Identifier: MPL-2.0
import {definePlugin} from "../../src/sdk/index.js";
export const plugin=definePlugin({
 activate(ctx){
  const binding=globalThis.pqcaBader;
  if(!binding)return;
  for(const schema of binding.parameters())ctx.parameters.register("pqviewer.bader."+schema.key,schema);
  ctx.resources.own(()=>binding.dispose());
 }
});
export const activate=plugin.activate;
