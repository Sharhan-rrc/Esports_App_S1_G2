import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import app from "../src/app.js";
import { prisma } from "../src/db.js";
test("verified sessions isolate score ownership and keep public browsing available", async () => {
 const server = app.listen(0, "127.0.0.1"); await once(server,"listening");
 const address=server.address(); if(!address || typeof address==="string") throw Error();
 const base="http://127.0.0.1:"+address.port+"/api/v1";
 const call=(path:string,method="GET",body?:unknown,token=process.env.TEST_SESSION_TOKEN)=>fetch(base+path,{method,headers:{...(token?{Authorization:"Bearer "+token}:{}),...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined});
 const name="Auth"+Date.now(); let scoreId:number|undefined; let gameId:number|undefined;
 try {
  assert.equal((await call("/scores","GET",undefined,"")).status,200);
  for(const token of ["","invalid",process.env.TEST_EXPIRED_TOKEN,process.env.TEST_WRONG_ORIGIN_TOKEN]) {
   assert.equal((await call("/scores/mine","GET",undefined,token)).status,401);
   assert.equal((await call("/scores","POST",{game:name,name,score:999},token)).status,401);
  }
  assert.equal((await call("/personal-stats","GET",undefined,"")).status,401);
  assert.equal((await call("/streams","POST",{},process.env.TEST_OTHER_TOKEN)).status,403);
  const game=await prisma.game.create({data:{name,genre:"Test",topPlayer:name}});gameId=game.id;
  const input={game:name,name,score:999};
  assert.equal((await call("/scores","POST",{...input,ownerId:1})).status,400);
  const result=await call("/scores","POST",input);assert.equal(result.status,201);scoreId=(await result.json()).id;
  assert.ok((await(await call("/scores/mine")).json()).some((row:{id:number})=>row.id===scoreId));
  assert.deepEqual(await(await call("/scores/mine","GET",undefined,process.env.TEST_OTHER_TOKEN)).json(),[]);
  assert.equal((await call("/scores/"+scoreId,"PUT",{...input,score:888},process.env.TEST_OTHER_TOKEN)).status,404);
  assert.equal((await call("/scores/"+scoreId,"DELETE",undefined,process.env.TEST_OTHER_TOKEN)).status,404);
  assert.equal((await prisma.score.findUniqueOrThrow({where:{id:scoreId}})).score,999);
  const demo = await prisma.score.findFirstOrThrow({where:{ownerId:null}});
  assert.equal((await call("/scores/"+demo.id,"DELETE")).status,404);
  assert.equal((await call("/scores/"+scoreId,"DELETE")).status,204);scoreId=undefined;
 } finally {
  if(scoreId)await prisma.score.deleteMany({where:{id:scoreId}});
  if(gameId)await prisma.game.delete({where:{id:gameId}});
  await prisma.player.deleteMany({where:{nameKey:name.toLowerCase(),scores:{none:{}}}});
  await new Promise<void>(resolve=>server.close(()=>resolve()));await prisma.$disconnect();
 }
});
