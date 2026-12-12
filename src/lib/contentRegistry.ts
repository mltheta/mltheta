import type { ComponentType } from 'react';

type MDXModule = {
  default: ComponentType;
};

type Loader = () => Promise<MDXModule>;

export const contentRegistry: Record<string, Loader> = {
  // Part 0: Programming and Tools
  'programming-and-tools/python-fundamentals/variables-loops-functions': () =>
    import('@/content/programming-and-tools/python-fundamentals/variables-loops-functions.mdx'),
  'programming-and-tools/python-fundamentals/python-data-structures': () =>
    import('@/content/programming-and-tools/python-fundamentals/python-data-structures.mdx'),
  'programming-and-tools/python-fundamentals/comprehensions-generators': () =>
    import('@/content/programming-and-tools/python-fundamentals/comprehensions-generators.mdx'),
  'programming-and-tools/python-fundamentals/classes-and-objects': () =>
    import('@/content/programming-and-tools/python-fundamentals/classes-and-objects.mdx'),
  'programming-and-tools/python-fundamentals/file-io-json-csv': () =>
    import('@/content/programming-and-tools/python-fundamentals/file-io-json-csv.mdx'),
  'programming-and-tools/python-fundamentals/error-handling-virtualenv': () =>
    import('@/content/programming-and-tools/python-fundamentals/error-handling-virtualenv.mdx'),
  'programming-and-tools/visualization/matplotlib-fundamentals': () =>
    import('@/content/programming-and-tools/visualization/matplotlib-fundamentals.mdx'),
  'programming-and-tools/visualization/seaborn-statistical-graphics': () =>
    import('@/content/programming-and-tools/visualization/seaborn-statistical-graphics.mdx'),
  'programming-and-tools/visualization/diagnostic-charts': () =>
    import('@/content/programming-and-tools/visualization/diagnostic-charts.mdx'),
  'programming-and-tools/visualization/model-evaluation-plots': () =>
    import('@/content/programming-and-tools/visualization/model-evaluation-plots.mdx'),
  'programming-and-tools/git-and-sql/git-version-control': () =>
    import('@/content/programming-and-tools/git-and-sql/git-version-control.mdx'),
  'programming-and-tools/git-and-sql/ml-project-repository-structure': () =>
    import('@/content/programming-and-tools/git-and-sql/ml-project-repository-structure.mdx'),
  'programming-and-tools/git-and-sql/sql-queries-joins-aggregations': () =>
    import('@/content/programming-and-tools/git-and-sql/sql-queries-joins-aggregations.mdx'),

  // Part 0: NumPy Array Programming
  'programming-and-tools/numpy/numpy-arrays-and-shapes': () =>
    import('@/content/programming-and-tools/numpy/numpy-arrays-and-shapes.mdx'),
  'programming-and-tools/numpy/numpy-indexing-and-slicing': () =>
    import('@/content/programming-and-tools/numpy/numpy-indexing-and-slicing.mdx'),
  'programming-and-tools/numpy/numpy-broadcasting': () =>
    import('@/content/programming-and-tools/numpy/numpy-broadcasting.mdx'),
  'programming-and-tools/numpy/numpy-vectorization': () =>
    import('@/content/programming-and-tools/numpy/numpy-vectorization.mdx'),
  'programming-and-tools/numpy/numpy-linear-algebra': () =>
    import('@/content/programming-and-tools/numpy/numpy-linear-algebra.mdx'),

  // Part 0: pandas
  'programming-and-tools/pandas/pandas-series-and-dataframes': () =>
    import('@/content/programming-and-tools/pandas/pandas-series-and-dataframes.mdx'),
  'programming-and-tools/pandas/pandas-data-ingestion': () =>
    import('@/content/programming-and-tools/pandas/pandas-data-ingestion.mdx'),
  'programming-and-tools/pandas/pandas-filtering-and-sorting': () =>
    import('@/content/programming-and-tools/pandas/pandas-filtering-and-sorting.mdx'),
  'programming-and-tools/pandas/pandas-groupby-and-aggregations': () =>
    import('@/content/programming-and-tools/pandas/pandas-groupby-and-aggregations.mdx'),
  'programming-and-tools/pandas/pandas-joins-and-merges': () =>
    import('@/content/programming-and-tools/pandas/pandas-joins-and-merges.mdx'),
  'programming-and-tools/pandas/pandas-time-series': () =>
    import('@/content/programming-and-tools/pandas/pandas-time-series.mdx'),

  // Part 1: Math Foundations
  'math-foundations/linear-algebra/vectors-and-matrices': () =>
    import('@/content/math-foundations/linear-algebra/vectors-and-matrices.mdx'),
  'math-foundations/linear-algebra/dot-product-matrix-multiply': () =>
    import('@/content/math-foundations/linear-algebra/dot-product-matrix-multiply.mdx'),
  'math-foundations/linear-algebra/transpose-inverse-determinant': () =>
    import('@/content/math-foundations/linear-algebra/transpose-inverse-determinant.mdx'),
  'math-foundations/linear-algebra/norms': () =>
    import('@/content/math-foundations/linear-algebra/norms.mdx'),
  'math-foundations/linear-algebra/distance-metrics': () =>
    import('@/content/math-foundations/linear-algebra/distance-metrics.mdx'),
  'math-foundations/linear-algebra/eigenvalues-eigenvectors': () =>
    import('@/content/math-foundations/linear-algebra/eigenvalues-eigenvectors.mdx'),
  'math-foundations/linear-algebra/svd': () =>
    import('@/content/math-foundations/linear-algebra/svd.mdx'),
  'math-foundations/calculus/what-is-optimization': () =>
    import('@/content/math-foundations/calculus/what-is-optimization.mdx'),
  'math-foundations/calculus/loss-functions': () =>
    import('@/content/math-foundations/calculus/loss-functions.mdx'),
  'math-foundations/calculus/gradient-descent': () =>
    import('@/content/math-foundations/calculus/gradient-descent.mdx'),
  'math-foundations/calculus/learning-rate': () =>
    import('@/content/math-foundations/calculus/learning-rate.mdx'),
  'math-foundations/calculus/sgd-vs-batch': () =>
    import('@/content/math-foundations/calculus/sgd-vs-batch.mdx'),
  'classical-ml/supervised-regression/linear-regression': () =>
    import('@/content/classical-ml/supervised-regression/linear-regression.mdx'),
  'classical-ml/supervised-regression/ordinary-least-squares': () =>
    import('@/content/classical-ml/supervised-regression/ordinary-least-squares.mdx'),
  'classical-ml/supervised-classification/logistic-regression': () =>
    import('@/content/classical-ml/supervised-classification/logistic-regression.mdx'),
  'classical-ml/supervised-classification/knn': () =>
    import('@/content/classical-ml/supervised-classification/knn.mdx'),
  'classical-ml/supervised-classification/naive-bayes': () =>
    import('@/content/classical-ml/supervised-classification/naive-bayes.mdx'),
  'classical-ml/supervised-classification/decision-trees': () =>
    import('@/content/classical-ml/supervised-classification/decision-trees.mdx'),
  'classical-ml/supervised-regression/polynomial-regression': () =>
    import('@/content/classical-ml/supervised-regression/polynomial-regression.mdx'),
  'classical-ml/supervised-regression/ridge-regression': () =>
    import('@/content/classical-ml/supervised-regression/ridge-regression.mdx'),
  'classical-ml/supervised-regression/lasso-regression': () =>
    import('@/content/classical-ml/supervised-regression/lasso-regression.mdx'),
  'classical-ml/supervised-regression/partial-least-squares': () =>
    import('@/content/classical-ml/supervised-regression/partial-least-squares.mdx'),
  'classical-ml/ensemble-methods/bagging-and-random-forests': () =>
    import('@/content/classical-ml/ensemble-methods/bagging-and-random-forests.mdx'),
  'classical-ml/ensemble-methods/gradient-boosting': () =>
    import('@/content/classical-ml/ensemble-methods/gradient-boosting.mdx'),
  'classical-ml/unsupervised-learning/kmeans': () =>
    import('@/content/classical-ml/unsupervised-learning/kmeans.mdx'),
  'deep-learning/neural-network-basics/perceptron-and-mlp': () =>
    import('@/content/deep-learning/neural-network-basics/perceptron-and-mlp.mdx'),
  'deep-learning/neural-network-basics/forward-pass-backprop': () =>
    import('@/content/deep-learning/neural-network-basics/forward-pass-backprop.mdx'),
};

export async function getSubchapterContent(part: string, chapter: string, sub: string): Promise<ComponentType | null> {
  const key = `${part}/${chapter}/${sub}`;
  const loader = contentRegistry[key];
  if (!loader) return null;
  try {
    const mod = await loader();
    return mod.default;
  } catch (err) {
    console.error(`[ContentRegistry] Error loading MDX module for ${key}:`, err);
    return null;
  }
}
