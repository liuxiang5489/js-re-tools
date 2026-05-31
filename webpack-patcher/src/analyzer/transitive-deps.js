function getTransitiveDeps(moduleIds, graph) {
  const visited = new Set();
  const queue = [...moduleIds];

  while (queue.length > 0) {
    const id = queue.shift();
    if (visited.has(id)) continue;
    visited.add(id);

    const deps = graph.get(id);
    if (!deps) continue;

    for (const dep of deps) {
      if (!visited.has(dep)) {
        queue.push(dep);
      }
    }
  }

  return visited;
}

function buildDepTree(moduleId, graph, visited = new Set()) {
  if (visited.has(moduleId)) return { id: moduleId, children: [], circular: true };
  visited.add(moduleId);

  const deps = graph.get(moduleId);
  if (!deps || deps.size === 0) return { id: moduleId, children: [], circular: false };

  const children = [];
  for (const dep of deps) {
    children.push(buildDepTree(dep, graph, new Set(visited)));
  }

  return { id: moduleId, children, circular: false };
}

function formatDepTree(node, prefix = '', isLast = true, isRoot = true) {
  let result = '';

  if (!isRoot) {
    const connector = isLast ? '└── ' : '├── ';
    const circular = node.circular ? ' (circular)' : '';
    result = prefix + connector + node.id + circular + '\n';
  }

  const childPrefix = isRoot ? '' : prefix + (isLast ? '    ' : '│   ');
  for (let i = 0; i < node.children.length; i++) {
    result += formatDepTree(node.children[i], childPrefix, i === node.children.length - 1, false);
  }

  return result;
}

module.exports = { getTransitiveDeps, buildDepTree, formatDepTree };
