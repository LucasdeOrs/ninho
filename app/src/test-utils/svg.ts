/** Como o react-native-svg guarda uma cor nos testes: um número ARGB. */
export function svgColor(hex: string) {
  return { type: 0, payload: (0xff000000 | parseInt(hex.slice(1), 16)) >>> 0 };
}

/** Um elemento da árvore renderizada nos testes, só com o que os ajudantes daqui leem. */
type RenderedNode = {
  props: Record<string, unknown>;
  children: readonly (RenderedNode | string)[];
};

/** Todas as cores de traço (`stroke`) do elemento e do que está dentro dele, sem repetição. */
export function strokesIn(node: RenderedNode): unknown[] {
  const strokes = new Map<string, unknown>();
  const visit = (current: RenderedNode) => {
    if (current.props.stroke !== undefined) {
      strokes.set(JSON.stringify(current.props.stroke), current.props.stroke);
    }
    for (const child of current.children) {
      if (typeof child !== 'string') visit(child);
    }
  };
  visit(node);
  return [...strokes.values()];
}
