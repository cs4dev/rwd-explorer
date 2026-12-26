import { addressOf, Link, Note, translator, type RemoteProps } from '@rwd/shared'
import { Analyses } from './Analyses.tsx'
import { CohortDetail } from './CohortDetail.tsx'
import { CohortList } from './CohortList.tsx'
import { Compare } from './Compare.tsx'
import { messages } from './messages.ts'
import { Pathways } from './Pathways.tsx'
import styles from './styles.css?inline'

/** Addresses: "/" for the list, "/3" for one cohort, both with an optional ?condition=260139. "/analyses", "/compare" and "/pathways", which the shell shows under Analyses. */
export default function App(props: RemoteProps) {
  const { base, path, navigate, language } = props
  const t = translator(messages, language)
  const url = new URL(path, 'http://app')
  const asked = url.searchParams.get('condition')
  const condition = asked && /^\d{1,9}$/.test(asked) ? Number(asked) : undefined
  const cohort = /^\/(\d{1,9})$/.exec(url.pathname)?.[1]
  const page = Math.max(1, Math.trunc(Number(url.searchParams.get('page'))) || 1)

  return <>
    <style href="rwd-cohorts" precedence="default">{styles}</style>
    {url.pathname === '/' ? <CohortList {...props} condition={condition} />
      : url.pathname === '/analyses' ? <Analyses {...props} />
      : url.pathname === '/compare' ? <Compare {...props} />
      : url.pathname === '/pathways' ? <Pathways {...props} />
      : cohort ? <CohortDetail key={cohort} {...props} cohort={Number(cohort)} condition={condition} page={page} />
        : <><h1>{t('cohorts')}</h1><Note title={t('noCohort')}><p>{t('noCohortHint')}</p></Note>
          <Link href={addressOf(base, '/')} go={() => navigate('/')}>{t('allCohorts')}</Link></>}
  </>
}
