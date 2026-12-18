// Persist only model payloads, never transport headers, credentials or full connection objects.
export function replayPayload(packet,scene){
    const body=structuredClone(packet.body);
    const user=body.messages.find(m=>m.role==='user');
    const data=JSON.parse(user.content);
    const brief={...data.drawingBrief};
    if(scene)brief.scene=scene;else delete brief.scene;
    if(Object.keys(brief).length)data.drawingBrief=brief;else delete data.drawingBrief;
    user.content=JSON.stringify(data);
    return body;
}

export function capturePacket(config,body,raw,key){
    const scrub=t=>key&&key.length>5?t.replaceAll(key,'[已隐藏]'):t;
    let usage;
    try{usage=JSON.parse(raw).usage;}catch{/* streaming response */}
    config.recordScene?.({body:JSON.parse(scrub(JSON.stringify(body))),raw:scrub(raw),usage});
}
export function packetBrief(packet){
    return packet?JSON.parse(packet.body.messages.find(m=>m.role==='user').content).drawingBrief??{}:{};
}
