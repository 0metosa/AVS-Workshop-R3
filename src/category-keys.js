const categories=new Set(['nai','other']);
const storedText=value=>typeof value==='string' && value.length ? value : '';

/**
 * Address-keyed credentials stay outside exportable settings. Only generic
 * "other" credentials gain a category namespace; every other kind retains the
 * original key. URLs are trimmed, never rewritten to another endpoint.
 */
export function createCategoryKeyStore({id,session,remembered}) {
    if(typeof id!=='string' || !id || ![session,remembered].every(store=>
        typeof store?.get==='function' && typeof store?.set==='function')) {
        throw Error('密钥存储配置无效。');
    }
    const address=url=>typeof url==='string'?url.trim():'';
    const owner=value=>{
        if(!categories.has(value))throw Error('请选择有效的生图密钥类别。');
        return value;
    };
    const keyName=(kind,url,category)=>{
        if(typeof kind!=='string' || !kind)throw Error('密钥类型无效。');
        const scope=kind==='other' && category!==undefined ? 'other@'+owner(category) : kind;
        return id+'|'+scope+'|'+address(url);
    };
    const migrationName=url=>id+'|other-category-migrated|'+address(url);
    const touchedName=(url,category)=>id+'|other-category-written|'+owner(category)+'|'+address(url);
    const hasMarker=name=>!!storedText(session.get(name) || remembered.get(name));
    const mark=(name,value)=>{session.set(name,value);remembered.set(name,value);};

    return Object.freeze({
        read(kind,url,category) {
            const name=keyName(kind,url,category);
            // Scoped generic reads deliberately have no legacy/category fallback.
            return storedText(session.get(name)) || storedText(remembered.get(name));
        },
        write(kind,url,key,{remember=false,category}={}) {
            if(key!==undefined && key!==null && typeof key!=='string')throw Error('密钥须为文本。');
            const name=keyName(kind,url,category),value=key ?? '';
            session.set(name,value);
            remembered.set(name,remember?value:'');
            if(kind==='other' && category!==undefined)mark(touchedName(url,category),'1');
        },
        /**
         * Claim one legacy generic address for exactly one inferred owner.
         * Existing scoped credentials, including explicit session-only choices,
         * win. Persistent, nonsecret markers prevent a later call from copying
         * legacy credentials into the other bank or resurrecting cleared keys.
         * Returns true only when first recording this legacy address ownership.
         */
        migrateOther(url,category) {
            const value=owner(category),marker=migrationName(url);
            if(hasMarker(marker))return false;
            const legacy=keyName('other',url),scoped=keyName('other',url,value);
            const existing=storedText(session.get(scoped)) || storedText(remembered.get(scoped));
            if(!existing && !hasMarker(touchedName(url,value))) {
                const transient=storedText(session.get(legacy)),persistent=storedText(remembered.get(legacy));
                if(transient)session.set(scoped,transient);
                if(persistent)remembered.set(scoped,persistent);
            }
            mark(marker,value);
            return true;
        }
    });
}
