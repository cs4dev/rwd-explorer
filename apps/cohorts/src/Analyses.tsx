import { translator, type RemoteProps } from '@rwd/shared'
import { messages } from './messages.ts'

/** The analyses built on the cohorts. */
export function Analyses({ language, navigate }: RemoteProps) {
  const t = translator(messages, language)
  return <>
    <h1>{t('analyses')}</h1>
    <div className="offers">
      <section className="panel offer">
        <div><h2>{t('compareTitle')}</h2><p className="muted">{t('compareOffer')}</p></div>
        <button className="btn quiet" onClick={() => navigate('/compare')}>{t('compare')}</button>
      </section>
      <section className="panel offer">
        <div><h2>{t('pathwaysTitle')}</h2><p className="muted">{t('pathwaysOffer')}</p></div>
        <button className="btn quiet" onClick={() => navigate('/pathways')}>{t('show')}</button>
      </section>
    </div>
  </>
}
