// SPDX-License-Identifier: MPL-2.0
import {prepareDensity,partitionDensity} from "./basin.js";
import {surfaceMeshes} from "./surface.js";
self.onmessage=e=>{try{
 const {source,options,integration}=e.data,s=prepareDensity(source,options);
 if(integration){const t=prepareDensity(integration,{...options,unit:options.integrationUnit});if(t.dimensions.some((n,i)=>n!==s.dimensions[i])||t.origin.some((x,i)=>Math.abs(x-s.origin[i])>1e-8)||t.grid.some((g,i)=>g.some((x,j)=>Math.abs(x-s.grid[i][j])>1e-8)))throw Error('Integration density must use the same physical grid');s.integration=t;}
 const result=partitionDensity(s,options,p=>self.postMessage({progress:p}));
 let mesh=[],surfaceError=null;
 try{mesh=surfaceMeshes(result);}catch(err){surfaceError=err.message;}
 const buffers=[result.labels.buffer];for(const m of mesh)buffers.push(m.positions.buffer,m.normals.buffer,m.scalars.buffer);
 self.postMessage({result,mesh,surfaceError},buffers);
}catch(err){self.postMessage({error:err.message||String(err)});}};
