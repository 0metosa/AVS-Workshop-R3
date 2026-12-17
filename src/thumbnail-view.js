/** Keep original blobs for inspection, comparison and insertion. Resize only visible tiles. */
export function thumbnailView(host){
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
    function pump(){
        while(running<2&&queue.length){
            const {img,blob,version}=queue.shift();
            running++;
            resize(blob).catch(()=>blob).then(tile=>{
                if(version!==epoch)return;
                const url=host.URL.createObjectURL(tile);
                urls.add(url);
                img.src=url;
            }).finally(()=>{running--;pump();});
        }
    }
    return {
        show(img,blob){
            const job={img,blob,version:epoch};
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
