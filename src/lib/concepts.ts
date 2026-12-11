export type SubjectId = 'Math' | 'AI';

export interface SubjectMeta {
  id: SubjectId;
  colorHex: number;
  css: string;
  clusterPos: [number, number, number];
  level: string;
}

export interface ConceptItem {
  id: string;
  name: string;
  nameBn: string;
  subject: SubjectId;
  learnHref: string;
  tocSlug?: string;
  hasSim?: boolean;
}

export const GITHUB_ORG_URL = 'https://github.com/mltheta';
export const GITHUB_URL = 'https://github.com/mltheta/mltheta';
export const CONTRIBUTING_URL = 'https://github.com/mltheta/mltheta/blob/main/CONTRIBUTING.md';
export const ISSUES_URL = 'https://github.com/mltheta/mltheta/issues';

export const SUBJECTS: Record<SubjectId, SubjectMeta> = {
  Math: { id: 'Math', colorHex: 0x7aa2ff, css: '#7aa2ff', clusterPos: [-4.5, 0.5, 0], level: 'Beginner' },
  AI: { id: 'AI', colorHex: 0xff8fb1, css: '#ff8fb1', clusterPos: [4.5, -0.5, 0], level: 'Intermediate' },
};

export const CONCEPTS: ConceptItem[] = [
  { id: 'vec', name: 'Vectors', nameBn: 'ভেক্টর', subject: 'Math', learnHref: '/learn/math-foundations/linear-algebra/vectors-and-matrices', tocSlug: 'vectors-and-matrices' },
  { id: 'dot', name: 'Dot product', nameBn: 'ডট প্রোডাক্ট', subject: 'Math', learnHref: '/learn/math-foundations/linear-algebra/dot-product-matrix-multiply', tocSlug: 'dot-product-matrix-multiply' },
  { id: 'mat', name: 'Matrices', nameBn: 'ম্যাট্রিক্স', subject: 'Math', learnHref: '/learn/math-foundations/linear-algebra/transpose-inverse-determinant', tocSlug: 'transpose-inverse-determinant' },
  { id: 'eig', name: 'Eigenvectors', nameBn: 'আইগেনভেক্টর', subject: 'Math', learnHref: '/learn/math-foundations/linear-algebra/eigenvalues-eigenvectors', tocSlug: 'eigenvalues-eigenvectors' },
  { id: 'der', name: 'Derivatives', nameBn: 'অন্তরকলজ', subject: 'Math', learnHref: '/learn/math-foundations/calculus/derivatives-and-chain-rule', tocSlug: 'derivatives-and-chain-rule' },
  { id: 'grad', name: 'Gradients', nameBn: 'গ্রেডিয়েন্ট', subject: 'Math', learnHref: '/learn/math-foundations/calculus/gradients-and-jacobian', tocSlug: 'gradients-and-jacobian' },
  { id: 'prob', name: 'Probability', nameBn: 'সম্ভাবনা', subject: 'Math', learnHref: '/learn/math-foundations/probability/random-variables-distributions', tocSlug: 'random-variables-distributions' },

  { id: 'lin', name: 'Linear regression', nameBn: 'লিনিয়ার রিগ্রেশন', subject: 'AI', learnHref: '/learn/classical-ml/supervised-regression/linear-regression', tocSlug: 'linear-regression' },
  { id: 'gd', name: 'Gradient descent', nameBn: 'গ্রেডিয়েন্ট ডিসেন্ট', subject: 'AI', learnHref: '/learn/math-foundations/calculus/gradient-descent', tocSlug: 'gradient-descent', hasSim: true },
  { id: 'neu', name: 'Neurons', nameBn: 'নিউরন', subject: 'AI', learnHref: '/learn/deep-learning/neural-network-basics/perceptron-and-mlp', tocSlug: 'perceptron-and-mlp' },
  { id: 'bp', name: 'Backprop', nameBn: 'ব্যাকপ্রপ', subject: 'AI', learnHref: '/learn/deep-learning/neural-network-basics/forward-pass-backprop', tocSlug: 'forward-pass-backprop' },
  { id: 'cnn', name: 'CNNs', nameBn: 'সিএনএন', subject: 'AI', learnHref: '/learn/deep-learning/convolutional-networks/convolution-pooling', tocSlug: 'convolution-pooling' },
  { id: 'att', name: 'Attention', nameBn: 'অ্যাটেনশন', subject: 'AI', learnHref: '/learn/deep-learning/attention-and-transformers/self-attention', tocSlug: 'self-attention' },
];

export const CONCEPT_LINKS: [string, string][] = [
  ['vec', 'dot'],
  ['vec', 'mat'],
  ['mat', 'eig'],
  ['der', 'grad'],
  ['grad', 'gd'],
  ['lin', 'gd'],
  ['gd', 'neu'],
  ['neu', 'bp'],
  ['bp', 'cnn'],
  ['dot', 'att'],
  ['neu', 'att'],
  ['prob', 'lin'],
];

export function getConceptById(id: string): ConceptItem | undefined {
  return CONCEPTS.find((c) => c.id === id);
}

export function getConceptByTocSlug(slug: string): ConceptItem | undefined {
  return CONCEPTS.find((c) => c.tocSlug === slug);
}

/**
 * Expands selected concept IDs to include all transitive prerequisites,
 * then returns them in topological order.
 */
export function orderWithPrerequisites(selectedIds: string[]): string[] {
  const needed = new Set<string>();
  const addWithDeps = (id: string) => {
    if (needed.has(id)) return;
    needed.add(id);
    CONCEPT_LINKS.filter(([, target]) => target === id).forEach(([prereq]) => {
      addWithDeps(prereq);
    });
  };
  selectedIds.forEach(addWithDeps);

  const ordered: string[] = [];
  const visited = new Set<string>();
  const visit = (id: string) => {
    if (visited.has(id)) return;
    CONCEPT_LINKS.filter(([prereq, target]) => target === id && needed.has(prereq)).forEach(
      ([prereq]) => visit(prereq)
    );
    visited.add(id);
    ordered.push(id);
  };

  CONCEPTS.filter((c) => needed.has(c.id)).forEach((c) => visit(c.id));
  // Preserve any curriculum topic slugs that are not in CONCEPTS
  for (const id of selectedIds) {
    if (!visited.has(id)) {
      visited.add(id);
      ordered.push(id);
    }
  }
  return ordered;
}
