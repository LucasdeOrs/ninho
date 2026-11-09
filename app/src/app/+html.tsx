import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

import { Colors } from '@/constants/theme';

// Só na web: monta o HTML de cada página no servidor (Node.js, sem acesso ao DOM).
// O fundo vem do tema do aparelho via CSS, então a primeira pintura já sai na cor certa,
// antes de o JavaScript carregar (evita o "flash claro" no tema escuro).
const rootBackground = `
html, body { background-color: ${Colors.light.background}; }
@media (prefers-color-scheme: dark) {
  html, body { background-color: ${Colors.dark.background}; }
}
`;

export default function Root({ children }: PropsWithChildren) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();

  return (
    <html lang="pt-BR" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Ninho</title>
        <meta name="color-scheme" content="light dark" />
        <meta
          name="theme-color"
          content={Colors.light.background}
          media="(prefers-color-scheme: light)"
        />
        <meta
          name="theme-color"
          content={Colors.dark.background}
          media="(prefers-color-scheme: dark)"
        />
        <ScrollViewStyleReset />
        <style dangerouslySetInnerHTML={{ __html: rootBackground }} />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
