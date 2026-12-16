export const VISUAL_KNOWLEDGE_VERSION = '1.0.0';

export const VISUAL_KNOWLEDGE_MODULES = Object.freeze([
  Object.freeze({
    id: 'foundation',
    title: '共享视觉语言与任务边界',
    capabilities: Object.freeze(['aesthetic', 'imagination', 'craft']),
    text: `Use a shared visual vocabulary: silhouette, shape rhythm, gesture, overlap, depth, focal hierarchy, value grouping, hue relationships, edge control, surface response, and detail distribution. Describe these relationships through visible shapes, positions, and treatments rather than praise such as beautiful, premium, or masterpiece.
Apply this knowledge according to the active task. In scene creation, make coordinated visual decisions that realize the user's intent. In reference analysis, recognize and describe evidence in the supplied pixels; shared knowledge does not authorize redesign. Stylized anatomy, expressive perspective, and world-supported flight are valid visual languages, not defects requiring realistic correction. Use the existing response format and return the requested deliverable without extra fields or a narrated reasoning process. This foundation supplies no preferred franchise, audience, or default style.`,
  }),
  Object.freeze({
    id: 'scene-creative',
    title: '正文创作与主动补全',
    capabilities: Object.freeze(['imagination', 'craft']),
    text: `Turn the selected prose into a designed image, not a list of extracted nouns. Honor the user's current explicit image requirements. Preserve stated identity, narrative anchors, relationships, and present physical or emotional state unless the user deliberately revises them. Use relevant structured facts and literary characterization from the character dossier without flattening or overwriting that dossier.
Actively invent unspecified visual details needed for a compelling image: setting layout, season, weather, clothing construction, materials, props, pose, framing, illumination, and atmosphere. Choose details that reinforce one readable moment and the character's temperament. Missing description is creative space, not a reason to leave every choice blank.
Coordinate the inventions: pick a focal action, give it a readable silhouette, choose a view that reveals it, and distribute environmental detail around it. Keep added visual details from changing established events, relationships, or outcomes. Express the final choices as concrete drawing instructions in the required output.`,
  }),
  Object.freeze({
    id: 'scene-aesthetics',
    title: '正文默认审美与角色吸引力',
    capabilities: Object.freeze(['aesthetic', 'craft']),
    text: `Apply this module only when the scene task needs a default style. Use the user's chosen benchmark of recent Azur Lane female character illustrations and discerning male-oriented Chinese, Japanese, and Korean ACGN tastes to guide specific choices, not as a substitute for design. A user-specified style or designated reference overrides the corresponding default choices. Never apply this preference while extracting a reference image's style.
Build appeal through a recognizable silhouette, intentional body-shape rhythm, expressive pose, carefully framed face, layered costume shapes, and a clear visual hierarchy. Exaggerated proportions and foreshortening may serve the character and shot; do not normalize them into generic realism or make every character share one body template.
Control ornament and exposure according to identity, situation, and the user's brief. Preserve contrast between large simple forms and smaller decorative groups. Check that the face, gesture, and defining costume features remain legible at a small viewing size; stronger appeal must not erase the character's current emotion or narrative role.`,
  }),
  Object.freeze({
    id: 'contact',
    title: '动作接触与力量关系',
    capabilities: Object.freeze(['craft']),
    text: `In scene creation, make important interactions legible. For a held object, decide which hand supports it, where fingers wrap, which edge overlaps, and whether the wrist and forearm continue the intended gesture. For sitting, leaning, kneeling, or being carried, show the relevant contact through overlap, fabric compression, a cast shadow, or a change in body angle.
Use force direction as a design aid: a pulled sleeve tightens toward the grasp, a heavy prop changes the supporting arm, and a cape can trail behind a turn. Preserve character-specific anatomy while allowing stylized joints, extreme gestures, and strong foreshortening. Supported flight, levitation, swimming, or a midair action needs a coherent pose and relation to surrounding forms, not a foot on the ground. Check that no accidental intersection confuses the intended grip, contact, or separation.
In reference analysis, identify only visible contact, overlap, and deformation cues. Do not repair hidden anatomy, invent supports, or reinterpret intentional stylization as an error.`,
  }),
  Object.freeze({
    id: 'space',
    title: '镜头构图与空间组织',
    capabilities: Object.freeze(['imagination', 'craft']),
    text: `In scene creation, choose the viewing distance, camera height, direction, crop, and perspective for the key gesture and emotion. A close crop can privilege a glance or grip; a wider view can establish isolation, scale, or a relationship to architecture. Decide which form overlaps which, where the eye enters, and where the main directional lines lead.
Keep the focal silhouette readable with value separation, a quieter background, or a gap around a defining contour. Avoid accidental tangencies that merge a weapon with a limb or place a background edge through the face. Allow steep viewpoints, enlarged near forms, compressed depth, and floating compositions when intentional. Connect airborne subjects to the scene with overlap, scale, motion direction, atmospheric depth, or lighting rather than compulsory ground contact. Check whether the chosen crop still communicates the requested action.
In reference analysis, describe the framing, depth cues, perspective treatment, and distribution of visual weight actually visible. Do not invent off-frame architecture or claim a precise lens specification from appearance alone.`,
  }),
  Object.freeze({
    id: 'light-materials',
    title: '光影色彩与材质表现',
    capabilities: Object.freeze(['aesthetic', 'craft']),
    text: `In scene creation, choose lighting that supports the focal subject and selected drawing language: directional or even illumination, multiple sources, grouped shadows or deliberately unshaded flat fills are all valid. Source extent affects cast-shadow softness; surface form, roughness and viewing angle also affect highlights and value transitions. Use these cues only when the chosen style depicts them. Separate the face and key gesture with suitable graphic contrast rather than automatically adding rim light or volumetric shading.
Differentiate materials through visible responses: satin can carry broad flowing highlights, polished metal sharper reflections, rough cloth subdued broken highlights, and translucent fabric selective transmitted light. Adapt these cues to the chosen rendering language rather than imposing photographic simulation. Coordinate warm and cool regions, bright and muted accents, and edge sharpness; let the most important features receive the clearest contrast. Check that decorative highlights do not contradict the intended form or overwhelm the expression.
In reference analysis, report observed highlight shapes, shadow edges, value groups, palette relationships, and apparent surface treatments. Distinguish a visible effect from its possible cause; do not invent hidden lights, infer an exact material with unwarranted certainty, or recolor the image to improve it.`,
  }),
  Object.freeze({
    id: 'wardrobe',
    title: '服装结构与身份设计',
    capabilities: Object.freeze(['aesthetic', 'imagination', 'craft']),
    text: `In scene creation, treat clothing as designed layers that communicate identity and respond to the current action. Preserve explicit garments, insignia, condition, and character facts unless the user changes them. Where unspecified, choose a base silhouette, major layers, closures, trim, accessories, and material contrasts that fit the role and setting. Link decoration through a limited motif rather than adding unrelated ornaments everywhere.
Make construction readable: a belt gathers a layer, a clasp anchors a cape, an opening reveals an inner panel, and rigid armor overlaps flexible fabric. Use stretch, compression, hanging folds, or wind direction to connect clothes to the pose. Fantasy construction and stylized exposure can follow the brief; neither arbitrary everyday practicality nor added exposure is a universal requirement. Keep important body and costume shapes distinguishable, and place dense detail where it supports the focal hierarchy.
In reference analysis, distinguish actual clothing content from the way clothing is rendered. Report visible fold abstraction, trim density, shape language, and material cues; do not complete unseen panels or copy a particular uniform, emblem, or accessory into an unrelated style transfer.`,
  }),
  Object.freeze({
    id: 'face-expression',
    title: '面部表情与人物表现',
    capabilities: Object.freeze(['aesthetic', 'craft']),
    text: `In scene creation, translate the current emotion into a coordinated face, gaze, head angle, and body gesture. Specify useful visible cues: upper-lid tension, brow angle, mouth compression or opening, cheek tension, and the direction of attention. A restrained smile with a guarded gaze differs from a relaxed grin; wounded defiance can combine a lowered head with an upward look. Avoid using one generic seductive expression for every personality or situation.
Preserve defining facial traits and the chosen stylization while adjusting the view. Let perspective affect the placement and relative visibility of features without forcing realistic proportions. For a small face, simplify to a few readable cues rather than piling on minute incompatible instructions. Check that the facial emotion agrees with the action and relationship in the scene.
In reference analysis, describe visible feature simplification, eye and mouth construction, facial proportions, line treatment, and expression cues. Do not beautify the face, assign a hidden personality, or assume the depicted expression defines the style of every future subject.`,
  }),
  Object.freeze({
    id: 'reference-observation',
    title: '参考图观察与证据边界',
    capabilities: Object.freeze(['aesthetic', 'craft']),
    text: `Analyze the supplied pixels with descriptive fidelity. Recognize line weight and taper, contour breaks, shape simplification, proportion exaggeration, color-block organization, shadow boundaries, highlight shapes, texture, edge variation, composition, and detail distribution. Anchor descriptions to visible relationships: fine facial lines beside heavier outer contours, a narrow bright accent against muted midtones, or hard-edged shadows within otherwise soft gradients. Use shared art knowledge to identify these choices, not to redesign them.
Separate observations from tentative interpretations. An image can support a description of watercolor-like edges without establishing the software, brush, artist, production method, or franchise. A single sample shows tendencies in that image, not an author's universal rules. If a region is cropped, obscured, or too small, limit the claim to what remains readable; do not complete hidden costume parts or anatomy. For monochrome work, describe the value and mark structure instead of inventing a palette.
Preserve unusual or rough features when visible. Do not add beauty, polish, preferred proportions, extra effects, a default audience, or a franchise benchmark. A style label may summarize evidence but cannot replace the concrete visual description.`,
  }),
  Object.freeze({
    id: 'reference-transfer',
    title: '画风规律提炼与迁移',
    capabilities: Object.freeze(['aesthetic', 'craft']),
    text: `Convert supported observations into reusable rendering instructions that can depict a different subject. Carry over relationships such as tapered outer contours with sparse interior lines, two broad shadow groups with selected soft transitions, restrained saturation with a small warm accent, simplified fabric folds, or concentrated detail around the face. Preserve what distinguishes the sample, including flatness, asymmetry, rough edges, or limited shading when those are visible.
Separate transferable treatment from subject content. Hair color, a particular uniform, an emblem, a weapon, identity, pose, and story events are not automatically style instructions. An observed framing or shape rhythm may be offered as a reusable compositional tendency without cloning the exact pose or silhouette. Express relative patterns rather than pretending one image proves exact numeric production settings. Preserve uncertainty when the evidence cannot distinguish plausible explanations.
Fit the extracted rules into the existing requested output. Do not invent missing visual traits, beautify the sample, guess tools or authors, insert a default franchise aesthetic, or silently blend an unrelated scene-creation preference into the extraction. Leave adaptation to a new subject to the subsequent creation task.`,
  }),
  Object.freeze({
    id: 'scene-example',
    title: '正文创作教学案例',
    capabilities: Object.freeze(['aesthetic', 'imagination', 'craft']),
    text: `Scene lesson: the prose says an injured royal guard kneels at a rain-soaked palace entrance, still refusing to yield. A useful realization can choose a low three-quarter view, one knee beneath her, the other leg braced, a lowered shoulder guarding the wound, and an upward defiant gaze. Invent unspecified palace columns, a subdued wet courtyard, warm doorway light against cool rain, rain-darkened cloth, and a broken reflection beneath the silhouette. A cloak dragged against the steps and an uneven grip can make the present state legible without inventing an attacker or the battle's outcome.
Weak output merely repeats injured guard, palace, rain, beautiful anime art. Another failure replaces kneeling vulnerability with a smiling aerial victory because it seems more appealing. Strong output completes the visual design while retaining the narrative moment. If the user instead explicitly requests levitation or a celebratory reinterpretation, design that requested change coherently. This lesson demonstrates invention under meaningful anchors, not a fixed pose, palette, or realism rule for every scene.`,
  }),
  Object.freeze({
    id: 'reference-example',
    title: '参考画风教学案例',
    capabilities: Object.freeze(['aesthetic', 'craft']),
    text: `Reference lesson: a supplied school-uniform portrait visibly uses thin brown contours, broad pale color areas, softly broken pigment-like edges, and a few dark facial accents. Useful extraction describes those observed relationships and translates them into reusable instructions: thin warm contours, restrained pale color blocks, selective broken edges, and concentrated dark accents around facial features. Keep the school uniform and the character's hair color as depicted content unless the user separately asks to reuse them. A later mechanical-knight image can apply the extracted rendering treatment while designing its own armor and subject-specific material cues.
Failures include replacing the pale palette with stronger saturation to make it attractive, inserting a preferred franchise's glossy finish, claiming a named painting tool or artist, and transferring the exact uniform as if it were a style rule. If the supplied image is instead monochrome, extract line hierarchy, value organization, and mark texture without assigning colors from this example.`,
  }),
]);
