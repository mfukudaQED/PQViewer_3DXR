// Parent lifecycle boundary for the existing Main-owned Field services.
// The legacy reader, renderer and source owner remain the production path.
import {definePlugin} from "../../src/sdk/index.js";
export const plugin=definePlugin({
  activate(){ /* The existing shared Field service is already initialized by Main. */ }
});
export const activate=plugin.activate;
