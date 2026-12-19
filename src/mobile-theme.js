export const theme=`
#tools{display:none}
#insertion:not(:empty){padding:10px 16px;background:#352e4b;color:#eee7ff;font-size:14px;line-height:1.5;flex:none;overflow-wrap:anywhere}
.modes{display:flex;background:var(--tile);border-radius:14px;padding:4px;gap:2px}
.modes button{flex:1;font-size:14px;gap:1px;border-radius:11px;color:#c2c0d0}
.modes button.current{background:#40365a;color:#e5d9ff;font-weight:650;flex:1.18}
.modes svg{width:16px}
button.workflow{max-width:65%;font-size:14px;color:var(--a)}
.workflow span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.workflow svg{width:17px}

#app.detail #tools{display:flex;flex-direction:column;flex:1;min-height:0;min-width:0}
#app.detail :is(main,footer,#progress){display:none}
#app.detail header{padding:7px 10px}
#app.detail header strong{font-size:clamp(14px,4.5vw,17px);padding-left:2px;letter-spacing:-.01em}
#app.detail header button{flex:none}
@media(max-height:540px){#app.detail nav{display:none}#app.detail header{padding-block:0}}

*{box-sizing:border-box;scrollbar-width:thin;scrollbar-color:#494854 transparent;-webkit-tap-highlight-color:transparent}::selection{background:#685594;color:white}
:host{color-scheme:dark;--a:#c5afff;--sub:#aaaab9;--line:#303039;--tile:#23232c;--bg:#17171e;caret-color:var(--a);font:15px/1.55 system-ui,"Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}
:host{margin:0;background:#101015;color:#f4f2fc;display:grid;place-items:center;height:100%}
#app{position:relative;background:var(--bg);width:min(100%,570px);height:100%;display:flex;flex-direction:column;overflow:hidden;padding-top:env(safe-area-inset-top)}
@media(min-width:560px){#app{height:min(100%,880px);border-radius:22px;box-shadow:0 14px 50px #05050a70}}
button,input,textarea,select{color:inherit;font:inherit;border:0;background:transparent;min-width:0}button{cursor:pointer;min-height:44px;padding:0;display:flex;align-items:center;justify-content:center;gap:8px;transition:background .15s}button:hover{background-color:#ffffff0a}button:active{opacity:.74}button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible{outline:2px solid var(--a);outline-offset:-2px}
svg{width:21px;height:21px;flex:none}header,footer,nav,.row,.line,.pair{display:flex;align-items:center;gap:10px}header{padding:11px 15px 10px 20px;border-bottom:1px solid var(--line);gap:4px}header strong{display:flex;align-items:center;gap:9px;font-size:18px}header strong svg{color:var(--a);width:27px;height:27px}header small{font-size:12px;margin-left:6px}header button,.icon{width:44px;border-radius:50%}main,article{padding:16px 20px;overflow:auto;overscroll-behavior:contain;flex:1}h1,h2,h3,p{margin:0}h1{font-size:23px}h2{font-size:18px}h3{font-size:15px;font-weight:600}small,.muted,p{font-size:13px;color:var(--sub)}small{display:block}p{margin:9px 0 14px;line-height:1.75}strong,b{font-weight:600}.grow{flex:1;min-width:0}.line{justify-content:space-between}.accent,.link{color:var(--a)}.link{font-size:14px}.space{margin-top:18px}.box,textarea,input:not([type=checkbox]),select,.soft{background:var(--tile);border-radius:13px}.soft{padding:0 14px;font-size:14px}.soft:hover{background:#353441}
textarea,input:not([type=checkbox]),select{padding:13px 14px;width:100%;resize:vertical;font-size:16px;line-height:1.6}textarea{min-height:104px;display:block;margin:7px 0}::placeholder{color:#aaa9b9}input[type=checkbox]{width:20px;height:20px;flex:none;accent-color:var(--a)}label{display:flex;gap:10px;align-items:center;min-height:48px}label.field{display:block;margin:15px 0 4px}label.field>*{margin-top:6px}
.pick{width:100%;text-align:left;justify-content:flex-start;gap:12px;align-items:flex-start;line-height:1.75;padding:12px 13px;border:1px solid transparent;border-radius:11px;color:#cecdda}.pick.on{background:#312a46;border-color:#7e6ba6;color:#f6f0ff}.mark{border:1.5px solid #797884;border-radius:6px;width:19px;height:19px;display:grid;place-items:center;margin-top:4px;flex:none}.on .mark{background:var(--a);border-color:var(--a);color:#241d38}.mark svg{width:16px;height:16px}.source{padding:5px}.source .line{padding:0 9px 4px}.source .line button:first-child{font-weight:600}.source .line svg,.link svg{width:16px}
footer{padding:10px 20px 14px}footer:empty{display:none}.primary{background:var(--a);color:#211638;border-radius:14px;font-size:16px;font-weight:650;min-height:51px;width:100%}.primary:hover{background:#d3c4ff}nav{border-top:1px solid var(--line);padding:5px 5px calc(5px + env(safe-area-inset-bottom));background:#1b1b23;gap:0}nav button{flex:1;flex-direction:column;gap:3px;color:#abaab8;font-size:12px;height:58px}nav svg{width:23px;height:23px}nav .accent{font-weight:bold}.choice{display:flex;gap:8px;flex-wrap:wrap;margin:13px 0}.choice button{border-radius:12px;padding:0 14px;background:var(--tile);font-size:14px}.choice button.active{color:var(--a);background:#352e4b}.item{width:100%;padding:14px 0;text-align:left;justify-content:start;border-bottom:1px solid var(--line);gap:13px;min-height:56px;overflow-wrap:anywhere}.item small{margin-top:3px}.item>svg:first-child{color:var(--a)}.item>svg:last-child{color:#9391a3;width:17px}.section{font-size:13px;color:var(--a);margin:22px 0 2px}.switch{background:#51515d;border-radius:15px;display:block;width:43px;padding:3px;flex:none}.switch:after{content:'';display:block;width:19px;height:19px;background:white;border-radius:50%}.switch.yes{background:var(--a)}.yes:after{margin-left:auto;background:#251b3b}
.grid{display:grid;grid-template-columns:repeat(2,1fr);gap:17px 12px}.pic{display:block;position:relative;text-align:left}.pic img{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:12px;display:block;margin-bottom:8px}.badge{position:absolute;top:8px;right:8px;background:#16141fd9;border-radius:8px;padding:4px 8px;font-size:12px}.portrait{display:grid;place-items:center;width:45px;height:45px;border-radius:16px;background:#333246;color:#d3c6ff;font-size:19px}.pair>*{flex:1}.pair{margin-top:12px}.pair button{min-height:48px}
dialog{margin:auto auto 0;background:#1e1e27;color:inherit;border:0;border-radius:22px 22px 0 0;width:min(500px,100%);max-width:100%;max-height:94dvh;padding:0;overflow:hidden}dialog[open]{display:flex;flex-direction:column;animation:up .22s cubic-bezier(.2,.8,.2,1)}dialog::backdrop{background:#07060bbb}article{padding-bottom:calc(22px + env(safe-area-inset-bottom))}dialog .primary{margin-top:14px}dialog .pair .primary{margin:0}dialog .soft,dialog textarea,dialog input:not([type=checkbox]),dialog select,dialog .choice button:not(.active){background:#2e2e3a}dialog header{padding-block:8px}.hero{max-height:42dvh;width:100%;object-fit:contain;border-radius:12px;touch-action:pan-y;display:block}.thumb{width:43px;height:54px;object-fit:cover;border-radius:6px}.versions{margin:11px auto;justify-content:center}.versions button{padding:2px;border:2px solid transparent;border-radius:10px}.versions .active{border-color:var(--a)}pre{white-space:pre-wrap;word-break:break-word;font:14px/1.65 system-ui;background:#15151c;padding:15px;border-radius:12px}progress{width:100%;accent-color:var(--a)}#toast{position:fixed;bottom:13dvh;left:50%;transform:translateX(-50%);background:#eee9ff;color:#221931;padding:11px 18px;border-radius:13px;width:max-content;max-width:88vw;text-align:center;box-shadow:0 6px 24px #0006;pointer-events:none}#toast:empty{display:none}
@media(min-width:560px){dialog{margin:auto;border-radius:20px;max-height:88dvh}}
@keyframes up{from{transform:translateY(18px);opacity:.6}}@media(prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}

:host{position:absolute;inset:0;z-index:100;line-height:1.6;text-align:left;letter-spacing:normal;min-height:0}
#app{max-height:100%;min-height:0;min-width:0}
main,article{min-height:0;word-break:break-word}
:host([hidden]),[hidden]{display:none!important}
dialog{max-height:90dvh}button svg{pointer-events:none}button{overflow-wrap:anywhere}
#toast{z-index:20}#notice{padding:0 18px;color:#fbb}
#progress{padding:8px 18px;background:#312b44}
.pick{margin:3px 0}.pic img{background:var(--tile)}
.field{font-size:14px;color:#cbc9dc}.source{max-height:43dvh;overflow:auto}
.source .line{position:sticky;top:-5px;background:var(--tile);z-index:2}
.versions{overflow-x:auto;justify-content:safe center}.versions button{flex:none}
button:disabled{cursor:not-allowed}.pair{flex-wrap:wrap}.pair button{min-width:90px}
input,textarea{color:#fff}#progress span{flex:1}#progress:empty{display:none}
`;
