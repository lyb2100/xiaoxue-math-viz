import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SHANGHAI_DIR = path.resolve(__dirname, '..');
const DATA_DIR = path.join(SHANGHAI_DIR, 'data');

const VALID_SUBJECTS = new Set(['chinese', 'math', 'english', 'science']);
const VALID_GRADES = new Set([1, 2, 3, 4, 5]);
const VALID_SEMESTERS = new Set([1, 2]);
const VALID_QUESTION_TYPES = new Set([
  'single_choice',
  'true_false',
  'fill_blank',
  'listen_choice',
  'match_pairs',
  'order_sequence',
  'classify_bins',
]);
const VALID_VIZ_ZONES = new Set(['ordinary', 'boost', 'game']);
const VALID_MAP_STATUS = new Set(['mapped', 'partial', 'missing']);
const REPO_HTML_PREFIXES = ['../小学/', '../拔高区/', '../游戏/'];

const errors = [];
const warnings = [];
const stats = {
  curriculumFiles: 0,
  lessonFiles: 0,
  storyFiles: 0,
  mathVizMappings: 0,
  checkedLinks: 0,
  questions: 0,
};

function addError(file, msg) {
  errors.push(`[${rel(file)}] ${msg}`);
}

function addWarning(file, msg) {
  warnings.push(`[${rel(file)}] ${msg}`);
}

function rel(file) {
  return path.relative(SHANGHAI_DIR, file).replace(/\\/g, '/');
}

function isNonEmptyString(v) {
  return typeof v === 'string' && v.trim().length > 0;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    addError(file, `JSON parse error: ${err.message}`);
    return null;
  }
}

function listJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => path.join(dir, f));
}

function checkRepoHtmlLink(file, href, ctx) {
  if (!isNonEmptyString(href)) {
    addError(file, `${ctx}: href must be a non-empty string`);
    return;
  }
  const cleanHref = href.split('#')[0].split('?')[0];
  let decoded = cleanHref;
  try {
    decoded = decodeURIComponent(cleanHref);
  } catch {
    // keep raw if malformed percent-encoding
  }
  if (!REPO_HTML_PREFIXES.some((p) => decoded.startsWith(p))) {
    return;
  }
  stats.checkedLinks += 1;
  const resolved = path.resolve(SHANGHAI_DIR, decoded);
  if (!fs.existsSync(resolved)) {
    addError(file, `${ctx}: broken link "${href}" (resolved: ${resolved})`);
  }
}

function validateQuestion(file, q, ctx) {
  if (!q || typeof q !== 'object') {
    addError(file, `${ctx}: question must be an object`);
    return;
  }
  stats.questions += 1;
  if (!isNonEmptyString(q.id)) addError(file, `${ctx}: missing question id`);
  if (!VALID_QUESTION_TYPES.has(q.type)) {
    addError(file, `${ctx}: invalid question type "${q.type}"`);
  }
  if (!isNonEmptyString(q.prompt)) addError(file, `${ctx}: missing prompt`);
  if (!isNonEmptyString(q.explanation)) {
    addError(file, `${ctx}: missing explanation`);
  }
  if (q.answer === undefined || q.answer === null || String(q.answer).trim() === '') {
    addError(file, `${ctx}: missing answer`);
  }

  if (q.type === 'match_pairs') {
    if (!Array.isArray(q.pairs) || q.pairs.length < 2) {
      addError(file, `${ctx}: match_pairs requires pairs array (>= 2)`);
    } else {
      const seenLeft = new Set();
      const seenRight = new Set();
      for (const [pi, pair] of q.pairs.entries()) {
        if (!pair || !isNonEmptyString(pair.left) || !isNonEmptyString(pair.right)) {
          addError(file, `${ctx}.pairs[${pi}]: left and right must be non-empty strings`);
        } else {
          if (seenLeft.has(pair.left)) {
            addError(file, `${ctx}.pairs[${pi}]: duplicate left label "${pair.left}"`);
          }
          if (seenRight.has(pair.right)) {
            addError(file, `${ctx}.pairs[${pi}]: duplicate right label "${pair.right}" (use classify_bins instead)`);
          }
          seenLeft.add(pair.left);
          seenRight.add(pair.right);
        }
      }
    }
  } else if (q.type === 'order_sequence') {
    if (!Array.isArray(q.items) || q.items.length < 2) {
      addError(file, `${ctx}: order_sequence requires items array (>= 2)`);
    }
    if (!Array.isArray(q.correctOrder) || q.correctOrder.length < 2) {
      addError(file, `${ctx}: order_sequence requires correctOrder array (>= 2)`);
    }
    if (Array.isArray(q.items) && Array.isArray(q.correctOrder)) {
      const a = [...q.items].sort();
      const b = [...q.correctOrder].sort();
      if (a.length !== b.length || a.some((v, i) => v !== b[i])) {
        addError(file, `${ctx}: order_sequence items and correctOrder must contain the same elements`);
      } else if (q.items.every((v, i) => v === q.correctOrder[i])) {
        addError(file, `${ctx}: order_sequence items should be shuffled (must differ from correctOrder)`);
      }
    }
  } else if (q.type === 'classify_bins') {
    const binIds = new Set();
    if (!Array.isArray(q.bins) || q.bins.length === 0) {
      addError(file, `${ctx}: classify_bins requires non-empty bins array`);
    } else {
      for (const [bi, bin] of q.bins.entries()) {
        if (!bin || !isNonEmptyString(bin.id) || !isNonEmptyString(bin.label)) {
          addError(file, `${ctx}.bins[${bi}]: id and label must be non-empty strings`);
        } else {
          binIds.add(bin.id);
        }
      }
    }
    if (!Array.isArray(q.cardAssignments) || q.cardAssignments.length === 0) {
      addError(file, `${ctx}: classify_bins requires non-empty cardAssignments array`);
    } else {
      for (const [ci, ca] of q.cardAssignments.entries()) {
        if (!ca || !isNonEmptyString(ca.text) || !isNonEmptyString(ca.binId)) {
          addError(file, `${ctx}.cardAssignments[${ci}]: text and binId must be non-empty strings`);
        } else if (binIds.size > 0 && !binIds.has(ca.binId)) {
          addError(file, `${ctx}.cardAssignments[${ci}]: binId "${ca.binId}" not found in bins`);
        }
      }
    }
  }

  const requiresOptions =
    q.type === 'single_choice' ||
    q.type === 'listen_choice' ||
    q.type === 'true_false';

  if (requiresOptions) {
    if (!Array.isArray(q.options) || q.options.length < 2) {
      addError(file, `${ctx}: question type "${q.type}" requires options array (>= 2)`);
    } else if (!q.options.includes(q.answer)) {
      addError(
        file,
        `${ctx}: answer "${q.answer}" is not in options ${JSON.stringify(q.options)}`
      );
    }
  } else if (Array.isArray(q.options) && q.options.length > 0 && !q.options.includes(q.answer)) {
    addError(
      file,
      `${ctx}: answer "${q.answer}" is not in options ${JSON.stringify(q.options)}`
    );
  }
}

function validateCurriculumFile(file) {
  const data = readJson(file);
  if (!data) return;
  stats.curriculumFiles += 1;

  if (!VALID_SUBJECTS.has(data.subject)) {
    addError(file, `invalid subject "${data.subject}"`);
  }
  if (!isNonEmptyString(data.name)) addError(file, 'missing name');
  if (!isNonEmptyString(data.edition)) addError(file, 'missing edition');
  if (!Array.isArray(data.grades) || data.grades.length === 0) {
    addError(file, 'grades must be a non-empty array');
    return;
  }

  const unitIds = new Set();
  const topicIds = new Set();

  for (const [gi, g] of data.grades.entries()) {
    if (!VALID_GRADES.has(g.grade)) {
      addError(file, `grades[${gi}]: invalid grade ${g.grade}`);
    }
    if (!Array.isArray(g.semesters) || g.semesters.length === 0) {
      addError(file, `grades[${gi}]: semesters must be a non-empty array`);
      continue;
    }
    for (const [si, s] of g.semesters.entries()) {
      const sCtx = `grades[${gi}].semesters[${si}]`;
      if (!VALID_SEMESTERS.has(s.semester)) {
        addError(file, `${sCtx}: invalid semester ${s.semester}`);
      }
      if (!isNonEmptyString(s.label)) addError(file, `${sCtx}: missing label`);
      if (!Array.isArray(s.units) || s.units.length === 0) {
        addError(file, `${sCtx}: units must be a non-empty array`);
        continue;
      }
      for (const [ui, u] of s.units.entries()) {
        const uCtx = `${sCtx}.units[${ui}]`;
        if (!isNonEmptyString(u.id)) addError(file, `${uCtx}: missing unit id`);
        else if (unitIds.has(u.id)) addError(file, `${uCtx}: duplicate unit id "${u.id}"`);
        else unitIds.add(u.id);

        if (!isNonEmptyString(u.title)) addError(file, `${uCtx}: missing title`);
        if (!isNonEmptyString(u.summary)) addError(file, `${uCtx}: missing summary`);
        if (!Array.isArray(u.topics) || u.topics.length === 0) {
          addError(file, `${uCtx}: topics must be a non-empty array`);
          continue;
        }
        for (const [ti, t] of u.topics.entries()) {
          const tCtx = `${uCtx}.topics[${ti}]`;
          if (!isNonEmptyString(t.id)) addError(file, `${tCtx}: missing topic id`);
          else if (topicIds.has(t.id)) addError(file, `${tCtx}: duplicate topic id "${t.id}"`);
          else topicIds.add(t.id);

          if (!isNonEmptyString(t.title)) addError(file, `${tCtx}: missing title`);
          if (t.vizRef !== undefined && isNonEmptyString(t.vizRef)) {
            checkRepoHtmlLink(file, t.vizRef, `${tCtx}.vizRef`);
          }
        }
      }
    }
  }
}

function validateLessonFile(file) {
  const data = readJson(file);
  if (!data) return;
  stats.lessonFiles += 1;

  if (!VALID_SUBJECTS.has(data.subject)) {
    addError(file, `invalid subject "${data.subject}"`);
  }
  if (!VALID_GRADES.has(data.grade)) addError(file, `invalid grade ${data.grade}`);
  if (!VALID_SEMESTERS.has(data.semester)) addError(file, `invalid semester ${data.semester}`);
  if (!isNonEmptyString(data.edition)) addError(file, 'missing edition');
  if (!isNonEmptyString(data.reviewStatus)) addError(file, 'missing reviewStatus');
  if (!Array.isArray(data.lessons) || data.lessons.length === 0) {
    addError(file, 'lessons must be a non-empty array');
    return;
  }

  const lessonIds = new Set();
  for (const [li, lesson] of data.lessons.entries()) {
    const lCtx = `lessons[${li}]`;
    if (!isNonEmptyString(lesson.id)) addError(file, `${lCtx}: missing id`);
    else if (lessonIds.has(lesson.id)) addError(file, `${lCtx}: duplicate id "${lesson.id}"`);
    else lessonIds.add(lesson.id);

    if (!isNonEmptyString(lesson.unitId)) addError(file, `${lCtx}: missing unitId`);
    if (!isNonEmptyString(lesson.title)) addError(file, `${lCtx}: missing title`);
    if (typeof lesson.durationMin !== 'number' || lesson.durationMin <= 0) {
      addError(file, `${lCtx}: durationMin must be a positive number`);
    }
    if (!isNonEmptyString(lesson.summary)) addError(file, `${lCtx}: missing summary`);

    if (lesson.vizLinks !== undefined) {
      if (!Array.isArray(lesson.vizLinks)) {
        addError(file, `${lCtx}: vizLinks must be an array`);
      } else {
        for (const [vi, link] of lesson.vizLinks.entries()) {
          const vCtx = `${lCtx}.vizLinks[${vi}]`;
          if (!link || !isNonEmptyString(link.label)) {
            addError(file, `${vCtx}: missing label`);
          }
          checkRepoHtmlLink(file, link?.href, vCtx);
          if (link?.zone !== undefined && !VALID_VIZ_ZONES.has(link.zone)) {
            addError(file, `${vCtx}: invalid zone "${link.zone}"`);
          }
        }
      }
    }

    if (!Array.isArray(lesson.knowledgePoints) || lesson.knowledgePoints.length === 0) {
      addError(file, `${lCtx}: knowledgePoints must be a non-empty array`);
    } else {
      for (const [ki, kp] of lesson.knowledgePoints.entries()) {
        const kCtx = `${lCtx}.knowledgePoints[${ki}]`;
        if (!kp || !isNonEmptyString(kp.title)) addError(file, `${kCtx}: missing title`);
        if (!kp || !isNonEmptyString(kp.content)) addError(file, `${kCtx}: missing content`);
      }
    }

    if (lesson.preview !== undefined) {
      const pCtx = `${lCtx}.preview`;
      if (!lesson.preview || typeof lesson.preview !== 'object') {
        addError(file, `${pCtx}: must be an object`);
      } else {
        if (!isNonEmptyString(lesson.preview.question)) {
          addError(file, `${pCtx}: missing question`);
        }
        if (!Array.isArray(lesson.preview.options) || lesson.preview.options.length < 2) {
          addError(file, `${pCtx}: options must be an array (>= 2)`);
        }
        if (!isNonEmptyString(lesson.preview.hint)) {
          addError(file, `${pCtx}: missing hint`);
        }
        if (!isNonEmptyString(lesson.preview.answerReveal)) {
          addError(file, `${pCtx}: missing answerReveal`);
        }
      }
    }

    if (lesson.flashcards !== undefined) {
      const fCtx = `${lCtx}.flashcards`;
      if (!Array.isArray(lesson.flashcards)) {
        addError(file, `${fCtx}: must be an array`);
      } else {
        for (const [fi, card] of lesson.flashcards.entries()) {
          if (!card || !isNonEmptyString(card.front) || !isNonEmptyString(card.back)) {
            addError(file, `${fCtx}[${fi}]: front and back must be non-empty strings`);
          }
        }
      }
    }

    if (!Array.isArray(lesson.questions) || lesson.questions.length === 0) {
      addError(file, `${lCtx}: questions must be a non-empty array`);
    } else {
      for (const [qi, q] of lesson.questions.entries()) {
        validateQuestion(file, q, `${lCtx}.questions[${qi}]`);
      }
    }
  }
}

function validateStoryFile(file) {
  const data = readJson(file);
  if (!data) return;
  stats.storyFiles += 1;

  if (!VALID_SUBJECTS.has(data.subject)) {
    addError(file, `invalid subject "${data.subject}"`);
  }
  if (!VALID_GRADES.has(data.grade)) addError(file, `invalid grade ${data.grade}`);
  if (!VALID_SEMESTERS.has(data.semester)) addError(file, `invalid semester ${data.semester}`);
  if (!isNonEmptyString(data.reviewStatus)) addError(file, 'missing reviewStatus');
  if (!Array.isArray(data.stories) || data.stories.length === 0) {
    addError(file, 'stories must be a non-empty array');
    return;
  }

  const storyIds = new Set();
  for (const [si, story] of data.stories.entries()) {
    const sCtx = `stories[${si}]`;
    if (!isNonEmptyString(story.id)) addError(file, `${sCtx}: missing id`);
    else if (storyIds.has(story.id)) addError(file, `${sCtx}: duplicate id "${story.id}"`);
    else storyIds.add(story.id);

    if (!isNonEmptyString(story.unitId)) addError(file, `${sCtx}: missing unitId`);
    if (!isNonEmptyString(story.title)) addError(file, `${sCtx}: missing title`);
    if (!isNonEmptyString(story.level)) addError(file, `${sCtx}: missing level`);
    if (!isNonEmptyString(story.lang)) addError(file, `${sCtx}: missing lang`);
    if (!isNonEmptyString(story.summary)) addError(file, `${sCtx}: missing summary`);

    if (!Array.isArray(story.paragraphs) || story.paragraphs.length === 0) {
      addError(file, `${sCtx}: paragraphs must be a non-empty array`);
    } else {
      for (const [pi, p] of story.paragraphs.entries()) {
        if (!p || !isNonEmptyString(p.text)) {
          addError(file, `${sCtx}.paragraphs[${pi}]: missing text`);
        }
      }
    }

    if (!Array.isArray(story.vocabulary)) {
      addError(file, `${sCtx}: vocabulary must be an array`);
    } else {
      for (const [vi, v] of story.vocabulary.entries()) {
        if (!v || !isNonEmptyString(v.word) || !isNonEmptyString(v.meaning)) {
          addError(file, `${sCtx}.vocabulary[${vi}]: missing word or meaning`);
        }
      }
    }

    if (!Array.isArray(story.questions)) {
      addError(file, `${sCtx}: questions must be an array`);
    } else {
      for (const [qi, q] of story.questions.entries()) {
        validateQuestion(file, q, `${sCtx}.questions[${qi}]`);
      }
    }
  }
}

function validateMathVizMap(file) {
  if (!fs.existsSync(file)) {
    addWarning(file, 'math-viz-map.json not found yet');
    return;
  }
  const data = readJson(file);
  if (!data) return;

  if (!isNonEmptyString(data.edition)) addError(file, 'missing edition');
  if (!Array.isArray(data.mappings) || data.mappings.length === 0) {
    addError(file, 'mappings must be a non-empty array');
    return;
  }

  for (const [mi, m] of data.mappings.entries()) {
    stats.mathVizMappings += 1;
    const mCtx = `mappings[${mi}]`;
    if (!isNonEmptyString(m.topicId)) addError(file, `${mCtx}: missing topicId`);
    if (!isNonEmptyString(m.topicTitle)) addError(file, `${mCtx}: missing topicTitle`);
    if (!VALID_GRADES.has(m.grade)) addError(file, `${mCtx}: invalid grade ${m.grade}`);
    if (!VALID_SEMESTERS.has(m.semester)) addError(file, `${mCtx}: invalid semester ${m.semester}`);
    if (!isNonEmptyString(m.unitTitle)) addError(file, `${mCtx}: missing unitTitle`);
    if (!VALID_MAP_STATUS.has(m.status)) addError(file, `${mCtx}: invalid status "${m.status}"`);
    if (!Array.isArray(m.links)) {
      addError(file, `${mCtx}: links must be an array`);
      continue;
    }
    if ((m.status === 'mapped' || m.status === 'partial') && m.links.length === 0) {
      addError(file, `${mCtx}: status "${m.status}" should have at least one link`);
    }
    for (const [li, link] of m.links.entries()) {
      const lCtx = `${mCtx}.links[${li}]`;
      if (!link || !isNonEmptyString(link.label)) addError(file, `${lCtx}: missing label`);
      if (!link || !VALID_VIZ_ZONES.has(link.zone)) {
        addError(file, `${lCtx}: invalid zone "${link?.zone}"`);
      }
      checkRepoHtmlLink(file, link?.href, lCtx);
    }
  }
}

function main() {
  const curriculumFiles = listJsonFiles(path.join(DATA_DIR, 'curriculum'));
  const lessonFiles = listJsonFiles(path.join(DATA_DIR, 'lessons'));
  const storyFiles = listJsonFiles(path.join(DATA_DIR, 'stories'));
  const mathVizMapFile = path.join(DATA_DIR, 'math-viz-map.json');

  curriculumFiles.forEach(validateCurriculumFile);
  lessonFiles.forEach(validateLessonFile);
  storyFiles.forEach(validateStoryFile);
  validateMathVizMap(mathVizMapFile);

  if (curriculumFiles.length === 0) addWarning(DATA_DIR, 'no curriculum/*.json files found yet');
  if (lessonFiles.length === 0) addWarning(DATA_DIR, 'no lessons/*.json files found yet');
  if (storyFiles.length === 0) addWarning(DATA_DIR, 'no stories/*.json files found yet');

  console.log(
    `Validated: ${stats.curriculumFiles} curriculum, ${stats.lessonFiles} lessons, ` +
      `${stats.storyFiles} stories, ${stats.mathVizMappings} math-viz mappings, ` +
      `${stats.questions} questions, ${stats.checkedLinks} repo HTML links.`
  );

  for (const w of warnings) {
    console.warn(`WARN: ${w}`);
  }
  if (errors.length > 0) {
    console.error(`\nFAILED with ${errors.length} error(s):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log('OK: all present data files passed validation.');
}

main();
