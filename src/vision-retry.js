function wait(ms,signal){
    return new Promise((resolve,reject)=>{
        const cancel=()=>{clearTimeout(timer);reject(signal.reason || Error('已取消。'));};
        const timer=setTimeout(()=>{signal?.removeEventListener('abort',cancel);resolve();},ms);
        signal?.addEventListener('abort',cancel,{once:true});
        if(signal?.aborted)cancel();
    });
}
export function retryable(error){
    if(error?.name==='AbortError'||error?.code==='AVS_TEXT_STOPPED'||error?.illustrationPaused)return false;
    const reason=error?.message||'';
    if(/余额|额度不足|密钥|取消|拒绝计费|登录状态|输出上限|读取上限|安全策略|内容审查|insufficient.quota|invalid.api.key|billing|content.filter|unauthorized|forbidden|context.length/i.test(reason))return false;
    if(error?.status)return [408,425,429,500,502,503,504,520,522,524].includes(error.status);
    return !!error?.invalidVisionOutput || /网络|浏览器无法读取服务商响应|空响应|没有返回可用正文|读取的流式|有效 JSON|等待服务商超过|Failed to fetch|network error|timed? ?out|rate.limit/i.test(reason);
}
// Only wrap the vision completion, never image submission or result delivery.
export async function visionRetry(attempt,{limit=5,signal,notify,valid,sleep=wait}={}){
    const max=limit==='continuous'?Infinity:[0,2,5].includes(Number(limit))?Number(limit):5;
    for(let i=0;;i++){
        signal?.throwIfAborted();
        if(i&&valid&&!valid())throw Error('聊天已切换，已停止重试。');
        try{return await attempt(i);}
        catch(error){
            if(signal?.aborted||i>=max||!retryable(error))throw error;
            const delay=Math.max(Math.min(60000,2000*2**Math.min(i,5)),error.retryAfterMs||0);
            if(delay>2147483647)throw error;
            const reason=error?.message||'';
            const detail=error.invalidVisionOutput&&/^(?:提示词服务|画面|人物|角色|缺少|编写结果|场景结构|分镜应包含)/.test(reason)?reason.slice(0,65):'';
            const failure=/浏览器无法读取|Failed to fetch/i.test(reason)?'请求未连通，请检查网络和端点授权':/等待服务商超过/.test(reason)?'等待服务超时':'';
            const why=detail||failure|| (error.status?'HTTP '+error.status:error.invalidVisionOutput?'输出格式不完整':'连接异常或空响应');
            notify?.('视觉模型 · '+why+'，'+Math.ceil(delay/1000)+' 秒后重试 '+(i+1)+(max===Infinity?'':'/'+max));
            await sleep(delay,signal);
        }
    }
}
