// Reference estimate only. No text leaves this page. Load the vocabulary once
// on demand, without a tokenizer service or a new runtime dependency.
let loading;
export function localT5(){
    return loading??=import('../../assets/t5/terms.js').then(({terms,scores})=>{
        const words=terms.split('\n'),raw=atob(scores);
        if(words.length!==31997||raw.length!==4*words.length)throw Error('T5 table incomplete');
        const binary=new DataView(Uint8Array.from(raw,c=>c.charCodeAt(0)).buffer);
        const vocab=new Map(),sizes=new Map();
        let minimum=0;
        for(let i=0;i<words.length;i++){
            const score=binary.getFloat32(4*i,true),word=words[i];
            vocab.set(word,score);
            sizes.set(word[0],Math.max(sizes.get(word[0])||0,word.length));
            minimum=Math.min(score,minimum);
        }
        // Forward Viterbi pass over Unicode scalar boundaries. Unknown spans
        // count as one consecutive unknown piece, as in T5 SentencePiece.
        return function count(value){
            const normalized=value.normalize('NFKC').replace(/[\x01-\x08\x0b\x0e-\x1f\x7f]/gu,'')
                .replace(/[\s\u200b-\u200f]+/gu,' ').trim().replaceAll(' ','▁');
            if(!normalized)return {tokens:0,unknown:0};
            const s='▁'+normalized;
            const best=new Float32Array(s.length+1).fill(-Infinity),n=new Uint32Array(s.length+1),
                endsUnknown=new Uint8Array(s.length+1),unknown=new Uint32Array(s.length+1);
            best[0]=0;
            for(let start=0;start<s.length;){
                const end=start+(s.codePointAt(start)>65535?2:1);
                const max=Math.min(s.length,start+(sizes.get(s[start])??1));
                for(let to=end;to<=Math.max(end,max);to++){
                    if(to>end&&s[to-1]==='▁')break;
                    const score=vocab.get(s.slice(start,to));
                    if(score===undefined&&to> end)continue;
                    const missing=score===undefined;
                    const sum=Math.fround(best[start]+(missing?minimum-10:score));
                    if(sum<=best[to])continue;
                    best[to]=sum;
                    n[to]=n[start]+(missing&&endsUnknown[start]?0:1);
                    unknown[to]=unknown[start]+(missing&&!endsUnknown[start]?1:0);
                    endsUnknown[to]=missing?1:0;
                }
                start=end;
            }
            return {tokens:n[s.length],unknown:unknown[s.length]};
        };
    }).catch(()=>null);
}
