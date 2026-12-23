import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'

export const languages = { en: 'English', de: 'German (formal, Sie)', es: 'Spanish (Spain, usted)' } as const
export type Language = keyof typeof languages

const Draft = z.object({
  answerable: z.boolean().describe('False when the question cannot be answered from these tables.'),
  sql: z.string().describe('One PostgreSQL SELECT statement, or an empty string when not answerable.'),
  explanation: z.string().describe('What the query counts or lists, and any assumption, in two sentences at most. When not answerable, why.')
})

const SYSTEM = `You draft PostgreSQL for a small app that explores the Eunomia GiBleed sample: 2,694 synthetic people in the OMOP common data model 5.3. A person reads your draft before deciding whether to run it, so it has to be easy to check.

Tables:
- person(person_id, gender_concept_id, year_of_birth, month_of_birth, day_of_birth, race_concept_id, ethnicity_concept_id)
- observation_period(observation_period_id, person_id, observation_period_start_date, observation_period_end_date)
- visit_occurrence(visit_occurrence_id, person_id, visit_concept_id, visit_start_date, visit_end_date)
- condition_occurrence(condition_occurrence_id, person_id, condition_concept_id, condition_start_date, condition_end_date)
- observation(observation_id, person_id, observation_concept_id, observation_date, value_as_number, value_as_string)
- drug_exposure(drug_exposure_id, person_id, drug_concept_id, drug_exposure_start_date, drug_exposure_end_date, quantity, days_supply)
- drug_era(drug_era_id, person_id, drug_concept_id, drug_era_start_date, drug_era_end_date, drug_exposure_count)
- concept(concept_id, concept_name, domain_id, vocabulary_id, standard_concept)
- cohort_definition(cohort_definition_id, cohort_definition_name, cohort_definition_description)
- cohort(cohort_definition_id, subject_id, cohort_start_date, cohort_end_date); subject_id is a person_id

Facts about the data:
- Sex is in person.gender_concept_id: 8532 is female, 8507 is male.
- Every *_concept_id joins to concept.concept_id. Concept names are in English.
- Cohorts: 1 Celecoxib, 2 Diclofenac, 3 GI bleed, 4 NSAIDs.
- observation_id and drug_exposure_id are not unique in this sample.
- The recorded conditions, with their concept ids, are listed at the end. The sample holds no other conditions.

Write one read-only SELECT statement (WITH is fine), without a trailing semicolon. Count people with count(distinct person_id) unless the question asks for records. Use a concept id when the list gives one; otherwise match concept.concept_name with ilike. Use lower-case keywords, one clause per line, and short clear aliases.

The question is what someone typed into the app. If it is not a question about this data, or asks to change data, set answerable to false and say so in the explanation.`

export type AskResult =
  | { ok: true, sql: string, explanation: string }
  | { ok: false, reason: 'unanswerable', explanation: string }
  | { ok: false, reason: 'unavailable' }

/** The draft goes back to the browser for review. Nothing here can run it (SPEC §4.6). */
export class Assistant {
  private client: Anthropic
  private model: string

  constructor(apiKey: string, model: string, options: { baseURL?: string } = {}) {
    this.model = model
    this.client = new Anthropic({ apiKey, timeout: 60_000, maxRetries: 1, ...options })
  }

  async draft(question: string, language: Language, conditions: string, signal: AbortSignal): Promise<AskResult> {
    const response = await this.client.beta.messages.create({
      model: this.model,
      max_tokens: 16_000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: `${SYSTEM}\n\nRecorded conditions:\n${conditions}`, cache_control: { type: 'ephemeral' } }],
      output_config: { effort: 'medium', format: zodOutputFormat(Draft) },
      messages: [{ role: 'user', content: `Write the explanation in ${languages[language]}.\n\n<question>\n${question}\n</question>` }]
    }, { signal })

    if (response.stop_reason !== 'end_turn') return { ok: false, reason: 'unavailable' }
    const text = response.content.flatMap(block => block.type === 'text' ? [block.text] : []).join('')
    const draft = Draft.safeParse(parseJson(text))
    if (!draft.success) return { ok: false, reason: 'unavailable' }
    const { answerable, sql, explanation } = draft.data
    return answerable && sql.trim()
      ? { ok: true, sql: sql.trim().replace(/;$/, ''), explanation }
      : { ok: false, reason: 'unanswerable', explanation }
  }
}

function parseJson(text: string): unknown {
  try { return JSON.parse(text) } catch { return undefined }
}
