
export function mergeSort(items, compare = (a, b) => a - b) {
  if (!Array.isArray(items)) {
    throw new TypeError('Items must be an array');
  }

  if (typeof compare !== 'function') {
    throw new TypeError('Compare must be a function');
  }

  if (items.length <= 1) {
    return [...items];
  }

  const middle = Math.floor(items.length / 2);

  const left = mergeSort(items.slice(0, middle), compare);
  const right = mergeSort(items.slice(middle), compare);

  return merge(left, right, compare);
}

function merge(left, right, compare) {
  const result = [];
  let i = 0;
  let j = 0;

  while (i < left.length && j < right.length) {
    if (compare(left[i], right[j]) <= 0) {
      result.push(left[i]);
      i++;
    } else {
      result.push(right[j]);
      j++;
    }
  }

  return result.concat(left.slice(i), right.slice(j));
}
