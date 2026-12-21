// Extend the existing 18-asset composition. No new page, permission or endpoint.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {patchP010} from './p0-10-ui.mjs';
import {patchP010Visual} from './p0-10-visual.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const workspace=path.resolve(here,'../../..');
const pins=JSON.parse(fs.readFileSync(path.join(here,'SOURCE-PINS.json'),'utf8'));
let receiptSource;
for(const item of pins.sources){
 const root=path.join(workspace,item.root),file=path.join(root,item.path);
 if(!file.startsWith(root+path.sep)||fs.realpathSync(file)!==file||!fs.lstatSync(file).isFile())throw Error('EXPERIENCE_SOURCE_PATH_CHANGED');
 const bytes=fs.readFileSync(file),blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
 if(blob!==item.gitBlob||createHash('sha256').update(bytes).digest('hex')!==item.sha256)throw Error('EXPERIENCE_SOURCE_CHANGED');
 if(item.root==='backend')receiptSource=bytes.toString('utf8');
}
if(!receiptSource||receiptSource.split('export function parseManagerPropertyReceipt(').length!==2)throw Error('RECEIPT_EXPORT_CHANGED');
const {build:previous}=await import('../pilot-integration-20261112-v1/materialize.mjs');

function replace(source,before,after){
 if(source.split(before).length!==2)throw Error('EXPERIENCE_PATCH_ANCHOR_CHANGED');
 return source.replace(before,after);
}

export function build({baseline=false,p010=true}={}){
 const result=previous();if(baseline)return result;
 let source=result.generated['manager/manager-auth.js'];
 // Reuse the exact backend receipt parser, in a private browser lexical scope.
 // Receipt shape is a presentation guard, never live permission/authority.
 const parser=receiptSource.replace('export function parseManagerPropertyReceipt(','function parseManagerPropertyReceipt(');
 source=replace(source,'  let panelContext = null;',`  let panelContext = null;
  const parsePropertyRowsForView = (() => {
${parser}
    return parseManagerPropertyReceipt;
  })();`);
 const before=`    requirePanelContext(body);
    if (generation === authGeneration && readToken() === accessToken && !document.body.classList.contains('manager-auth-pending')) renderProperties(body.properties);
    return body.properties;`;
 const after=`    requirePanelContext(body);
    const properties = parsePropertyRowsForView(body.properties, {memberRole:panelContext.role});
    if (!properties) {
      // Never render a partially valid list or truthy permission strings.
      // Closing the view clears all cached rows/labels/token, not server Auth.
      showLogin('No pudimos comprobar los datos de la propiedad. El panel sigue cerrado hasta verificar el acceso.');
      throw new Error('MANAGER_PROPERTIES_RECEIPT_INVALID');
    }
    if (generation === authGeneration && readToken() === accessToken && !document.body.classList.contains('manager-auth-pending')) renderProperties(properties);
    return properties;`;
 source=replace(source,before,after);
 result.generated['manager/manager-auth.js']=source;
 if(p010){patchP010(result.generated);patchP010Visual(result.generated);}
 return result;
}

// Local review of the same graph. Never overwrites a checkout or prior output.
export function materialize(output){
 const outputDir=path.resolve(output),web=path.resolve(here,'../..'),backend=path.join(workspace,'backend');
 if(fs.existsSync(outputDir)||[web,backend].some(root=>outputDir===root||outputDir.startsWith(root+path.sep)))throw Error('FRESH_REVIEW_OUTSIDE_CHECKOUTS_REQUIRED');
 for(let current=outputDir;current!==path.dirname(current);current=path.dirname(current))if(fs.existsSync(current)&&fs.lstatSync(current).isSymbolicLink())throw Error('REVIEW_SYMLINK_REJECTED');
 const graph=build().generated,files=[];
 for(const [name,source]of Object.entries(graph)){
  if(!/^manager\/[a-z0-9/.-]+$/.test(name)||name.includes('..'))throw Error('REVIEW_ASSET_PATH_INVALID');
  // Same file:// remapping as the retained compositor; no routes or server.
  const content=name.endsWith('.html')?source.replace(/(href|src)="(\/manager\/[^"\s]*)"/g,(_,attribute,url)=>{
   let [target,fragment]=url.slice(1).split('#');if(target.endsWith('/'))target+='index.html';
   if(!Object.hasOwn(graph,target))throw Error('REVIEW_TARGET_MISSING');
   const relative=path.posix.relative(path.posix.dirname(name),target)||path.posix.basename(target);
   return attribute+'="'+relative+(fragment?'#'+fragment:'')+'"';
  }):source;
  files.push({name,content});
 }
 fs.mkdirSync(outputDir,{recursive:true});
 for(const {name,content}of files){const file=path.join(outputDir,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,content);}
 const manifest={classification:'SAME_18_ASSET_REVIEW_WITH_PROPERTY_RECEIPT_GUARD',files:files.map(x=>({path:x.name,sha256:createHash('sha256').update(x.content).digest('hex')})),formsInert:true,servicesStarted:0,actualAuthVerified:false,browserExecuted:false,sqlExecuted:false,betaDecision:'NO-GO'};
 fs.writeFileSync(path.join(outputDir,'OUTPUT-MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');
 return manifest;
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3)throw Error('USAGE: node compose.mjs NEW_OUTPUT_OUTSIDE_CHECKOUTS');
 const result=materialize(process.argv[2]);console.log(JSON.stringify({assets:result.files.length,servicesStarted:0,betaDecision:'NO-GO'}));
}
