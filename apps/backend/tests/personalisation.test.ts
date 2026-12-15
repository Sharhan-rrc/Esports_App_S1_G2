import {test} from "node:test";
import assert from "node:assert/strict";
import {once} from "node:events";
import app from "../src/app.js";
import {prisma} from "../src/db.js";
test("Dashboard favourites and Profile stats are private to the verified account",async()=>{
 const server=app.listen(0,"127.0.0.1");await once(server,"listening");const addr=server.address();if(!addr||typeof addr==="string")throw Error();
 const base="http://127.0.0.1:"+addr.port+"/api/v1";
 const token=process.env.TEST_SESSION_TOKEN;const other=process.env.TEST_OTHER_TOKEN;
 const call=(path:string,method="GET",body?:unknown,session=token)=>fetch(base+path,{method,headers:{Authorization:"Bearer "+session,...(body?{"Content-Type":"application/json"}:{})},body:body?JSON.stringify(body):undefined});
 const game=await prisma.game.create({data:{name:"Personal"+Date.now(),genre:"Test",topPlayer:"Test"}});
 let favouriteId:number|undefined;let statId:number|undefined;
 try{
  const favourite=await call("/favourites","POST",{gameId:game.id});assert.equal(favourite.status,201);favouriteId=(await favourite.json()).id;
  assert.equal((await call("/favourites","POST",{gameId:game.id})).status,409);
  assert.equal((await call("/favourites","POST",{gameId:2147483647})).status,400);
  assert.equal((await call("/favourites","POST",{gameId:game.id,userId:1})).status,400);
  assert.ok((await(await call("/favourites")).json()).some((row:{id:number})=>row.id===favouriteId));
  assert.deepEqual(await(await call("/favourites","GET",undefined,other)).json(),[]);
  assert.equal((await call("/favourites/"+favouriteId,"DELETE",undefined,other)).status,404);
  const stats={name:game.name,hoursPlayed:5,highestScore:1000,rank:"Gold"};
  const stat=await call("/personal-stats","POST",stats);assert.equal(stat.status,201);statId=(await stat.json()).id;
  assert.ok((await(await call("/personal-stats")).json()).some((row:{id:number})=>row.id===statId));
  assert.deepEqual(await(await call("/personal-stats","GET",undefined,other)).json(),[]);
  assert.equal((await call("/personal-stats/"+statId,"PUT",stats,other)).status,404);
  assert.equal((await call("/personal-stats/"+statId,"DELETE",undefined,other)).status,404);
  const stored=await prisma.personalStat.findUniqueOrThrow({where:{id:statId}});assert.ok(stored.userId);
  assert.equal((await call("/personal-stats/"+statId,"DELETE")).status,204);statId=undefined;
  assert.equal((await call("/favourites/"+favouriteId,"DELETE")).status,204);favouriteId=undefined;
 }finally{
  if(statId)await prisma.personalStat.deleteMany({where:{id:statId}});
  if(favouriteId)await prisma.userGame.deleteMany({where:{id:favouriteId}});
  await prisma.game.delete({where:{id:game.id}});await new Promise<void>(resolve=>server.close(()=>resolve()));await prisma.$disconnect();
 }
});
