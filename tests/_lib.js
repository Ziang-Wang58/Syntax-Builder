const fs=require("fs"), path=require("path"), glob=require("fs");
const FILE=process.argv[2];
const S=require(__dirname+"/srcprep.js").loadSource(FILE);
const rg=fs.readFileSync(__dirname+"/regress.js","utf8");
const NAMES=eval("("+rg.match(/NAMES = (\[[\s\S]*?\n\];)/)[1].replace(/;$/,"")+")");
function grab(n){const i=S.indexOf("  function "+n+"(");if(i<0)return "";const j=S.indexOf("\n  }",i);return S.slice(i,j+4);}
const src=NAMES.map(grab).join("\n");
const LEX=require(__dirname+"/srcprep.js").lexiconDefaults(S);
const dir="/home/claude/lib";
const out={};
fs.readdirSync(dir).filter(f=>f.endsWith(".json")).sort().forEach(function(f){
  let d; try{ d=JSON.parse(fs.readFileSync(path.join(dir,f),"utf8")); }catch(e){ out[f]="PARSE"; return; }
  const nodes=d.data && d.data.nodes; if(!nodes){ out[f]="NONODES"; return; }
  try{
    const api=new Function("nodes","specialLexicon","LEXICAL_CATEGORIES","bindingDomainMode",
      "bindingCheckEnabled","proTheoremCheckEnabled","improperCheckEnabled","dfcCheckEnabled",
      "opCheckEnabled","subjacencyCheckEnabled","crossoverCheckEnabled","reconstructionEnabled",
      src+"\nreturn {b:checkBindingConditions,e:checkECP,h:checkHMC,s:checkSubjacency,c:checkCED,o:checkOtherIslands};")
      (nodes,LEX,["V","N","A","Adj","P","Adv"],"gc",true,true,true,true,true,true,false,true);
    const all=[].concat(api.b(),api.e(),api.h(),api.s(),api.c(),api.o());
    out[f]=all.map(v=>v.condition+"@"+v.nodeId).sort().join("|");
  }catch(e){ out[f]="ERR:"+e.message.slice(0,40); }
});
console.log(JSON.stringify(out));
