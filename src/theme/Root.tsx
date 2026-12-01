/**
 * Root — Docusaurus envelope around the app. Used here to:
 *  - inject our CurriculumProvider so any component (sidebar filtrata,
 *    banner, indicatore navbar, pagina /percorso) can read/write the
 *    active curriculum code.
 *  - avviare lo zaino (src/lib/zaino/sincronizza.ts) una volta per scheda,
 *    dopo aver registrato le sue sezioni (oggi il quaderno).
 */
import React, { useEffect, type ReactNode } from 'react';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import { CurriculumProvider } from '@site/src/contexts/CurriculumContext';
import '@site/src/lib/quaderno/sezione';
import { avviaZaino } from '@site/src/lib/zaino/sincronizza';

export default function Root({ children }: { children: ReactNode }) {
  const { siteConfig } = useDocusaurusContext();
  const servizio = siteConfig.customFields?.zaino as string;
  useEffect(() => avviaZaino(servizio), [servizio]);
  return <CurriculumProvider>{children}</CurriculumProvider>;
}
