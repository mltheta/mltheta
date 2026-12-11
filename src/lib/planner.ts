import { toc } from '@/lib/toc';
import {
  CONCEPTS,
  CONCEPT_LINKS,
  SUBJECTS,
  getConceptById,
  getConceptByTocSlug,
} from '@/lib/concepts';
import { getInnerSearchMatch } from '@/lib/searchIndex';

export const PART_ACCENTS: Record<number, string> = {
  0: '#3b82f6',
  1: '#6366f1',
  2: '#14b8a6',
  3: '#f97316',
  4: '#ec4899',
  5: '#8b5cf6',
  6: '#10b981',
};

export const THREE_D_LESSON_SLUGS = new Set([
  'gradient-descent',
  'eigenvalues-eigenvectors',
  'vectors-and-matrices',
  'dot-product-matrix-multiply',
  'loss-functions',
  'linear-regression',
  'logistic-regression',
  'knn',
  'gradient-boosting',
  'kmeans',
]);

export interface PlanTopic {
  id: string;
  title: string;
  titleBn?: string;
  partNumber: number;
  partSlug: string;
  partTitle: string;
  partIcon: string;
  chapterSlug?: string;
  chapterTitle?: string;
  accentColor: string;
  learnHref: string;
  simHref?: string;
  tocSlug?: string;
  conceptId?: string;
  estimatedMinutes: number;
  isLive: boolean;
  has3D: boolean;
  sortOrder: number;
}

export interface CuratedTrack {
  id: string;
  name: string;
  nameBn: string;
  description: string;
  accent: string;
  topicIds: string[];
}

export interface ScheduledSession {
  id: string;
  topic: PlanTopic;
  date: Date;
  isPrereq: boolean;
  isDone: boolean;
}

export interface PlanTopicFilter {
  query?: string;
  partSlug?: string; // 'all' | 'sims' | part.slug
  status?: 'all' | 'live' | 'selected' | '3d';
  selectedIds?: string[];
}

// Logical fallback placement for CONCEPTS that do not yet map to a tocSlug
const CONCEPT_FALLBACK_PART: Record<string, { partNumber: number; partSlug: string; partTitle: string; partIcon: string }> = {
  Math: { partNumber: 1, partSlug: 'math-foundations', partTitle: 'Math Foundations', partIcon: '📐' },
  AI: { partNumber: 4, partSlug: 'deep-learning', partTitle: 'Deep Learning', partIcon: '🧠' },
  CS: { partNumber: 0, partSlug: 'programming-and-tools', partTitle: 'Programming and Tools', partIcon: '💻' },
  Physics: { partNumber: 7, partSlug: 'physics-sims', partTitle: 'Physics & 3D Simulations', partIcon: '⚛️' },
};

const ALL_PLAN_TOPICS: PlanTopic[] = (() => {
  const items: PlanTopic[] = [];
  const seenConceptIds = new Set<string>();
  let orderCounter = 0;

  for (const part of toc) {
    const accent = PART_ACCENTS[part.number] ?? '#6366f1';
    for (const chapter of part.chapters) {
      for (const sub of chapter.subchapters) {
        const linkedConcept = getConceptByTocSlug(sub.slug);
        if (linkedConcept) {
          seenConceptIds.add(linkedConcept.id);
        }
        const id = linkedConcept ? linkedConcept.id : sub.slug;
        const hasSim = Boolean(linkedConcept?.hasSim);
        const has3D = hasSim || THREE_D_LESSON_SLUGS.has(sub.slug);
        items.push({
          id,
          title: sub.title,
          titleBn: linkedConcept?.nameBn,
          partNumber: part.number,
          partSlug: part.slug,
          partTitle: part.title,
          partIcon: part.icon,
          chapterSlug: chapter.slug,
          chapterTitle: chapter.title,
          accentColor: accent,
          learnHref: `/learn/${part.slug}/${chapter.slug}/${sub.slug}`,
          simHref: hasSim && linkedConcept ? `/simulate/${linkedConcept.id}` : undefined,
          tocSlug: sub.slug,
          conceptId: linkedConcept?.id,
          estimatedMinutes: sub.estimatedMinutes ?? 7,
          isLive: Boolean(sub.done),
          has3D,
          sortOrder: orderCounter++,
        });
      }
    }
  }

  for (const concept of CONCEPTS) {
    if (seenConceptIds.has(concept.id)) continue;
    const fallback = CONCEPT_FALLBACK_PART[concept.subject] ?? CONCEPT_FALLBACK_PART.AI;
    const accent =
      concept.subject === 'Physics'
        ? SUBJECTS.Physics.css
        : PART_ACCENTS[fallback.partNumber] ?? SUBJECTS[concept.subject].css;
    items.push({
      id: concept.id,
      title: concept.name,
      titleBn: concept.nameBn,
      partNumber: fallback.partNumber,
      partSlug: fallback.partSlug,
      partTitle: fallback.partTitle,
      partIcon: fallback.partIcon,
      chapterTitle: `${concept.subject} Core Concept`,
      accentColor: accent,
      learnHref: concept.learnHref,
      simHref: concept.hasSim ? `/simulate/${concept.id}` : undefined,
      tocSlug: concept.tocSlug,
      conceptId: concept.id,
      estimatedMinutes: 10,
      isLive: Boolean(concept.hasSim),
      has3D: Boolean(concept.hasSim),
      sortOrder: orderCounter++,
    });
  }

  return items;
})();

const TOPIC_BY_ID = new Map<string, PlanTopic>();
const TOPIC_BY_TOC_SLUG = new Map<string, PlanTopic>();

for (const topic of ALL_PLAN_TOPICS) {
  TOPIC_BY_ID.set(topic.id, topic);
  if (topic.tocSlug) {
    TOPIC_BY_TOC_SLUG.set(topic.tocSlug, topic);
  }
}

export function getAllPlanTopics(): PlanTopic[] {
  return ALL_PLAN_TOPICS;
}

export function getCanonicalPlanId(idOrSlug: string): string {
  const byId = TOPIC_BY_ID.get(idOrSlug);
  if (byId) return byId.id;
  const bySlug = TOPIC_BY_TOC_SLUG.get(idOrSlug);
  if (bySlug) return bySlug.id;
  return idOrSlug;
}

export function resolvePlanTopic(idOrSlug: string): PlanTopic | undefined {
  return TOPIC_BY_ID.get(idOrSlug) ?? TOPIC_BY_TOC_SLUG.get(idOrSlug);
}

export function getPlanPartFilters() {
  const parts = toc.map((p) => ({
    slug: p.slug,
    title: p.title,
    icon: p.icon,
    number: p.number,
    accent: PART_ACCENTS[p.number] ?? '#6366f1',
  }));
  return [
    ...parts,
    {
      slug: 'physics-sims',
      title: 'Physics & Sims',
      icon: '⚛️',
      number: 7,
      accent: SUBJECTS.Physics.css,
    },
  ];
}

export function searchPlanTopics(
  topics: PlanTopic[],
  filter: PlanTopicFilter
): PlanTopic[] {
  const q = (filter.query ?? '').trim().toLowerCase();
  const tokens = q.split(/\s+/).filter(Boolean);
  const selectedSet = new Set((filter.selectedIds ?? []).map(getCanonicalPlanId));

  return topics.filter((topic) => {
    if (filter.partSlug && filter.partSlug !== 'all') {
      if (filter.partSlug === 'sims') {
        if (!topic.simHref) return false;
      } else if (topic.partSlug !== filter.partSlug) {
        return false;
      }
    }

    if (filter.status === 'live' && !topic.isLive) return false;
    if (filter.status === '3d' && !topic.has3D) return false;
    if (filter.status === 'selected' && !selectedSet.has(topic.id)) return false;

    if (!q) return true;

    const haystack = [
      topic.title,
      topic.titleBn ?? '',
      topic.partTitle,
      topic.chapterTitle ?? '',
      topic.id,
      topic.tocSlug ?? '',
    ]
      .join(' ')
      .toLowerCase();

    if (haystack.includes(q) || tokens.every((tk) => haystack.includes(tk))) {
      return true;
    }

    if (topic.tocSlug) {
      return getInnerSearchMatch(topic.tocSlug, q) !== null;
    }

    return false;
  });
}

/**
 * Expands selected topic IDs with transitive concept prerequisites and orders
 * them topologically, breaking ties by curriculum order.
 */
export function orderPlanTopics(selectedIds: string[]): string[] {
  const canonicalSelected: string[] = [];
  const seenInput = new Set<string>();
  for (const raw of selectedIds) {
    const id = getCanonicalPlanId(raw);
    if (!seenInput.has(id) && resolvePlanTopic(id)) {
      seenInput.add(id);
      canonicalSelected.push(id);
    }
  }

  const needed = new Set<string>();
  const addWithDeps = (id: string) => {
    if (needed.has(id)) return;
    needed.add(id);
    if (getConceptById(id)) {
      CONCEPT_LINKS.filter(([, target]) => target === id).forEach(([prereq]) => {
        addWithDeps(prereq);
      });
    }
  };
  canonicalSelected.forEach(addWithDeps);

  const inDegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  for (const id of needed) {
    inDegree.set(id, 0);
    dependents.set(id, []);
  }

  for (const [prereq, target] of CONCEPT_LINKS) {
    if (needed.has(prereq) && needed.has(target)) {
      inDegree.set(target, (inDegree.get(target) ?? 0) + 1);
      dependents.get(prereq)?.push(target);
    }
  }

  const sortOrderOf = (id: string) => resolvePlanTopic(id)?.sortOrder ?? 9999;
  const ready = Array.from(needed)
    .filter((id) => (inDegree.get(id) ?? 0) === 0)
    .sort((a, b) => sortOrderOf(a) - sortOrderOf(b));

  const ordered: string[] = [];
  while (ready.length > 0) {
    const current = ready.shift()!;
    ordered.push(current);
    for (const next of dependents.get(current) ?? []) {
      const deg = (inDegree.get(next) ?? 1) - 1;
      inDegree.set(next, deg);
      if (deg === 0) {
        ready.push(next);
        ready.sort((a, b) => sortOrderOf(a) - sortOrderOf(b));
      }
    }
  }

  // Fallback for any unexpected cycle
  for (const id of needed) {
    if (!ordered.includes(id)) ordered.push(id);
  }

  return ordered;
}

export const DAYS_MAP: Record<number, number[]> = {
  1: [1],
  2: [1, 4],
  3: [1, 3, 5],
  4: [1, 2, 4, 5],
  5: [1, 2, 3, 4, 5],
  6: [1, 2, 3, 4, 5, 6],
  7: [0, 1, 2, 3, 4, 5, 6],
};

export function todayYmd(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function buildStudySchedule(
  selectedIds: string[],
  options: {
    startDate?: string;
    daysOfWeek?: number[];
    sessionsPerWeek?: number;
    completedSlugs?: Set<string>;
  }
): ScheduledSession[] {
  const canonicalSelected = new Set(selectedIds.map(getCanonicalPlanId));
  const orderedIds = orderPlanTopics(selectedIds);
  const allowedDays =
    options.daysOfWeek && options.daysOfWeek.length > 0
      ? options.daysOfWeek
      : DAYS_MAP[options.sessionsPerWeek ?? 3] || DAYS_MAP[3];

  const baseDate = options.startDate || todayYmd();
  const cursor = new Date(`${baseDate}T00:00:00`);
  if (Number.isNaN(cursor.getTime())) {
    return [];
  }

  const out: ScheduledSession[] = [];
  let idx = 0;
  let guard = 0;

  while (idx < orderedIds.length && guard++ < 1200) {
    if (allowedDays.includes(cursor.getDay())) {
      const id = orderedIds[idx++];
      const topic = resolvePlanTopic(id);
      if (topic) {
        const isDone = topic.tocSlug ? Boolean(options.completedSlugs?.has(topic.tocSlug)) : false;
        out.push({
          id,
          topic,
          date: new Date(cursor),
          isPrereq: !canonicalSelected.has(id),
          isDone,
        });
      }
    }
    cursor.setDate(cursor.getDate() + 1);
  }

  return out;
}

export function isTopicCompleted(topic: PlanTopic, completedSlugs: Set<string>): boolean {
  return topic.tocSlug ? completedSlugs.has(topic.tocSlug) : false;
}

export function computePlanStats(selectedIds: string[], completedSlugs: Set<string>) {
  const orderedIds = orderPlanTopics(selectedIds);
  let totalMinutes = 0;
  let doneCount = 0;
  let liveCount = 0;

  for (const id of orderedIds) {
    const topic = resolvePlanTopic(id);
    if (!topic) continue;
    totalMinutes += topic.estimatedMinutes;
    if (topic.isLive) liveCount++;
    if (isTopicCompleted(topic, completedSlugs)) doneCount++;
  }

  const totalCount = orderedIds.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return {
    totalCount,
    doneCount,
    liveCount,
    totalMinutes,
    pct,
    orderedIds,
  };
}

export function generateIcsCalendar(
  planName: string,
  schedule: ScheduledSession[],
  time: string,
  minutes: number
): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const cleanTime = (time || '20:00').replace(':', '');
  const tm = `${cleanTime.padEnd(4, '0')}00`;

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MLTheta//Study Plan//EN',
    'CALSCALE:GREGORIAN',
  ];

  schedule.forEach((item, i) => {
    const ds = `${item.date.getFullYear()}${pad(item.date.getMonth() + 1)}${pad(item.date.getDate())}T${tm}`;
    const prereqNote = item.isPrereq ? ' (auto-scheduled prerequisite)' : '';
    lines.push(
      'BEGIN:VEVENT',
      `UID:mltheta-${Date.now()}-${i}@mltheta`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${ds}`,
      `DURATION:PT${minutes}M`,
      `SUMMARY:${planName}: ${item.topic.title}`,
      `DESCRIPTION:Study session: ${item.topic.title}${prereqNote} — https://mltheta.com${item.topic.learnHref}`,
      'BEGIN:VALARM',
      'TRIGGER:-PT10M',
      'ACTION:DISPLAY',
      'DESCRIPTION:MLTheta study session starts in 10 minutes',
      'END:VALARM',
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function formatPlanMarkdown(
  planName: string,
  schedule: ScheduledSession[],
  time: string,
  locale = 'en-US'
): string {
  const dateFmt: Intl.DateTimeFormatOptions = { weekday: 'short', month: 'short', day: 'numeric' };
  const lines = [`# ${planName}`, ''];
  schedule.forEach((item, index) => {
    const check = item.isDone ? 'x' : ' ';
    const dateStr = item.date.toLocaleDateString(locale, dateFmt);
    const prereq = item.isPrereq ? ' *(prerequisite)*' : '';
    lines.push(
      `- [${check}] **${index + 1}. ${item.topic.title}**${prereq} — ${dateStr} · ${time} (~${item.topic.estimatedMinutes}m)`
    );
  });
  return lines.join('\n');
}

export const CURATED_TRACKS: CuratedTrack[] = [
  {
    id: 'ml-starter',
    name: 'ML Foundations Starter',
    nameBn: 'এমএল শুরুর পথ',
    description: 'Vectors, derivatives, gradient descent, linear regression, and bias-variance.',
    accent: '#6366f1',
    topicIds: ['vec', 'dot', 'der', 'grad', 'lin', 'gd', 'bias-variance-tradeoff'],
  },
  {
    id: 'math-for-ml',
    name: 'Math for Machine Learning',
    nameBn: 'মেশিন লার্নিংয়ের গণিত',
    description: 'Core linear algebra, calculus, norms, SVD, and probability foundations.',
    accent: '#7aa2ff',
    topicIds: [
      'vec',
      'dot',
      'mat',
      'norms',
      'eig',
      'svd',
      'der',
      'grad',
      'prob',
      'conditional-probability-bayes',
      'maximum-likelihood-estimation',
    ],
  },
  {
    id: 'classical-ml',
    name: 'Classical ML Mastery',
    nameBn: 'ক্ল্যাসিক্যাল এমএল',
    description: 'Data prep, regression, classification, ensembles, clustering, and evaluation.',
    accent: '#f97316',
    topicIds: [
      'eda',
      'scaling',
      'train-val-test-split',
      'data-leakage',
      'lin',
      'ridge-regression',
      'lasso-regression',
      'logistic-regression',
      'decision-trees',
      'bagging-and-random-forests',
      'gradient-boosting',
      'kmeans',
      'pca',
      'cross-validation',
      'roc-auc-pr',
    ],
  },
  {
    id: 'deep-learning',
    name: 'Deep Learning & Transformers',
    nameBn: 'ডিপ লার্নিং ও ট্রান্সফরমার',
    description: 'MLPs, backprop, regularization, CNNs, self-attention, and Transformers.',
    accent: '#ec4899',
    topicIds: [
      'perceptron-and-mlp',
      'activation-functions',
      'forward-pass-backprop',
      'dropout',
      'batch-normalization',
      'convolution-pooling',
      'self-attention',
      'transformer-architecture',
      'bert-and-gpt',
    ],
  },
  {
    id: 'llm-nlp',
    name: 'LLMs & Applied NLP',
    nameBn: 'এলএলএম ও এনএলপি',
    description: 'Tokenization, embeddings, LLM training, prompting, RAG, and LoRA.',
    accent: '#8b5cf6',
    topicIds: [
      'tokenization',
      'word-embeddings',
      'how-llms-are-trained',
      'prompt-engineering',
      'rag',
      'fine-tuning-and-lora',
      'evaluating-llm-outputs',
    ],
  },
  {
    id: 'mlops',
    name: 'MLOps & Deployment',
    nameBn: 'এমএলঅপস ও ডিপ্লয়মেন্ট',
    description: 'Experiment tracking, versioning, API serving, Docker, and drift monitoring.',
    accent: '#10b981',
    topicIds: [
      'experiment-tracking',
      'dataset-model-versioning',
      'reproducibility',
      'model-as-api',
      'docker-basics',
      'model-monitoring',
      'data-drift-concept-drift',
    ],
  },
  {
    id: 'interactive-3d',
    name: '3D Interactive Labs',
    nameBn: '৩ডি ইন্টারেক্টিভ ল্যাব',
    description: 'Every 3D visual lesson and physics/CS simulation in one hands-on track.',
    accent: '#ffc86b',
    topicIds: [
      'vec',
      'dot',
      'eig',
      'loss-functions',
      'gd',
      'lin',
      'logistic-regression',
      'knn',
      'kmeans',
      'sort',
      'wav',
      'orb',
    ],
  },
];
