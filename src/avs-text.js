// Native AVS text transport. Account, route, abort signal and JSON belong to
// the requesting AVS component. Resolve the host transport at dispatch time.
let goSession;
export function sendAvsText(host,url,init) {
    if (init?.method!=='POST' || typeof init.body!=='string') throw Error('AVS 文本请求格式不完整。');
    return providerFetch(host,url,init);
}

// Both model discovery and completions need the native transport. A direct
// WebView preflight to Go fails before even a valid session reaches the API.
export function providerFetch(host,url,init) {
    init.signal?.throwIfAborted?.();
    const target=new URL(url,host.location?.href||'https://localhost/');
    if(target.origin==='https://opencode.ai'&&!target.username&&!target.password&&target.pathname.includes('/go/')){
        goSession??='ses_'+Array.from(host.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
        init={...init,headers:{...init.headers,'x-opencode-session':goSession}};
        if(host.__TAURITAVERN__?.api){
            // TauriTavern prompts for trust and strips host-only headers.
            // Do not resend directly after denial, timeout or an ambiguous write.
            url='/proxy/'+encodeURIComponent(target.href);
        }
    }
    return waitForAvsText(init.signal,host.fetch(url,init));
}
export function archiveTransport(host,owner,kind,active) {
    if (kind!=='extension' || owner!==host) return {};
    return {avsTextVersion:1,dispatchArchiveText(runtime,url,init) {
        if (!active() || !runtime || runtime!==host.__AVS_V4_BRIDGE__?.runtime)
            throw Error('档案实例已更换，请从当前档案重新操作。');
        const target=new URL(url,host.location.href);
        const native=target.origin===host.location.origin && target.pathname==='/api/backends/chat-completions/generate';
        const direct=init?.credentials==='omit' && /^https?:$/.test(target.protocol) &&
            /\/chat\/completions\/?$/i.test(target.pathname);
        if (!native && !direct) throw Error('档案文本接口与当前连接方式不符。');
        return sendAvsText(host,url,init);
    }};
}

// An extension may wrap fetch, delay headers or return a transformed body.
// Keep the real signal connected until the caller has consumed the response.
// Never open a second transport if a wrapper rejects or returns too late.
export function waitForAvsText(signal,pending) {
    if (!signal) return Promise.resolve(pending);
    return new Promise((resolve,reject)=>{
        const abort=()=>reject(signal.reason??new DOMException('Aborted','AbortError'));
        if (signal.aborted) abort();
        else signal.addEventListener('abort',abort,{once:true});
        Promise.resolve(pending).then(value=>{
            signal.removeEventListener('abort',abort);
            if(signal.aborted){
                if (value?.body && !value.body.locked && typeof value.body.cancel==='function')
                    void Promise.resolve().then(()=>value.body.cancel()).catch(()=>{});
                return;
            }
            resolve(value);
        },error=>{
            signal.removeEventListener('abort',abort);
            reject(error);
        });
    });
}
export function stoppedTextError(error) {
    if(error?.name!=='AbortError')return error;
    return Object.assign(Error('文本请求已在外部停止。未自动重发，也没有使用未完成的回复。'),{
        name:'AbortError',code:'AVS_TEXT_STOPPED'
    });
}
