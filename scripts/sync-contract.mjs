// Run against a sibling checkout or supply the platform directory as argument.
import {readFile,writeFile} from "node:fs/promises";
import {resolve} from "node:path";
import {fileURLToPath} from "node:url";
const root=fileURLToPath(new URL("..",import.meta.url));
const platform=resolve(process.argv.slice(2).find((arg)=>!arg.startsWith("--"))??resolve(root,"../LinkToClimb Platform"));
const rows=[];
for(const file of ["app","website-tools","exchange-tools","growth-tools","commerce-tools","credit-funding-tools"]){
 const src=await readFile(resolve(platform,"apps/mcp/src",file+".ts"),"utf8");
 for(const block of src.split("server.registerTool(").slice(1)){
  const name=block.match(/^\s*"([\w]+)"/)?.[1];
  const title=block.match(/title:\s*"([^"]+)"/)?.[1];
  const scope=block.match(/run\(\s*"(marketplace:\w+)"/)?.[1]??
   (["get_account","get_marketplace_rules","list_niches"].includes(name)?"account:read":null);
  if(!name||!title||!scope)throw Error("Check registration in "+file+" "+name);
  rows.push("| `"+name+"` | "+scope+" | "+title+" |");
 }
}
const path=resolve(root,"docs/mcp-tools.md");
const before=await readFile(path,"utf8");
const after=before.slice(0,before.indexOf("## Tools"))+"## Tools\n\n| Tool | Scope | Purpose |\n|---|---|---|\n"+rows.join("\n")+"\n\n"+before.slice(before.indexOf("## Compatibility"));
if(process.argv.includes("--write"))await writeFile(path,after);
else if(before!==after)throw Error("MCP inventory changed. Regenerate with --write.");
console.log(rows.length+" tool registrations checked");
