import {styleTestSummary} from './reference-style-test.js';

/** Separate diagnostic records; never edits story images, characters or styles. */
export function createStyleTestStore(host) {
    let database;
    function open() {
        if(database)return database;
        database=new Promise((resolve,reject)=>{
            if(!host.indexedDB)return reject(Error('浏览器未提供测试结果存储，请及时导出报告。'));
            const request=host.indexedDB.open('avs-reference-style-tests',1);
            request.onupgradeneeded=()=>{
                const store=request.result.createObjectStore('reports',{keyPath:'id'});
                store.createIndex('byDate','date');
            };
            request.onerror=()=>reject(request.error || Error('无法打开测试结果存储。'));
            request.onblocked=()=>reject(Error('测试结果存储被其他页面占用。'));
            request.onsuccess=()=>{
                const db=request.result;
                db.onversionchange=()=>{db.close();database=undefined;};
                resolve(db);
            };
        }).catch(error=>{database=undefined;throw error;});
        return database;
    }
    async function operation(mode,work) {
        const db=await open();
        return new Promise((resolve,reject)=>{
            const transaction=db.transaction('reports',mode);let result;
            transaction.oncomplete=()=>resolve(result);
            transaction.onerror=transaction.onabort=()=>reject(transaction.error || Error('测试结果保存失败，请导出当前报告。'));
            try {work(transaction.objectStore('reports'),value=>{result=value;});}
            catch(error){transaction.abort();reject(error);}
        });
    }
    return {
        put:report=>operation('readwrite',store=>store.put(report)),
        get:id=>operation('readonly',(store,result)=>{const r=store.get(id);r.onsuccess=()=>result(r.result);}),
        remove:id=>operation('readwrite',store=>store.delete(id)),
        list:()=>operation('readonly',(store,result)=>{
            const rows=[],request=store.index('byDate').openCursor(null,'prev');
            request.onsuccess=()=>{
                const cursor=request.result;
                if(!cursor || rows.length>=50)return result(rows);
                rows.push(styleTestSummary(cursor.value));cursor.continue();
            };
        })
    };
}
