import {trialMethods,trialLabels,trialStatus} from './nai-trial.js';

// Keep the small index separate from original files. Looking at history must
// not load every old image into memory, especially on phones.
export function trialIndex(report){
    const count=report.rows.filter(r=>r.status==='received').length;
    return {id:report.id,date:report.date,label:report.sources.length>1?'三个场景':report.sources[0].label,
        method:report.method,count,total:report.rows.length};
}
export function recoverTrial(report){
    if(!report)return;
    for(const row of report.rows)if(row.status==='sending')row.status='unknown';
    return report;
}
export function trialStore(host){
    let opened;
    function db(){
        if(opened)return opened;
        opened=new Promise((resolve,reject)=>{
            const req=host.indexedDB.open('avs-nai-trials',1);
            req.onupgradeneeded=()=>{
                req.result.createObjectStore('rows',{keyPath:'id'});
                req.result.createObjectStore('index',{keyPath:'id'});
            };
            req.onerror=()=>reject(req.error);
            req.onblocked=()=>reject(Error('实测记录被另一页面占用。'));
            req.onsuccess=()=>{
                const conn=req.result;
                conn.onversionchange=()=>{conn.close();opened=undefined;};
                resolve(conn);
            };
        }).catch(err=>{opened=undefined;throw err;});
        return opened;
    }
    async function execute(name,write,work){
        const conn=await db();
        return new Promise((resolve,reject)=>{
            const tx=conn.transaction(write?['index','rows']:name,write?'readwrite':'readonly');
            let query;
            tx.oncomplete=()=>resolve(query?.result);
            tx.onerror=tx.onabort=()=>reject(tx.error??Error('无法保存实测。'));
            try{query=work(tx.objectStore(name),write?tx.objectStore('index'):null);}
            catch(err){tx.abort();reject(err);}
        });
    }
    return {
        async list(){return (await execute('index',false,s=>s.getAll())).sort((a,b)=>b.date-a.date);},
        async read(id){return recoverTrial(await execute('rows',false,s=>s.get(id)));},
        put:report=>execute('rows',true,(s,i)=>{s.put(report);i.put(trialIndex(report));}),
        remove:id=>execute('rows',true,(s,i)=>{s.delete(id);i.delete(id);}),
        close(){opened?.then(d=>d.close()).catch(()=>{});opened=undefined;}
    };
}

const codes=Uint32Array.from({length:256},(_,n)=>{
    for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);
    return n>>>0;
});
async function checksum(blob){
    let crc=0xffffffff;
    for(let i=0;i<blob.size;i+=1048576){
        const buf=new Uint8Array(await blob.slice(i,i+1048576).arrayBuffer());
        for(let j=0;j<buf.length;j++)crc=codes[(crc^buf[j])&255]^(crc>>>8);
    }
    return (crc^0xffffffff)>>>0;
}
const bytes=(...values)=>{
    const data=new Uint8Array(values.reduce((a,v)=>a+(Array.isArray(v)?4:2),0));
    const view=new DataView(data.buffer);
    let i=0;
    for(const v of values){
        if(Array.isArray(v)){view.setUint32(i,v[0],true);i+=4;}
        else{view.setUint16(i,v,true);i+=2;}
    }
    return data;
};
// Single-volume ZIP, UTF-8 names, STORE method. Reuse original image Blobs
// directly. CRC is computed in chunks. No network or downloaded dependencies.
async function pack(files){
    const blocks=[],index=[];
    let offset=0,central=0;
    for(const [filename,file,crc] of files){
        const name=new TextEncoder().encode(filename);
        if(!/^[a-zA-Z0-9_.-]+$/.test(filename)||file.size+offset>0x7fffffff)throw Error('导出内容超出实测文件范围。');
        const code=crc??await checksum(file);
        const info=[20,2048,0,0,33,[code],[file.size],[file.size],name.length,0];
        const header=bytes([0x04034b50],...info);
        const entry=bytes([0x02014b50],20,...info,0,0,0,[0],[offset]);
        blocks.push(header,name,file);index.push(entry,name);
        central+=entry.length+name.length;
        offset+=header.length+name.length+file.size;
    }
    const n=files.length;
    return new Blob([...blocks,...index,bytes([0x06054b50],0,0,n,n,[central],[offset],0)],{type:'application/zip'});
}
const extension={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','image/avif':'avif','image/gif':'gif'};
export async function trialZip(report){
    const {format,version,date,method,template,model,transport,payload,planner,extraParameters,sources,review,opinion}=report;
    const data={format,version,date:new Date(date).toISOString(),method,template,model,transport,payload,planner,extraParameters,
        sources,review,opinion,rows:[],assessment:'Images need human review. Request fields describe the client, not confirmed provider settings.'};
    const files=[],summary=['AVS · NovelAI 出图实测  '+version,data.date,model+' · '+trialMethods[method],
        '本组只记录客户端提交的条件。模型实际采用的参数与图片效果需另行核对。',
        'A 为旧词序，B 为分配去重后。实时编写单独标记为 L。固定组不调用提示词模型。',
        '请仅在确认图片及画师串可分享后转发。报告未附连接地址、鉴权头或聊天记录。',
        ...(extraParameters?['启用了自定义高级参数。报告仅列常用字段。']:[]),'我对图片的评价：'+(opinion||'未填')];
    for(const src of sources){
        summary.push('','【'+src.label+'】',src.story,src.focus,...src.checks.map(c=>'· '+c),'选择：'+(review[src.id]||'尚未评价'));
        for(const row of report.rows.filter(r=>r.id===src.id)){
            const {id,side,seed,names,status,lengths,actual,http,submitted,proposal,identical}=row;
            const details={id,side,seed,names,status,lengths,actual,http,submitted,identical};
            if(!submitted)details.preparedOnly=proposal;
            if(row.blob){
                const name=id+'-'+side+'.'+(extension[row.blob.type]||'bin');
                const crc=await checksum(row.blob);
                details.image={name,bytes:row.blob.size,crc32:crc.toString(16).padStart(8,'0')};
                files.push([name,row.blob,crc]);
            }
            data.rows.push(details);
            summary.push('',trialLabels[side]+' · '+trialStatus[status]+(http?' HTTP '+http:'')+' '+(details.image?.name||''));
            if(identical)summary.push('本组两份返回文件逐字节相同。请核对中转缓存及参数映射。');
            if(!submitted){summary.push('缺少客户端提交记录。');continue;}
            const p=submitted.parameters;
            summary.push(p.width+'×'+p.height+' · '+p.steps+' 步 · '+p.sampler+' · CFG '+p.scale+' · 种子 '+seed,
                '全局正向　'+submitted.positive,'全局负向　'+submitted.negative);
            submitted.people.forEach((person,i)=>summary.push((names[i]||'人物 '+(i+1))+'　'+person.positive,'负向　'+person.negative));
        }
    }
    const file=s=>new Blob([s],{type:'text/plain;charset=utf-8'});
    files.unshift(['summary.txt',file('\ufeff'+summary.join('\r\n'))],['report.json',file(JSON.stringify(data,null,2)+'\n')]);
    return pack(files);
}
