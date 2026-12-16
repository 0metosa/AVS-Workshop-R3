import {REFERENCE_SIGNATURE_FIELDS,REFERENCE_TECHNIQUE_FIELDS} from './style-analysis.js';

const record=value=>value!==null && typeof value==='object' && !Array.isArray(value);
const text=value=>typeof value==='string' && value.trim().length>0;
const hasTechnique=(value,keys)=>record(value) && keys.some(key=>text(value[key]));

function hasReferenceEvidence(style) {
    if (text(style.imageId)) return true;
    const embedded=style.embeddedPrompt;
    if (record(embedded) && (text(embedded.positive) || text(embedded.template?.source?.positive))) return true;
    if (['line','rendering','composition'].some(key=>text(style[key]))) return true;
    return hasTechnique(style.techniques,REFERENCE_TECHNIQUE_FIELDS) ||
        hasTechnique(style.signature,REFERENCE_SIGNATURE_FIELDS);
}

/**
 * Upgrade only unmarked stored style-library entries with clear reference
 * provenance. This is not a validator and must not reinterpret historical image
 * records, frozen queue snapshots, or color/light recipe accents.
 */
export function normalizeStoredReferenceStyles(styles) {
    if (!Array.isArray(styles)) return {styles,changed:false};
    let changed=false;
    const next=styles.map(style=>{
        if (!record(style) || typeof style.reference==='boolean' || style.artist || !hasReferenceEvidence(style)) return style;
        changed=true;
        return {...style,reference:true};
    });
    return {styles:changed?next:styles,changed};
}
