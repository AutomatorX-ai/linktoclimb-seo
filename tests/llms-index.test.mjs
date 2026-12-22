import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { collectAll, report, snapshot } from "../skills/linktoclimb-seo/scripts/site-audit.mjs";
import { MAX_INDEX_BYTES } from "../skills/linktoclimb-seo/scripts/llms-index.mjs";

const site = "https://sample.example";
const index = site + "/llms.txt";
const page = (path, status = 200, html = "<main>Useful text</main>", rest = {}) => ({url: site + path, status, html, ...rest});
const doc = (status, text = "") => ({url: index, status, text});
const collect = async (inputs) => collectAll(inputs, () => { throw Error("offline network call"); }, { aiSearch: true });
const file = text => "# The site\n\n## Public pages\n" + text;
const link = path => "- [Read](" + path + ")";

test("opt-in sample: relative and absolute URLs, redirect, indexability, source shell, outage and broken target", async () => {
  const targets = ["docs",site+"/docs#top","/old","/gone","/shell","/down","/other","/unlisted"];
  const d = await collect([doc(200,file(targets.map(link).join("\n"))),page("/docs"),page("/old",301,""),page("/gone",410,""),page("/shell",200,"<head><title>Great</title></head><body><script>mount()</script>Loading…</body>",{headers:{"x-robots-tag":"noindex"}}),page("/down",503,""),page("/other",200,'<link rel="canonical" href="/docs"><main></main>')]);
  const x=d.llms_index;
  assert.equal(x.state,"present"); assert.equal(x.outside_sample,1);
  assert.deepEqual(x.sample_not_listed,[]);
  assert.deepEqual(x.links.map(l=>l.evidence),[["text present in source"],["redirected"],["broken"],["loading-only text in source","noindex observed"],["unverified"],["no body text in source","check canonical"]]);
  const md=report({...snapshot(d.pages,d.robots),llms_index:x});
  assert.match(md,/optional llms.txt/); assert.match(md,/loading-only/); assert.match(md,/external/);
});

test("absent optional file is distinct from outage, not captured, malformed HTML, missing Markdown title and oversize",async()=>{
  for(const status of [404,410]) assert.equal((await collect([page("/"),doc(status)])).llms_index.state,"absent");
  for(const status of [401,403,429,500,503]) assert.equal((await collect([page("/"),doc(status)])).llms_index.state,"unverified");
  for(const d of [doc(302),doc(null),doc(200,"a".repeat(MAX_INDEX_BYTES+1)),{...doc(200,"# Wrong host"),final:"https://other.example/llms.txt"}]) assert.equal((await collect([page("/"),d])).llms_index.state,"unverified");
  assert.equal((await collect([page("/")])).llms_index.state,"unverified");
  for(const d of [doc(200,"<!DOCTYPE html><title>Not found</title>"),{...doc(200,"# Looks good"),headers:{"content-type":"text/html"}},doc(200,"Not markdown")]) assert.equal((await collect([page("/"),d])).llms_index.state,"review");
});

test("only explicit requests; sensitive, external and code-fenced index links are not followed or echoed",async()=>{
  const urls=[site+"/docs","https://else.example/not-shared","https://x:y@sample.example/private","https://127.0.0.1/no","file:///etc/passwd",site+"/secret?token=redacted",site+"/unlisted"];
  const calls=[];
  const result=await collectAll([site+"/docs"],async(url,opts)=>{
    calls.push(url); assert.equal(opts.followRedirects,false);
    if(url===index){assert.equal(opts.maxBytes,MAX_INDEX_BYTES);return doc(200,file(urls.map(link).join("\n")+"\n~~~\n- [Ignore](/hidden)\n~~~"))}
    return url.endsWith("/robots.txt")?{url,status:404,html:""}:page("/docs");
  },{aiSearch:true});
  assert.deepEqual(calls,[site+"/docs",site+"/robots.txt",index]);
  assert.equal(result.llms_index.external,1); assert.equal(result.llms_index.excluded,4); assert.equal(result.llms_index.outside_sample,1);
  assert.doesNotMatch(JSON.stringify(result.llms_index),/redacted|127\.0\.0\.1|hidden|passwd|not-shared|unlisted/);
});

test("timeouts and unavailable robots are unverified; disallowed index is not requested; normal audits unchanged",async()=>{
  for (const [status,text,allowed] of [[200,"User-agent: *\nDisallow: /llms.txt",false],[503,"",false],[404,"",true],[200,"User-agent: *\nDisallow: /cart",true]]) {
    const calls=[];
    const r=await collectAll([site+"/"],async url=>{calls.push(url);if(url===index)throw Error("timed out");return url.endsWith("/robots.txt")?{url,status,html:text}:page("/")},{aiSearch:true});
    assert.equal(r.llms_index.state,"unverified");assert.equal(calls.includes(index),allowed);
  }
  const calls=[]; const normal=await collectAll([site+"/"],async url=>{calls.push(url);return {url,status:200,html:"x"}});
  assert.ok(!("llms_index" in normal));assert.ok(!calls.includes(index));
});

test("link limit, one origin, and real offline CLI (missing is informational, outage unverified)",async()=>{
  const r=await collect([page("/"),doc(200,file(Array.from({length:150},(_,i)=>link("/x/"+i)).join("\n")))]);
  assert.equal(r.llms_index.outside_sample,100);assert.equal(r.llms_index.truncated,true);
  await assert.rejects(collect([page("/"),{...page("/"),url:"https://other.example/"}]),/one site origin/);
  const dir=await mkdtemp(join(tmpdir(),"ltc-llms-"));
  try{
    const path=join(dir,"capture.json");
    for(const [status,code,state] of [[404,0,"absent"],[503,2,"unverified"],[200,0,"present"]]){
      await writeFile(path,JSON.stringify([page("/docs"),doc(status,file(link("/docs")))]));
      const run=spawnSync(process.execPath,[fileURLToPath(new URL("../skills/linktoclimb-seo/scripts/site-audit.mjs",import.meta.url)),"--llms","--offline",path,"--json"],{encoding:"utf8"});
      assert.equal(run.status,code,run.stderr);const result=JSON.parse(run.stdout);
      assert.equal(result.llms_index.state,state);assert.ok(!result.findings.some(f=>/llms/i.test(f.check)));
    }
  } finally {await rm(dir,{force:true,recursive:true})}
});

test("approved priority pages omitted from supported index links are information, not a defect", async () => {
  const d=await collect([page("/policy"),page("/other"),doc(200,file(link("/policy")))]);
  assert.deepEqual(d.llms_index.sample_not_listed,[site+"/other"]);
  const snap=snapshot(d.pages,d.robots);
  assert.ok(!snap.findings.some(f=>/llms/i.test(f.check)));
  assert.match(report({...snap,llms_index:d.llms_index}),/informational.*other/);
  const incomplete=await collect([page("/other"),doc(503)]);
  assert.equal(incomplete.llms_index.sample_not_listed,null);
});

test("explicit Markdown alternatives are checked for readable text and headers without HTML-only findings", async () => {
  const md = {url:site+"/guide.md",status:200,text:"# Guide",headers:{"content-type":"text/plain","x-robots-tag":"noindex"}};
  const d=await collect([md,doc(200,file(link("/guide.md")))]);
  assert.deepEqual(d.llms_index.links[0].evidence,["Markdown text present","noindex observed"]);
  assert.deepEqual(snapshot(d.pages,d.robots).findings,[]);
});
