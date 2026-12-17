/** Keep original blobs for inspection, comparison and insertion. Resize only visible tiles. */
export function thumbnailView(host,library){
    const cache=new WeakMap(), urls=new Set(), pending=new Map();
    let epoch=0, running=0;
    const queue=[];
    const observer=host.IntersectionObserver && new host.IntersectionObserver(entries=>{
        for(const entry of entries){
            if(!entry.isIntersecting)continue;
            const job=pending.get(entry.target);
            if(!job)continue;
            observer.unobserve(entry.target);
            pending.delete(entry.target);
            queue.push(job);
        }
        pump();
    },{rootMargin:'240px'});
    async function resize(blob){
        if(cache.has(blob))return cache.get(blob);
        if(!host.createImageBitmap||blob.size<65536)return blob;
        const bitmap=await host.createImageBitmap(blob);
        try{
            const scale=Math.min(1,320/Math.max(bitmap.width,bitmap.height));
            if(scale===1)return blob;
            const canvas=host.document.createElement('canvas');
            canvas.width=Math.max(1,Math.round(bitmap.width*scale));
            canvas.height=Math.max(1,Math.round(bitmap.height*scale));
            canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
            const tile=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',0.82));
            if(tile)cache.set(blob,tile);
            return tile||blob;
        }finally{bitmap.close();}
    }
    async function load(row,version){
        if(row.blob)return resize(row.blob).catch(()=>row.blob);
        const cached=await library.getThumb(row.id).catch(()=>null);
        if(cached||version!==epoch)return cached;
        const original=await library.getImage(row.id);
        if(!original?.blob||version!==epoch)return;
        const tile=await resize(original.blob).catch(()=>original.blob);
        if(tile!==original.blob&&tile.size<original.blob.size)
            void library.cacheThumb(row,tile).catch(()=>{});
        return tile;
    }
    function pump(){
        while(running<2&&queue.length){
            const {img,row,version}=queue.shift();
            running++;
            load(row,version).then(tile=>{
                if(!tile||version!==epoch)return;
                const url=host.URL.createObjectURL(tile);
                urls.add(url);
                img.src=url;
            }).catch(()=>{img.alt="点按查看原图";}).finally(()=>{running--;pump();});
        }
    }
    return {
        show(img,row){
            const job={img,row:row instanceof Blob?{blob:row}:row,version:epoch};
            if(observer){pending.set(img,job);observer.observe(img);}
            else{queue.push(job);pump();}
        },
        clear(){
            epoch++;queue.length=0;observer?.disconnect();pending.clear();
            for(const url of urls)host.URL.revokeObjectURL(url);
            urls.clear();
        }
    };
}
