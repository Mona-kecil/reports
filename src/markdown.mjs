const GITHUB_BLOB = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/[0-9a-f]{40}\/([^#]+)(?:#L(\d+)(?:-L(\d+))?)?$/;
const NEW_TAB = { target: '_blank', rel: ['noopener', 'noreferrer'] };

const element = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });

// Every link inside report prose opens in a new tab, so the reader keeps their place.
export function rehypeLinksInNewTab() {
  const visit = (node) => {
    if (node.type === 'element' && node.tagName === 'a' && !String(node.properties?.href ?? '').startsWith('#')) {
      Object.assign(node.properties, NEW_TAB);
    }
    node.children?.forEach(visit);
  };
  return visit;
}

// Wraps every code block in figure.code > div.code-body > pre, with a caption linking to its pinned source.
export function codeBlockTransformer() {
  return {
    name: 'code-block',
    root(root) {
      const src = this.options.meta?.__raw?.match(/src="([^"]+)"/)?.[1];
      const children = [element('div', { className: ['code-body'] }, root.children)];
      if (src) {
        const m = src.match(GITHUB_BLOB);
        const label = m ? `${m[1].split('/')[1]}/${m[2]}${m[3] ? `:${m[3]}${m[4] ? `-${m[4]}` : ''}` : ''}` : src;
        children.unshift(element('figcaption', {}, [element('a', { href: src, ...NEW_TAB }, [{ type: 'text', value: label }])]));
      }
      root.children = [element('figure', { className: ['code'] }, children)];
    },
  };
}
