import {applyRevision, revisionFields, revisionValue, REVISION_GROUPS, REVISION_LIMIT,
    CAMERA_OPTIONS, cameraChanges, revisionSubjects, singleFields, quickRevision} from './revision.js?v=315';

export function createRevisionView({document,field,settings,save,cardKey,run,rewrite}) {
    let target,submitting=false;
    const panel = () => field('revisionDialog');
    const recipes = () => settings().revisionRecipes ?? [];
    const memoryKey = () => JSON.stringify([cardKey(),target.kind,target.manual]);
    const groupInputs = () => [...field('revisionGroups').querySelectorAll('input')];
    const selectedGroups = () => groupInputs().filter(input=>input.checked).map(input=>input.value);

    function showFields() {
        const groups = selectedGroups();
        for (const row of field('revisionFields').children) row.hidden = !groups.includes(row.dataset.group);
    }

    function applyProfile(profile) {
        const groups = profile?.groups ?? [];
        for (const input of groupInputs()) input.checked = groups.includes(input.value);
        field('revisionDirections').value = target.manual ? '' : profile?.directions ?? '';
        if (target.manual) {
            for (const input of field('revisionFields').querySelectorAll('[data-path]')) {
                const path=input.dataset.path;
                input.value=profile?.values?.[path] ?? (revisionValue(target.plan,path) || (input.tagName==='SELECT'?'auto':''));
            }
        }
        showFields();
    }

    function buildQuickEditor(selected) {
        const {plan,quick}=selected;
        const box=field('revisionFields');
        box.replaceChildren();
        const note=(text='')=>{
            const p=document.createElement('p');
            p.className='studio-note'; p.textContent=text;
            return p;
        };
        const selector=(key,name,options)=>{
            const label=document.createElement('label'),input=document.createElement('select');
            input.dataset.field=key;
            input.replaceChildren(...options.map(({value,label})=>new Option(label,value)));
            label.append(name,input);box.append(label);return input;
        };
        const explain=note('保留原图、人物归属和画风。本次只改提示词，确认后另画一张。');
        box.append(explain);
        const beforeAfter=note();
        beforeAfter.setAttribute('role','status');
        const feedback=()=>{field('revisionError').textContent='';};
        if(quick==='camera'){
            const choices=options=>Object.entries(options).map(([value,[label]])=>({label,value}));
            const distance=selector('revisionDistance','景别',choices(CAMERA_OPTIONS.distance));
            const angle=selector('revisionAngle','机位',choices(CAMERA_OPTIONS.angle));
            box.append(beforeAfter);
            const selectedCamera=()=>({distance:distance.value,angle:angle.value});
            const refresh=()=>{
                feedback();
                const changes=cameraChanges(plan,selectedCamera());
                beforeAfter.textContent=[['景别','shot.framing'],['机位','shot.camera']].map(([label,path])=>{
                    const text=revisionValue(plan,path)||'未指定';
                    return label+'　'+text+(changes[path]?' → '+changes[path]:'');
                }).join('\n');
            };
            distance.onchange=angle.onchange=refresh;
            refresh();
            return selectedCamera;
        }

        const subject=selector('revisionSubject','要改谁',revisionSubjects(plan));
        const fieldChoice=selector('revisionSingleField','只改这一项',[]);
        const row=document.createElement('label');
        box.append(beforeAfter,row);
        let input;
        const changeField=()=>{
            feedback();
            const path=fieldChoice.value, key=path.split('.').at(-1), old=revisionValue(plan,path);
            const choices=key==='side'?{auto:'自动',left:'左',center:'中',right:'右'}:
                key==='depth'?{auto:'自动',foreground:'前景',midground:'中景',background:'后景'}:null;
            input=document.createElement(choices?'select':'textarea');
            if(choices)for(const [value,name] of Object.entries(choices))input.add(new Option(name,value));
            else input.rows=3;
            input.dataset.path=path;input.value=old||(choices?'auto':'');
            input.oninput=feedback;
            const label=subject.options[subject.selectedIndex].text;
            beforeAfter.textContent=label+'\n原内容　'+(choices?choices[old]||'自动':old||'未指定');
            row.replaceChildren('改为',input);
        };
        const changeSubject=()=>{
            const fields=singleFields(plan,subject.value);
            fieldChoice.replaceChildren(...fields.map(({label,path})=>new Option(label,path)));
            changeField();
        };
        subject.onchange=changeSubject;
        fieldChoice.onchange=changeField;
        changeSubject();
        return ()=>({subject:subject.value,path:fieldChoice.value,value:input.value});
    }

    function open(options) {
        if(panel().open||submitting)return;
        if(options.quick&&(!options.manual||options.kind!=='illustration'))throw Error('请从原插画选择修改方式。');
        const fields = revisionFields(options.plan,options.manual,options.kind==='poster');
        if (!fields.length) throw Error('这张图的旧提示词没有分开保存镜头和人物细节。可手动编辑。');
        target = {...options,fields};
        field('revisionSeedRow').hidden=!!options.quick||options.kind!=='illustration'||!Number.isSafeInteger(options.seed);
        field('keepSeed').checked=false;
        field('revisionTitle').textContent = options.manual ? '手改后画' : '按要求重写这张';
        field('revisionTarget').textContent = options.label;
        field('revisionDirectionsRow').hidden = options.manual;
        field('revisionDirections').required = !options.manual;
        field('revisionFields').hidden = !options.manual;
        field('revisionError').textContent = '';
        field('revisionScope').value = 'once';
        field('revisionNameRow').hidden = true;
        field('revisionName').required = false;
        field('revisionName').value = '';
        const quick=!!options.quick;
        field('revisionGroups').closest('fieldset').hidden=quick;
        field('revisionScope').closest('label').hidden=quick;
        if(quick){
            field('revisionGroups').replaceChildren();
            field('revisionRecipeRow').hidden=true;
            field('revisionTitle').textContent=options.quick==='camera'?'换个镜头':'改一处';
            target.readSelection=buildQuickEditor(target);
            panel().showModal();
            field('revisionForm').scrollTop=0;
            return;
        }
        const groups = new Set(fields.map(field=>field.group));
        field('revisionGroups').replaceChildren(...Array.from(groups,group=>{
            const label=document.createElement('label'), input=document.createElement('input');
            label.className='studio-check'; input.type='checkbox'; input.value=group; input.onchange=showFields;
            label.append(input,REVISION_GROUPS[group]);
            return label;
        }));
        field('revisionFields').replaceChildren(...(options.manual ? fields.map(({path,label,group})=>{
            const row=document.createElement('label');
            const key=path.split('.').at(-1);
            const choices=key==='side' ? {auto:'自动',left:'左',center:'中',right:'右'} :
                key==='depth' ? {auto:'自动',foreground:'前景',midground:'中景',background:'后景'} : null;
            const input=document.createElement(choices?'select':'textarea');
            if (choices) for (const [value,name] of Object.entries(choices)) input.add(new Option(name,value));
            else input.rows=2;
            const original=revisionValue(options.plan,path);
            input.value=original || (choices?'auto':'');
            input.dataset.path=path; row.dataset.group=group; row.append(label,input);
            return row;
        }) : []));
        field('revisionRecipe').replaceChildren(new Option('选择已有配方',''), ...recipes().map(row=>new Option(row.name,row.id)));
        field('revisionRecipeRow').hidden = !recipes().length;
        const remembered=settings().revisionByCard?.[memoryKey()];
        if(options.manual)applyProfile(remembered ?? {groups:groups.has('raw') ? ['raw'] : []});
        else {
            applyProfile({groups:[...groups]});
            field('revisionDirections').placeholder='例如，保持角色和画风，只把背景改为傍晚。可取消勾选要锁定的范围。';
        }
        panel().showModal();
    }

    async function submit(event) {
        event.preventDefault();
        const selected=target;
        if (!selected||submitting||!panel().open) return;
        submitting=true;
        try {
            if (selected.valid && !selected.valid()) throw Error('原画已切换，请重新选择。');
            if(selected.quick){
                const revised=quickRevision(selected.plan,selected.quick,selected.readSelection());
                panel().close();
                selected.begin?.();
                await run(signal=>selected.submit(revised,signal));
                return;
            }
            const groups=selectedGroups(), fields=selected.fields.filter(field=>groups.includes(field.group));
            if (!fields.length) throw Error('请选择至少一项修改范围。');
            const directions=field('revisionDirections').value.trim().slice(0,REVISION_LIMIT);
            const values=selected.manual ? Object.fromEntries([...field('revisionFields').querySelectorAll('[data-path]')]
                .filter(input=>fields.some(field=>field.path===input.dataset.path) && input.value.trim()!==revisionValue(selected.plan,input.dataset.path))
                .map(input=>[input.dataset.path,input.value.trim()])) : undefined;
            const manual=values ? applyRevision(selected.plan,fields,values) : null;
            if (!selected.manual && !directions) throw Error('请填写要修改的内容。');
            const scope=field('revisionScope').value, name=field('revisionName').value.trim();
            if (scope==='recipe' && !name) throw Error('请给修改配方起一个名字。');
            const profile={groups,directions:selected.manual?'':directions,...(values && {values})};
            const key=memoryKey();
            if (scope==='card') {
                (settings().revisionByCard ??= {})[key]=profile;
                save();
            } else if (scope==='recipe') {
                const list=settings().revisionRecipes ??= [];
                const found=list.find(row=>row.name===name);
                if (found) throw Error('已有同名修改配方，请换个名字。');
                list.push({...profile,id:crypto.randomUUID?.() ?? String(Date.now()),name});
                save();
            }
            panel().close();
            selected.begin?.();
            const keepSeed=!field('revisionSeedRow').hidden&&field('keepSeed').checked;
            const task={...selected,submit:(plan,signal)=>selected.submit(plan,signal,keepSeed)};
            await run(async signal=>task.submit(manual ?? await rewrite(task,fields,directions,signal),signal));
        } catch(error) { field('revisionError').textContent=error.message; }
        finally {submitting=false;}
    }

    function bind() {
        field('revisionForm').onsubmit=submit;
        field('revisionBack').onclick=()=>panel().close();
        field('revisionRecipe').onchange=()=>{
            const recipe=recipes().find(row=>row.id===field('revisionRecipe').value);
            if (target && recipe) applyProfile(recipe);
        };
        field('revisionScope').onchange=()=>{
            const recipe=field('revisionScope').value==='recipe';
            field('revisionNameRow').hidden=!recipe;
            field('revisionName').required=recipe;
        };
    }
    return {open,bind};
}
